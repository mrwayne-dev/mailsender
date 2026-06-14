<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();
requireMethod('POST');

$b = jsonBody();

// Whitelist of updatable text/int columns.
$fields = [
    'smtp_host', 'smtp_port', 'smtp_encryption', 'smtp_user', 'smtp_from',
    'imap_host', 'imap_port', 'imap_encryption', 'imap_user', 'imap_sent_folder',
    'default_sender_name', 'reply_to', 'brand_logo', 'brand_footer',
    'brand_primary_color', 'save_to_sent', 'daily_quota',
];

$set = [];
$params = [];
foreach ($fields as $f) {
    if (!array_key_exists($f, $b)) continue;
    $val = $b[$f];
    if (in_array($f, ['smtp_port', 'imap_port', 'daily_quota', 'save_to_sent'], true)) {
        $val = (int) $val;
    }
    $set[] = "$f = :$f";
    $params[":$f"] = $val;
}

// Passwords only update when a non-empty value is supplied.
foreach (['smtp_pass', 'imap_pass'] as $pw) {
    if (!empty($b[$pw])) {
        $set[] = "$pw = :$pw";
        $params[":$pw"] = $b[$pw];
    }
}

if ($set) {
    $sql = 'UPDATE settings SET ' . implode(', ', $set) . ' WHERE id = 1';
    db()->prepare($sql)->execute($params);
}

jsonSuccess(['saved' => true]);
