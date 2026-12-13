<?php

declare(strict_types=1);

/**
 * Initialize PHP session safely when running in HTTP context.
 */
function initSession(): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 86400 * 7,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        @session_start();
    }
}

/**
 * Ambil user yang sedang login dari PHP session.
 */
function getCurrentUser(PDO $pdo): ?array
{
    initSession();
    $userId = (int)($_SESSION['user_id'] ?? 0);
    if ($userId <= 0) {
        return null;
    }

    $stmt = $pdo->prepare('SELECT id, name, username, role, created_at FROM users WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();

    if (!$user) {
        return null;
    }

    $user['id'] = (int)$user['id'];
    return $user;
}

function requireAuth(PDO $pdo): array
{
    $user = getCurrentUser($pdo);
    if ($user === null) {
        sendError('Autentikasi diperlukan. Silakan login terlebih dahulu.', 401);
    }
    return $user;
}

function requireAdmin(PDO $pdo): array
{
    $user = requireAuth($pdo);
    if ($user['role'] !== 'admin') {
        sendError('Akses ditolak. Endpoint ini khusus untuk Admin.', 403);
    }
    return $user;
}

function requireBuyer(PDO $pdo): array
{
    $user = requireAuth($pdo);
    if ($user['role'] !== 'buyer') {
        sendError('Akses ditolak. Fitur belanja khusus untuk akun Buyer.', 403);
    }
    return $user;
}
