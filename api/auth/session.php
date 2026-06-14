<?php
require_once dirname(__DIR__) . '/_bootstrap.php';

$user = currentUser();
jsonSuccess([
    'authenticated' => $user !== null,
    'email'         => $user['email'] ?? null,
]);
