<?php

declare(strict_types=1);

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
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}
