<?php

declare(strict_types=1);

require_once __DIR__ . '/config/bootstrap.php';

$pdo = getPdo();
$user = requireAuth($pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $singleId = isset($_GET['id']) && $_GET['id'] !== '' ? (int)$_GET['id'] : null;

    if ($singleId !== null) {
        $order = fetchOrderWithItems($pdo, $singleId, $user['role'] === 'admin' ? null : $user['id']);
        if (!$order) {
            sendError('Pesanan tidak ditemukan.', 404);
        }
        sendJson(['order' => $order], 200);
    }

    $statusFilter = isset($_GET['status']) && $_GET['status'] !== '' ? strtolower(trim((string)$_GET['status'])) : null;
    if ($statusFilter !== null && !in_array($statusFilter, ['pending', 'paid'], true)) {
        sendError('Filter status pesanan tidak valid. Gunakan pending atau paid.', 400);
    }

    $orders = fetchOrdersList($pdo, $user['role'] === 'admin' ? null : $user['id'], $statusFilter);
    sendJson(['orders' => $orders], 200);
}

if ($method === 'POST') {
    // Only buyer can perform checkout and payment simulation
    if ($user['role'] !== 'buyer') {
        sendError('Akses ditolak. Hanya Buyer yang dapat melakukan checkout dan pembayaran.', 403);
    }

    $input = getJsonInput();
    $action = strtolower(trim((string)($_GET['action'] ?? ($input['action'] ?? ''))));
    if ($action === '') {
        $action = !empty($input['order_id']) || !empty($_GET['order_id']) ? 'pay' : 'checkout';
    }

    if ($action === 'checkout') {
        handleCheckout($pdo, $user['id']);
    } elseif ($action === 'pay') {
        $orderId = (int)($input['order_id'] ?? ($_GET['order_id'] ?? 0));
        handlePaymentSimulation($pdo, $user['id'], $orderId);
    } else {
        sendError('Action order tidak valid. Gunakan checkout atau pay.', 400);
    }
}

sendError('Metode HTTP tidak didukung.', 400);

function handleCheckout(PDO $pdo, int $userId): void
{
    try {
        $pdo->beginTransaction();

        // Lock product rows associated with user's cart to guard one-of-one inventory
        $cartStmt = $pdo->prepare(
            'SELECT ci.id AS cart_item_id,
                    ci.quantity,
                    p.id AS product_id,
                    p.name,
                    p.price,
                    p.status
             FROM cart_items ci
             INNER JOIN products p ON p.id = ci.product_id
             WHERE ci.user_id = ?
             FOR UPDATE'
        );
        $cartStmt->execute([$userId]);
        $cartRows = $cartStmt->fetchAll();

        if (empty($cartRows)) {
            $pdo->rollBack();
            sendError('Keranjang Anda masih kosong.', 400);
        }

        $totalPrice = 0.0;
        foreach ($cartRows as $row) {
            if ($row['status'] !== 'available') {
                $pdo->rollBack();
                sendError(
                    'Produk "' . $row['name'] . '" sudah terjual. Silakan hapus dari keranjang terlebih dahulu.',
                    400
                );
            }
            $totalPrice += (float)$row['price'] * (int)$row['quantity'];
        }

        $orderStmt = $pdo->prepare('INSERT INTO orders (user_id, total_price, status) VALUES (?, ?, ?)');
        $orderStmt->execute([$userId, round($totalPrice, 2), 'pending']);
        $orderId = (int)$pdo->lastInsertId();

        $itemStmt = $pdo->prepare(
            'INSERT INTO order_items (order_id, product_id, price, quantity) VALUES (?, ?, ?, ?)'
        );
        foreach ($cartRows as $row) {
            $itemStmt->execute([
                $orderId,
                (int)$row['product_id'],
                round((float)$row['price'], 2),
                1,
            ]);
        }

        $clearCart = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?');
        $clearCart->execute([$userId]);

        $pdo->commit();

        $order = fetchOrderWithItems($pdo, $orderId, $userId);
        sendJson([
            'message' => 'Checkout berhasil! Silakan selesaikan simulasi pembayaran.',
            'order' => $order,
        ], 201);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendError('Terjadi kesalahan saat memproses checkout.', 500);
    }
}

function handlePaymentSimulation(PDO $pdo, int $userId, int $orderId): void
{
    if ($orderId <= 0) {
        sendError('ID pesanan tidak valid.', 400);
    }

    try {
        $pdo->beginTransaction();

        $orderStmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1 FOR UPDATE');
        $orderStmt->execute([$orderId, $userId]);
        $order = $orderStmt->fetch();

        if (!$order) {
            $pdo->rollBack();
            sendError('Pesanan tidak ditemukan.', 404);
        }

        if ($order['status'] === 'paid') {
            $pdo->rollBack();
            sendError('Pesanan ini sudah dibayar.', 400);
        }

        // Lock products linked to this order to ensure none was sold to another buyer first
        $itemsStmt = $pdo->prepare(
            'SELECT oi.product_id, p.name, p.status
             FROM order_items oi
             INNER JOIN products p ON p.id = oi.product_id
             WHERE oi.order_id = ?
             FOR UPDATE'
        );
        $itemsStmt->execute([$orderId]);
        $orderProducts = $itemsStmt->fetchAll();

        if (empty($orderProducts)) {
            $pdo->rollBack();
            sendError('Item pesanan tidak ditemukan.', 400);
        }

        $productIds = [];
        foreach ($orderProducts as $prod) {
            if ($prod['status'] !== 'available') {
                $pdo->rollBack();
                sendError(
                    'Pembayaran gagal: produk "' . $prod['name'] . '" sudah terjual ke pembeli lain.',
                    400
                );
            }
            $productIds[] = (int)$prod['product_id'];
        }

        $payStmt = $pdo->prepare("UPDATE orders SET status = 'paid' WHERE id = ?");
        $payStmt->execute([$orderId]);

        $placeholders = implode(',', array_fill(0, count($productIds), '?'));
        $soldStmt = $pdo->prepare("UPDATE products SET status = 'sold' WHERE id IN ($placeholders)");
        $soldStmt->execute($productIds);

        $pdo->commit();

        $updatedOrder = fetchOrderWithItems($pdo, $orderId, $userId);
        sendJson([
            'message' => 'Pembayaran berhasil! Status pesanan kini lunas dan produk berstatus sold.',
            'order' => $updatedOrder,
        ], 200);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendError('Terjadi kesalahan saat memproses simulasi pembayaran.', 500);
    }
}

function fetchOrdersList(PDO $pdo, ?int $userId, ?string $statusFilter = null): array
{
    $where = [];
    $params = [];

    if ($userId !== null) {
        $where[] = 'o.user_id = ?';
        $params[] = $userId;
    }
    if ($statusFilter !== null) {
        $where[] = 'o.status = ?';
        $params[] = $statusFilter;
    }

    $sql = 'SELECT o.*, u.name AS buyer_name, u.username AS buyer_username
            FROM orders o
            INNER JOIN users u ON u.id = o.user_id';
    if (!empty($where)) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY o.created_at DESC, o.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $orders = $stmt->fetchAll();
    if (empty($orders)) {
        return [];
    }

    $orderIds = array_map(static fn(array $o): int => (int)$o['id'], $orders);
    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));

    $itemsStmt = $pdo->prepare(
        "SELECT oi.id,
                oi.order_id,
                oi.product_id,
                oi.price,
                oi.quantity,
                p.name,
                p.brand,
                p.grade,
                p.status AS product_status,
                p.image_url,
                c.name AS category_name
         FROM order_items oi
         INNER JOIN products p ON p.id = oi.product_id
         INNER JOIN categories c ON c.id = p.category_id
         WHERE oi.order_id IN ($placeholders)
         ORDER BY oi.id ASC"
    );
    $itemsStmt->execute($orderIds);
    $itemRows = $itemsStmt->fetchAll();

    $itemsByOrder = [];
    foreach ($itemRows as $item) {
        $item['id'] = (int)$item['id'];
        $item['order_id'] = (int)$item['order_id'];
        $item['product_id'] = (int)$item['product_id'];
        $item['price'] = (float)$item['price'];
        $item['quantity'] = (int)$item['quantity'];
        $itemsByOrder[$item['order_id']][] = $item;
    }

    return array_map(static function (array $order) use ($itemsByOrder): array {
        $id = (int)$order['id'];
        $order['id'] = $id;
        $order['user_id'] = (int)$order['user_id'];
        $order['total_price'] = (float)$order['total_price'];
        $order['items'] = $itemsByOrder[$id] ?? [];
        return $order;
    }, $orders);
}

function fetchOrderWithItems(PDO $pdo, int $orderId, ?int $userId): ?array
{
    $orders = fetchOrdersList($pdo, $userId);
    foreach ($orders as $order) {
        if ($order['id'] === $orderId) {
            return $order;
        }
    }
    return null;
}
