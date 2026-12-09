<?php

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';

$pdo = getPdo();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$resource = strtolower(trim((string)($_GET['resource'] ?? ($_GET['type'] ?? 'products'))));

if ($resource === 'categories' || $resource === 'category') {
    handleCategoryRequests($pdo, $method);
    exit;
}

handleProductRequests($pdo, $method);

function handleCategoryRequests(PDO $pdo, string $method): void
{
    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            $id = (int)$_GET['id'];
            $stmt = $pdo->prepare(
                'SELECT c.*, COUNT(p.id) AS product_count
                 FROM categories c
                 LEFT JOIN products p ON p.category_id = c.id
                 WHERE c.id = ?
                 GROUP BY c.id, c.name, c.grade, c.description
                 LIMIT 1'
            );
            $stmt->execute([$id]);
            $category = $stmt->fetch();
            if (!$category) {
                sendError('Kategori tidak ditemukan.', 404);
            }
            $category['id'] = (int)$category['id'];
            $category['product_count'] = (int)$category['product_count'];
            sendJson(['category' => $category], 200);
        }

        $stmt = $pdo->query(
            "SELECT c.*,
                    COUNT(p.id) AS product_count,
                    SUM(CASE WHEN p.status = 'available' THEN 1 ELSE 0 END) AS available_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id, c.name, c.grade, c.description
             ORDER BY c.id ASC"
        );
        $categories = array_map(static function (array $row): array {
            $row['id'] = (int)$row['id'];
            $row['product_count'] = (int)$row['product_count'];
            $row['available_count'] = (int)($row['available_count'] ?? 0);
            return $row;
        }, $stmt->fetchAll());

        sendJson(['categories' => $categories], 200);
    }

    requireAdmin($pdo);
    $input = getJsonInput();

    if ($method === 'POST') {
        $name = trim((string)($input['name'] ?? ''));
        $grade = normalizeGrade(isset($input['grade']) ? (string)$input['grade'] : 'A') ?? 'A';
        $description = trim((string)($input['description'] ?? ''));

        if ($name === '') {
            sendError('Nama kategori wajib diisi.', 400);
        }

        $dup = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1');
        $dup->execute([$name]);
        if ($dup->fetch()) {
            sendError('Nama kategori sudah ada.', 400);
        }

        $stmt = $pdo->prepare('INSERT INTO categories (name, grade, description) VALUES (?, ?, ?)');
        $stmt->execute([$name, $grade, $description !== '' ? $description : null]);
        $newId = (int)$pdo->lastInsertId();

        $fetch = $pdo->prepare('SELECT *, 0 AS product_count, 0 AS available_count FROM categories WHERE id = ? LIMIT 1');
        $fetch->execute([$newId]);
        $category = $fetch->fetch();
        $category['id'] = (int)$category['id'];
        $category['product_count'] = 0;
        $category['available_count'] = 0;

        sendJson([
            'message' => 'Kategori berhasil ditambahkan.',
            'category' => $category,
        ], 201);
    }

    if ($method === 'PUT') {
        $id = (int)($_GET['id'] ?? ($input['id'] ?? 0));
        if ($id <= 0) {
            sendError('ID kategori wajib disertakan.', 400);
        }

        $existingStmt = $pdo->prepare('SELECT * FROM categories WHERE id = ? LIMIT 1');
        $existingStmt->execute([$id]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            sendError('Kategori tidak ditemukan.', 404);
        }

        $name = array_key_exists('name', $input) ? trim((string)$input['name']) : $existing['name'];
        if ($name === '') {
            sendError('Nama kategori tidak boleh kosong.', 400);
        }

        $gradeInput = array_key_exists('grade', $input) ? (string)$input['grade'] : (string)$existing['grade'];
        $grade = normalizeGrade($gradeInput) ?? (string)$existing['grade'];
        $description = array_key_exists('description', $input)
            ? trim((string)$input['description'])
            : (string)($existing['description'] ?? '');

        $dup = $pdo->prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1');
        $dup->execute([$name, $id]);
        if ($dup->fetch()) {
            sendError('Nama kategori sudah digunakan oleh kategori lain.', 400);
        }

        $stmt = $pdo->prepare('UPDATE categories SET name = ?, grade = ?, description = ? WHERE id = ?');
        $stmt->execute([$name, $grade, $description !== '' ? $description : null, $id]);

        $fetch = $pdo->prepare(
            'SELECT c.*, COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             WHERE c.id = ?
             GROUP BY c.id, c.name, c.grade, c.description
             LIMIT 1'
        );
        $fetch->execute([$id]);
        $category = $fetch->fetch();
        $category['id'] = (int)$category['id'];
        $category['product_count'] = (int)$category['product_count'];

        sendJson([
            'message' => 'Kategori berhasil diperbarui.',
            'category' => $category,
        ], 200);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? ($input['id'] ?? 0));
        if ($id <= 0) {
            sendError('ID kategori wajib disertakan.', 400);
        }

        $existing = $pdo->prepare('SELECT id FROM categories WHERE id = ? LIMIT 1');
        $existing->execute([$id]);
        if (!$existing->fetch()) {
            sendError('Kategori tidak ditemukan.', 404);
        }

        $usage = $pdo->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $usage->execute([$id]);
        if ((int)$usage->fetchColumn() > 0) {
            sendError('Kategori masih digunakan oleh produk dan tidak dapat dihapus.', 400);
        }

        $del = $pdo->prepare('DELETE FROM categories WHERE id = ?');
        $del->execute([$id]);

        sendJson(['message' => 'Kategori berhasil dihapus.'], 200);
    }

    sendError('Metode HTTP tidak didukung.', 400);
}

function handleProductRequests(PDO $pdo, string $method): void
{
    if ($method === 'GET') {
        if (isset($_GET['id']) && $_GET['id'] !== '') {
            $id = (int)$_GET['id'];
            $product = fetchProductById($pdo, $id);
            if (!$product) {
                sendError('Produk tidak ditemukan.', 404);
            }
            sendJson(['product' => $product], 200);
        }

        $where = [];
        $params = [];

        $search = trim((string)($_GET['search'] ?? ''));
        if ($search !== '') {
            $like = '%' . $search . '%';
            $where[] = '(p.name LIKE ? OR p.brand LIKE ? OR p.grade LIKE ? OR c.name LIKE ?)';
            array_push($params, $like, $like, $like, $like);
        }

        $categoryId = trim((string)($_GET['category_id'] ?? ''));
        if ($categoryId !== '' && strtolower($categoryId) !== 'all' && strtolower($categoryId) !== 'semua') {
            $where[] = 'p.category_id = ?';
            $params[] = (int)$categoryId;
        }

        $brand = trim((string)($_GET['brand'] ?? ''));
        if ($brand !== '' && strtolower($brand) !== 'all' && strtolower($brand) !== 'semua') {
            $where[] = 'LOWER(p.brand) = LOWER(?)';
            $params[] = $brand;
        }

        $gradeRaw = trim((string)($_GET['grade'] ?? ''));
        if ($gradeRaw !== '' && strtolower($gradeRaw) !== 'all' && strtolower($gradeRaw) !== 'semua') {
            $grade = normalizeGrade($gradeRaw);
            if ($grade === null) {
                sendError('Filter grade tidak valid. Gunakan A, B, atau C.', 400);
            }
            $where[] = 'p.grade = ?';
            $params[] = $grade;
        }

        $minPrice = $_GET['min_price'] ?? '';
        if ($minPrice !== '' && is_numeric($minPrice)) {
            $where[] = 'p.price >= ?';
            $params[] = (float)$minPrice;
        }

        $maxPrice = $_GET['max_price'] ?? '';
        if ($maxPrice !== '' && is_numeric($maxPrice)) {
            $where[] = 'p.price <= ?';
            $params[] = (float)$maxPrice;
        }

        $statusRaw = trim((string)($_GET['status'] ?? ''));
        if ($statusRaw !== '' && strtolower($statusRaw) !== 'all' && strtolower($statusRaw) !== 'semua') {
            $status = normalizeStatus($statusRaw);
            if ($status === null) {
                sendError('Filter status tidak valid. Gunakan available atau sold.', 400);
            }
            $where[] = 'p.status = ?';
            $params[] = $status;
        }

        $sql = 'SELECT p.*, c.name AS category_name
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id';
        if (!empty($where)) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY p.created_at DESC, p.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $products = array_map('formatProductRow', $stmt->fetchAll());

        // Global summary stats and distinct brands for synchronized UI filters/counters
        $statsRow = $pdo->query(
            "SELECT COUNT(*) AS total,
                    SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available,
                    SUM(CASE WHEN status = 'sold' THEN 1 ELSE 0 END) AS sold
             FROM products"
        )->fetch();

        $brandsStmt = $pdo->query('SELECT DISTINCT brand FROM products ORDER BY brand ASC');
        $brands = array_values(array_filter(array_map(static fn($r) => (string)$r['brand'], $brandsStmt->fetchAll())));

        sendJson([
            'products' => $products,
            'meta' => [
                'total' => (int)($statsRow['total'] ?? 0),
                'available' => (int)($statsRow['available'] ?? 0),
                'sold' => (int)($statsRow['sold'] ?? 0),
                'filtered_count' => count($products),
                'brands' => $brands,
            ],
        ], 200);
    }

    // All write endpoints require Admin role
    requireAdmin($pdo);

    // Support POST with _method=PUT for multipart file uploads when updating a product
    $overrideMethod = strtoupper(trim((string)($_POST['_method'] ?? ($_GET['_method'] ?? ($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'] ?? '')))));
    if ($method === 'POST' && $overrideMethod === 'PUT') {
        $method = 'PUT';
    }

    if ($method === 'POST') {
        $data = !empty($_POST) ? $_POST : getJsonInput();
        $validated = validateProductPayload($pdo, $data, true);

        $imageUrl = $validated['image_url'];
        if (!empty($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $imageUrl = handleImageUpload($_FILES['image']);
        }

        $status = $validated['status'] ?? 'available';

        $stmt = $pdo->prepare(
            'INSERT INTO products (category_id, name, brand, grade, price, status, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $validated['category_id'],
            $validated['name'],
            $validated['brand'],
            $validated['grade'],
            $validated['price'],
            $status,
            $imageUrl,
        ]);

        $newId = (int)$pdo->lastInsertId();
        $product = fetchProductById($pdo, $newId);

        sendJson([
            'message' => 'Produk berhasil ditambahkan.',
            'product' => $product,
        ], 201);
    }

    if ($method === 'PUT') {
        $data = !empty($_POST) ? $_POST : getJsonInput();
        $id = (int)($_GET['id'] ?? ($data['id'] ?? 0));
        if ($id <= 0) {
            sendError('ID produk wajib disertakan.', 400);
        }

        $existing = fetchProductById($pdo, $id);
        if (!$existing) {
            sendError('Produk tidak ditemukan.', 404);
        }

        $merged = array_merge($existing, $data);
        $validated = validateProductPayload($pdo, $merged, false);

        $imageUrl = $existing['image_url'];
        if (array_key_exists('image_url', $data) && trim((string)$data['image_url']) !== '') {
            $imageUrl = trim((string)$data['image_url']);
        }

        if (!empty($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $newUploadedUrl = handleImageUpload($_FILES['image']);
            deleteUploadedFileIfLocal($existing['image_url'] ?? null);
            $imageUrl = $newUploadedUrl;
        }

        $stmt = $pdo->prepare(
            'UPDATE products
             SET category_id = ?, name = ?, brand = ?, grade = ?, price = ?, status = ?, image_url = ?
             WHERE id = ?'
        );
        $stmt->execute([
            $validated['category_id'],
            $validated['name'],
            $validated['brand'],
            $validated['grade'],
            $validated['price'],
            $validated['status'] ?? $existing['status'],
            $imageUrl,
            $id,
        ]);

        $updated = fetchProductById($pdo, $id);

        sendJson([
            'message' => 'Produk berhasil diperbarui.',
            'product' => $updated,
        ], 200);
    }

    if ($method === 'DELETE') {
        $input = getJsonInput();
        $id = (int)($_GET['id'] ?? ($input['id'] ?? 0));
        if ($id <= 0) {
            sendError('ID produk wajib disertakan.', 400);
        }

        $existing = fetchProductById($pdo, $id);
        if (!$existing) {
            sendError('Produk tidak ditemukan.', 404);
        }

        $orderRef = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = ?');
        $orderRef->execute([$id]);
        if ((int)$orderRef->fetchColumn() > 0) {
            sendError('Produk sudah ada dalam riwayat pesanan sehingga tidak dapat dihapus. Ubah status menjadi sold sebagai gantinya.', 400);
        }

        $del = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $del->execute([$id]);

        deleteUploadedFileIfLocal($existing['image_url'] ?? null);

        sendJson(['message' => 'Produk berhasil dihapus.'], 200);
    }

    sendError('Metode HTTP tidak didukung.', 400);
}

function fetchProductById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT p.*, c.name AS category_name
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.id = ?
         LIMIT 1'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ? formatProductRow($row) : null;
}

function validateProductPayload(PDO $pdo, array $data, bool $isCreate): array
{
    $categoryId = (int)($data['category_id'] ?? 0);
    $name = trim((string)($data['name'] ?? ''));
    $brand = trim((string)($data['brand'] ?? ''));
    $grade = normalizeGrade(isset($data['grade']) ? (string)$data['grade'] : null);
    $priceRaw = $data['price'] ?? null;
    $statusRaw = isset($data['status']) && trim((string)$data['status']) !== ''
        ? normalizeStatus((string)$data['status'])
        : ($isCreate ? 'available' : null);

    if ($categoryId <= 0) {
        sendError('Kategori produk wajib dipilih.', 400);
    }
    $catStmt = $pdo->prepare('SELECT id FROM categories WHERE id = ? LIMIT 1');
    $catStmt->execute([$categoryId]);
    if (!$catStmt->fetch()) {
        sendError('Kategori tidak ditemukan.', 400);
    }

    if ($name === '') {
        sendError('Nama produk wajib diisi.', 400);
    }
    if ($brand === '') {
        sendError('Brand produk wajib diisi.', 400);
    }
    if ($grade === null) {
        sendError('Grade produk harus A, B, atau C.', 400);
    }
    if ($priceRaw === null || !is_numeric($priceRaw) || (float)$priceRaw <= 0) {
        sendError('Harga produk harus berupa angka lebih dari 0.', 400);
    }
    if (isset($data['status']) && trim((string)$data['status']) !== '' && $statusRaw === null) {
        sendError('Status produk harus available atau sold.', 400);
    }

    $imageUrl = isset($data['image_url']) ? trim((string)$data['image_url']) : '';

    return [
        'category_id' => $categoryId,
        'name' => $name,
        'brand' => $brand,
        'grade' => $grade,
        'price' => round((float)$priceRaw, 2),
        'status' => $statusRaw,
        'image_url' => $imageUrl !== '' ? $imageUrl : null,
    ];
}

function handleImageUpload(array $file): string
{
    $errorCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($errorCode !== UPLOAD_ERR_OK) {
        sendError('Gagal mengunggah file gambar (kode error: ' . $errorCode . ').', 400);
    }

    $maxSize = 5 * 1024 * 1024;
    if ((int)($file['size'] ?? 0) > $maxSize) {
        sendError('Ukuran gambar maksimal 5 MB.', 400);
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');
    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        sendError('File upload tidak valid.', 400);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($tmpPath);
    $allowedMimeToExt = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    if (!is_string($mime) || !isset($allowedMimeToExt[$mime])) {
        sendError('Format gambar harus JPG, PNG, WEBP, atau GIF.', 400);
    }

    $ext = $allowedMimeToExt[$mime];
    $uploadDir = __DIR__ . '/uploads';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
        sendError('Direktori upload tidak dapat dibuat.', 500);
    }

    $filename = 'thrift_' . bin2hex(random_bytes(8)) . '.' . $ext;
    $destination = $uploadDir . '/' . $filename;

    if (!move_uploaded_file($tmpPath, $destination)) {
        sendError('Gagal menyimpan gambar ke server.', 500);
    }

    return 'uploads/' . $filename;
}

function deleteUploadedFileIfLocal(?string $imageUrl): void
{
    if ($imageUrl === null || $imageUrl === '') {
        return;
    }

    $clean = ltrim($imageUrl, '/');
    if (!str_starts_with($clean, 'uploads/')) {
        return;
    }

    $basename = basename($clean);
    if ($basename === '' || $basename === '.gitkeep') {
        return;
    }

    $fullPath = __DIR__ . '/uploads/' . $basename;
    if (is_file($fullPath)) {
        @unlink($fullPath);
    }
}
