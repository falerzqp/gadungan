<?php

declare(strict_types=1);

// Dipanggil semua endpoint: memuat helper, .env, CORS, database, dan auth.
require_once __DIR__ . '/helpers.php';

loadEnvFile(__DIR__ . '/../.env');
loadEnvFile(__DIR__ . '/../../.env');

require_once __DIR__ . '/cors.php';
configureCors();

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/auth.php';
