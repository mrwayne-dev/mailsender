<?php
/**
 * Project: mailsender
 * Session-based auth for the single owner account.
 */

require_once __DIR__ . '/db.php';
require_once dirname(__DIR__) . '/config/responses.php';

function startSession(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $lifetime = (int) (getenv('SESSION_LIFETIME') ?: 3600);
    session_set_cookie_params([
        'lifetime' => $lifetime,
        'path'     => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function loginUser(array $user): void {
    startSession();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['email']   = $user['email'];
}

function logoutUser(): void {
    startSession();
    $_SESSION = [];
    session_destroy();
}

/** Number of registered accounts (used to gate first-user registration). */
function userCount(): int {
    return (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();
}

function currentUser(): ?array {
    startSession();
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    return ['id' => (int) $_SESSION['user_id'], 'email' => $_SESSION['email'] ?? ''];
}

/** Guard: stop the request with 401 JSON if not authenticated. */
function requireAuth(): array {
    $user = currentUser();
    if ($user === null) {
        jsonError('Authentication required.', 401);
    }
    return $user;
}
