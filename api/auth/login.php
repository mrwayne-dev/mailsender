<?php
require_once dirname(__DIR__) . '/_bootstrap.php';

requireMethod('POST');

$body     = jsonBody();
$email    = trim($body['email'] ?? '');
$password = (string) ($body['password'] ?? '');

if ($email === '' || $password === '') {
    jsonError('Email and password are required.', 422);
}

$stmt = db()->prepare('SELECT * FROM users WHERE email = :email LIMIT 1');
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    jsonError('Invalid email or password.', 401);
}

loginUser($user);
jsonSuccess(['email' => $user['email']]);
