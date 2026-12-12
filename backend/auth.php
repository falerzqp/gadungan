<?php

declare(strict_types=1);

require_once __DIR__ . '/config/db.php';

$pdo = getPdo();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$input = $method === 'GET' ? [] : getJsonInput();
$action = strtolower(trim((string)($_GET['action'] ?? ($input['action'] ?? ''))));

if ($method === 'GET') {
    if ($action === 'logout') {
        handleLogout();
    }
    $user = requireAuth($pdo);
    sendJson(['user' => $user], 200);
}

if ($method !== 'POST') {
    sendError('Metode HTTP tidak didukung untuk endpoint autentikasi.', 400);
}

if ($action === 'register') {
    handleRegister($pdo, $input);
} elseif ($action === 'login') {
    handleLogin($pdo, $input);
} elseif ($action === 'logout') {
    handleLogout();
} else {
    sendError('Action autentikasi tidak valid. Gunakan register, login, atau logout.', 400);
}

function handleRegister(PDO $pdo, array $input): void
{
    $name = trim((string)($input['name'] ?? ''));
    $username = strtolower(trim((string)($input['username'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($name === '' || mb_strlen($name) < 2) {
        sendError('Nama minimal 2 karakter.', 400);
    }
    if (!preg_match('/^[a-z0-9._-]{3,100}$/', $username)) {
        sendError('Username minimal 3 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau strip.', 400);
    }
    if (strlen($password) < 6) {
        sendError('Password minimal 6 karakter.', 400);
    }

    $check = $pdo->prepare('SELECT id FROM users WHERE username = ? LIMIT 1');
    $check->execute([$username]);
    if ($check->fetch()) {
        sendError('Username sudah terdaftar. Silakan login.', 400);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $stmt = $pdo->prepare('INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)');
    $stmt->execute([$name, $username, $hash, 'buyer']);

    $userId = (int)$pdo->lastInsertId();
    $fetch = $pdo->prepare('SELECT id, name, username, role, created_at FROM users WHERE id = ? LIMIT 1');
    $fetch->execute([$userId]);
    $user = $fetch->fetch();
    $user['id'] = (int)$user['id'];

    initSession();
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['role'] = $user['role'];

    $token = createAuthToken($user);

    sendJson([
        'message' => 'Registrasi berhasil.',
        'user' => $user,
        'token' => $token,
    ], 201);
}

function handleLogin(PDO $pdo, array $input): void
{
    $username = strtolower(trim((string)($input['username'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($username === '' || $password === '') {
        sendError('Username dan password wajib diisi.', 400);
    }

    $stmt = $pdo->prepare('SELECT id, name, username, password, role, created_at FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password'])) {
        sendError('Username atau password salah.', 401);
    }

    unset($row['password']);
    $row['id'] = (int)$row['id'];

    initSession();
    $_SESSION['user_id'] = $row['id'];
    $_SESSION['role'] = $row['role'];

    $token = createAuthToken($row);

    sendJson([
        'message' => 'Login berhasil.',
        'user' => $row,
        'token' => $token,
    ], 200);
}

function handleLogout(): void
{
    initSession();
    $_SESSION = [];
    if (PHP_SAPI !== 'cli' && ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'] ?? '/',
            $params['domain'] ?? '',
            (bool)($params['secure'] ?? false),
            (bool)($params['httponly'] ?? true)
        );
    }
    @session_destroy();

    sendJson(['message' => 'Logout berhasil.'], 200);
}
