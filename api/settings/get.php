<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();

$row = db()->query('SELECT * FROM settings WHERE id = 1')->fetch() ?: [];

// Never expose stored passwords; report whether they are set instead.
$smtpPassSet = !empty($row['smtp_pass']) || getenv('SMTP_PASS');
$imapPassSet = !empty($row['imap_pass']) || getenv('IMAP_PASS');
unset($row['smtp_pass'], $row['imap_pass']);

// Fall back to .env values for display where the DB row is empty.
$eff = getSettings();
$display = [
    'smtp_host'           => $row['smtp_host']        ?? $eff['smtp_host'],
    'smtp_port'           => $row['smtp_port']        ?? $eff['smtp_port'],
    'smtp_encryption'     => $row['smtp_encryption']  ?? $eff['smtp_encryption'],
    'smtp_user'           => $row['smtp_user']        ?? $eff['smtp_user'],
    'smtp_from'           => $row['smtp_from']        ?? $eff['smtp_from'],
    'imap_host'           => $row['imap_host']        ?? $eff['imap_host'],
    'imap_port'           => $row['imap_port']        ?? $eff['imap_port'],
    'imap_encryption'     => $row['imap_encryption']  ?? $eff['imap_encryption'],
    'imap_user'           => $row['imap_user']        ?? $eff['imap_user'],
    'imap_sent_folder'    => $row['imap_sent_folder'] ?? $eff['imap_sent_folder'],
    'save_to_sent'        => (int) ($row['save_to_sent'] ?? 1),
    'default_sender_name' => $row['default_sender_name'] ?? $eff['default_sender_name'],
    'reply_to'            => $row['reply_to']         ?? '',
    'brand_logo'          => $row['brand_logo']       ?? '',
    'brand_footer'        => $row['brand_footer']     ?? '',
    'brand_primary_color' => $row['brand_primary_color'] ?? '#1A1A1A',
    'daily_quota'         => (int) ($row['daily_quota'] ?? 200),
    'smtp_pass_set'       => (bool) $smtpPassSet,
    'imap_pass_set'       => (bool) $imapPassSet,
];

jsonSuccess($display);
