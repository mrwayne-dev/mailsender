<?php
require_once dirname(__DIR__) . '/_bootstrap.php';

requireMethod('POST');

// Registration is gated by an invite code (set INVITE_CODE in .env).
$inviteExpected = (string) getenv('INVITE_CODE');
if ($inviteExpected === '') {
    jsonError('Registration is disabled.', 403);
}

$body     = jsonBody();
$email    = trim($body['email'] ?? '');
$password = (string) ($body['password'] ?? '');
$invite   = (string) ($body['invite_code'] ?? '');

if (!hash_equals($inviteExpected, $invite)) {
    jsonError('Invalid invite code.', 403);
}
if ($email === '' || $password === '') {
    jsonError('Email and password are required.', 422);
}
if (!validateEmail($email)) {
    jsonError('Enter a valid email address.', 422);
}
if (strlen($password) < 8) {
    jsonError('Password must be at least 8 characters.', 422);
}

// Reject duplicate emails.
$stmt = db()->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
$stmt->execute([':email' => $email]);
if ($stmt->fetch()) {
    jsonError('An account with that email already exists.', 409);
}

$cost = (int) (getenv('PASSWORD_HASH_COST') ?: 12);
$hash = password_hash($password, PASSWORD_BCRYPT, ['cost' => $cost]);

// Never store an empty/failed hash — that would make the account un-loginable.
if (!is_string($hash) || $hash === '') {
    jsonError('Could not secure the password. Please try again.', 500);
}

$ins = db()->prepare('INSERT INTO users (email, password_hash) VALUES (:email, :hash)');
$ins->execute([':email' => $email, ':hash' => $hash]);

$user = ['id' => (int) db()->lastInsertId(), 'email' => $email];
loginUser($user);

jsonSuccess(['email' => $email]);
