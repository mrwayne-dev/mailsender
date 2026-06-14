<?php
/**
 * server.php — router for the PHP built-in dev server only.
 * Usage: php -S localhost:8000 server.php
 *
 * Mirrors the production .htaccess: static files served directly,
 * /api/<path> mapped to api/<path>.php, everything else → index.php (SPA).
 * NOT used in production (Apache + .htaccess handles routing there).
 */

$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));

// Serve existing static files (assets, uploads, etc.) as-is.
$path = __DIR__ . $uri;
if ($uri !== '/' && is_file($path)) {
    return false;
}

// API routing: /api/auth/login → api/auth/login.php
if (strpos($uri, '/api/') === 0) {
    $script = __DIR__ . $uri . '.php';
    if (is_file($script)) {
        require $script;
        return true;
    }
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Endpoint not found.']);
    return true;
}

// SPA fallback.
require __DIR__ . '/index.php';
