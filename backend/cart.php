<?php

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';

$pdo = getPdo();
$user = requireBuyer($pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    sendJson(fetchCartSummary($pdo, $user['id']), 200);
}

if ($method === 'POST') {
    $input = getJsonInput();
    $productId = (int)($input['product_id'] ?? ($_GET['product_id'] ?? 0));
    if ($productId <= 0) {
        sendError('ID produk tidak valid.', 400);
    }

    $prodStmt = $pdo->prepare('SELECT id, name, status FROM products WHERE id = ? LIMIT 1');
    $prodStmt->execute([$productId]);
    $product = $prodStmt->fetch();

    if (!$product) {
        sendError('Produk tidak ditemukan.', 404);
    }

    if ($product['status'] !== 'available') {
        sendError('Produk sudah terjual dan tidak dapat ditambahkan ke keranjang.', 400);
    }

    $dupStmt = $pdo->prepare('SELECT id FROM cart_items WHERE user_id = ? AND product_id = ? LIMIT 1');
    $dupStmt->execute([$user['id'], $productId]);
    if ($dupStmt->fetch()) {
        sendError('Produk one-of-one ini sudah ada di keranjang Anda.', 400);
    }

    $insertStmt = $pdo->prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, 1)');
    $insertStmt->execute([$user['id'], $productId]);

    $summary = fetchCartSummary($pdo, $user['id']);
    sendJson(array_merge(['message' => 'Produk berhasil ditambahkan ke keranjang.'], $summary), 201);
}

if ($method === 'DELETE') {
    $input = getJsonInput();
    $cartItemId = (int)($_GET['id'] ?? ($input['id'] ?? 0));
    $productId = (int)($_GET['product_id'] ?? ($input['product_id'] ?? 0));

    if ($cartItemId <= 0 && $productId <= 0) {
        sendError('ID item keranjang atau ID produk wajib disertakan.', 400);
    }

    if ($cartItemId > 0) {
        $del = $pdo->prepare('DELETE FROM cart_items WHERE id = ? AND user_id = ?');
        $del->execute([$cartItemId, $user['id']]);
    } else {
        $del = $pdo->prepare('DELETE FROM cart_items WHERE product_id = ? AND user_id = ?');
        $del->execute([$productId, $user['id']]);
    }

    if ($del->rowCount() === 0) {
        sendError('Item keranjang tidak ditemukan.', 404);
    }

    $summary = fetchCartSummary($pdo, $user['id']);
    sendJson(array_merge(['message' => 'Item dihapus dari keranjang.'], $summary), 200);
}

sendError('Metode HTTP tidak didukung.', 400);

function fetchCartSummary(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT ci.id AS id,
                ci.id AS cart_item_id,
                ci.user_id,
                ci.product_id,
                ci.quantity,
                ci.created_at AS added_at,
                p.category_id,
                p.name,
                p.brand,
                p.grade,
                p.price,
                p.status,
                p.image_url,
                c.name AS category_name
         FROM cart_items ci
         INNER JOIN products p ON p.id = ci.product_id
         INNER JOIN categories c ON c.id = p.category_id
         WHERE ci.user_id = ?
         ORDER BY ci.created_at DESC, ci.id DESC'
    );
    $stmt->execute([$userId]);
    $rows = $stmt->fetchAll();

    $items = [];
    $totalPrice = 0.0;
    $availableTotal = 0.0;
    $hasSoldItems = false;

    foreach ($rows as $row) {
        $row['id'] = (int)$row['id'];
        $row['cart_item_id'] = (int)$row['cart_item_id'];
        $row['user_id'] = (int)$row['user_id'];
        $row['product_id'] = (int)$row['product_id'];
        $row['category_id'] = (int)$row['category_id'];
        $row['quantity'] = (int)$row['quantity'];
        $row['price'] = (float)$row['price'];

        $lineTotal = $row['price'] * $row['quantity'];
        $totalPrice += $lineTotal;
        if ($row['status'] === 'available') {
            $availableTotal += $lineTotal;
        } else {
            $hasSoldItems = true;
        }

        $items[] = $row;
    }

    return [
        'items' => $items,
        'item_count' => count($items),
        'total_price' => round($totalPrice, 2),
        'available_total_price' => round($availableTotal, 2),
        'has_sold_items' => $hasSoldItems,
    ];
}
