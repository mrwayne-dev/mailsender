<?php
/**
 * Project: mailsender
 * Seed the single owner account.
 *
 * Usage:
 *   php config/seed.php <email> <password>
 *
 * Re-running with the same email updates the password.
 */

require_once __DIR__ . '/env.php';
require_once dirname(__DIR__) . '/includes/db.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("This script is CLI-only.\n");
}

$email    = $argv[1] ?? null;
$password = $argv[2] ?? null;

if (!$email || !$password) {
    fwrite(STDERR, "Usage: php config/seed.php <email> <password>\n");
    exit(1);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Invalid email address.\n");
    exit(1);
}

$cost = (int) (getenv('PASSWORD_HASH_COST') ?: 12);
$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => $cost]);

$stmt = db()->prepare(
    'INSERT INTO users (email, password_hash) VALUES (:email, :hash)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)'
);
$stmt->execute([':email' => $email, ':hash' => $hash]);

echo "Owner account ready: {$email}\n";
