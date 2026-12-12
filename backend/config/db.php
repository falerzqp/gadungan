<?php

declare(strict_types=1);

/**
 * Load key=value pairs from .env file without overriding existing environment variables.
 */
function loadEnvFile(string $path): void
{
    if (!is_file($path) || !is_readable($path)) {
        return;
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }

    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }

        $eqPos = strpos($trimmed, '=');
        if ($eqPos === false) {
            continue;
        }

        $key = trim(substr($trimmed, 0, $eqPos));
        $val = trim(substr($trimmed, $eqPos + 1));

        if ($key === '') {
            continue;
        }

        if (
            (str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))
        ) {
            $val = substr($val, 1, -1);
        }

        if (getenv($key) === false && !array_key_exists($key, $_ENV)) {
            putenv($key . '=' . $val);
            $_ENV[$key] = $val;
            $_SERVER[$key] = $val;
        }
    }
}

loadEnvFile(__DIR__ . '/../.env');
loadEnvFile(__DIR__ . '/../../.env');

/**
 * Retrieve environment variable with fallback default.
 */
function envValue(string $key, string $default = ''): string
{
    $val = getenv($key);
    if ($val !== false) {
        return (string)$val;
    }
    if (isset($_ENV[$key])) {
        return (string)$_ENV[$key];
    }
    if (isset($_SERVER[$key])) {
        return (string)$_SERVER[$key];
    }
    return $default;
}

/**
 * Send CORS headers for Vite dev server and handle OPTIONS preflight requests.
 */
function configureCors(): void
{
    if (PHP_SAPI === 'cli' || headers_sent()) {
        return;
    }

    $configuredOrigins = envValue('CORS_ORIGIN', 'http://localhost:5173');
    $allowedOrigins = array_filter(array_map('trim', explode(',', $configuredOrigins)));
    if (!in_array('http://127.0.0.1:5173', $allowedOrigins, true) && in_array('http://localhost:5173', $allowedOrigins, true)) {
        $allowedOrigins[] = 'http://127.0.0.1:5173';
    }

    $requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($requestOrigin !== '' && in_array($requestOrigin, $allowedOrigins, true)) {
        header('Access-Control-Allow-Origin: ' . $requestOrigin);
    } else {
        header('Access-Control-Allow-Origin: ' . ($allowedOrigins[0] ?? 'http://localhost:5173'));
    }

    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Auth-Token');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

configureCors();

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
 * Send JSON response with HTTP status code and terminate execution.
 */
function sendJson(array $data, int $statusCode = 200): void
{
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
        http_response_code($statusCode);
    }
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Send standardized error JSON response.
 */
function sendError(string $message, int $statusCode = 400, array $extra = []): void
{
    sendJson(array_merge(['error' => true, 'message' => $message], $extra), $statusCode);
}

/**
 * Parse JSON request body or fall back to POST fields.
 */
function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if (is_string($raw) && trim($raw) !== '') {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            return $decoded;
        }
    }
    if (!empty($_POST)) {
        return $_POST;
    }
    return [];
}

/**
 * Get singleton PDO connection to MySQL.
 */
function getPdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = envValue('DB_HOST', '127.0.0.1');
    $port = envValue('DB_PORT', '3306');
    $dbName = envValue('DB_NAME', 'thrift_its');
    $user = envValue('DB_USER', 'root');
    $pass = envValue('DB_PASS', '');

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $dbName);

    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        sendError('Koneksi database gagal. Pastikan MySQL aktif dan skema sudah diimport.', 500);
    }

    return $pdo;
}

function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): ?string
{
    $remainder = strlen($data) % 4;
    if ($remainder > 0) {
        $data .= str_repeat('=', 4 - $remainder);
    }
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? null : $decoded;
}

/**
 * Create a signed HMAC-SHA256 bearer token for stateless CORS API auth.
 */
function createAuthToken(array $user): string
{
    $secret = envValue('APP_SECRET', 'thrift-its-one-of-one-local-secret-key');
    $header = base64UrlEncode(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $now = time();
    $payload = base64UrlEncode(json_encode([
        'sub' => (int)$user['id'],
        'role' => (string)$user['role'],
        'iat' => $now,
        'exp' => $now + (86400 * 7),
    ]));
    $signature = base64UrlEncode(hash_hmac('sha256', $header . '.' . $payload, $secret, true));
    return $header . '.' . $payload . '.' . $signature;
}

/**
 * Verify signed bearer token and return decoded claims or null.
 */
function verifyAuthToken(string $token): ?array
{
    $parts = explode('.', trim($token));
    if (count($parts) !== 3) {
        return null;
    }

    [$header, $payload, $signature] = $parts;
    $secret = envValue('APP_SECRET', 'thrift-its-one-of-one-local-secret-key');
    $expected = base64UrlEncode(hash_hmac('sha256', $header . '.' . $payload, $secret, true));

    if (!hash_equals($expected, $signature)) {
        return null;
    }

    $decodedJson = base64UrlDecode($payload);
    if ($decodedJson === null) {
        return null;
    }

    $claims = json_decode($decodedJson, true);
    if (!is_array($claims) || empty($claims['sub'])) {
        return null;
    }

    if (isset($claims['exp']) && (int)$claims['exp'] < time()) {
        return null;
    }

    return $claims;
}

/**
 * Extract bearer token from Authorization or X-Auth-Token headers.
 */
function getBearerToken(): ?string
{
    $headers = [];
    if (function_exists('apache_request_headers')) {
        $rawHeaders = @apache_request_headers();
        if (is_array($rawHeaders)) {
            foreach ($rawHeaders as $k => $v) {
                $headers[strtolower((string)$k)] = (string)$v;
            }
        }
    }

    $authHeader = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? $headers['authorization']
        ?? '';

    if (preg_match('/^Bearer\s+(.+)$/i', trim($authHeader), $matches)) {
        return trim($matches[1]);
    }

    $xToken = $_SERVER['HTTP_X_AUTH_TOKEN'] ?? $headers['x-auth-token'] ?? '';
    if (trim($xToken) !== '') {
        return trim($xToken);
    }

    return null;
}

/**
 * Resolve currently authenticated user from Bearer token or PHP session.
 */
function getCurrentUser(PDO $pdo): ?array
{
    $userId = null;

    $token = getBearerToken();
    if ($token !== null) {
        $claims = verifyAuthToken($token);
        if ($claims !== null) {
            $userId = (int)$claims['sub'];
        }
    }

    if ($userId === null) {
        initSession();
        if (!empty($_SESSION['user_id'])) {
            $userId = (int)$_SESSION['user_id'];
        }
    }

    if ($userId === null || $userId <= 0) {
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

/**
 * Normalize product grade input (e.g. "Grade A" or "a" -> "A").
 */
function normalizeGrade(?string $grade): ?string
{
    if ($grade === null) {
        return null;
    }
    $clean = strtoupper(trim($grade));
    $clean = preg_replace('/^GRADE\s+/i', '', $clean);
    if (in_array($clean, ['A', 'B', 'C'], true)) {
        return $clean;
    }
    return null;
}

/**
 * Normalize product status input ("available" | "sold").
 */
function normalizeStatus(?string $status): ?string
{
    if ($status === null) {
        return null;
    }
    $clean = strtolower(trim($status));
    if (in_array($clean, ['available', 'sold'], true)) {
        return $clean;
    }
    return null;
}

/**
 * Cast product database fields to clean JSON types.
 */
function formatProductRow(array $row): array
{
    $row['id'] = (int)$row['id'];
    $row['category_id'] = (int)$row['category_id'];
    $row['price'] = (float)$row['price'];
    return $row;
}
