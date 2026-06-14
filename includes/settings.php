<?php
/**
 * Project: mailsender
 * getSettings() — the effective configuration: the single settings row
 * layered over .env defaults. Falls back to .env-only if the DB/table is
 * unavailable (e.g. before the schema is installed).
 */

require_once __DIR__ . '/db.php';

function getSettings(): array {
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }

    $env = [
        'smtp_host'           => getenv('SMTP_HOST') ?: '',
        'smtp_port'           => getenv('SMTP_PORT') ?: '',
        'smtp_encryption'     => getenv('MAIL_ENCRYPTION') ?: 'ssl',
        'smtp_user'           => getenv('SMTP_USER') ?: '',
        'smtp_pass'           => getenv('SMTP_PASS') ?: '',
        'smtp_from'           => getenv('SMTP_FROM') ?: '',
        'smtp_from_name'      => getenv('SMTP_FROM_NAME') ?: '',
        'imap_host'           => getenv('IMAP_HOST') ?: '',
        'imap_port'           => getenv('IMAP_PORT') ?: '993',
        'imap_encryption'     => getenv('IMAP_ENCRYPTION') ?: 'ssl',
        'imap_user'           => getenv('IMAP_USER') ?: '',
        'imap_pass'           => getenv('IMAP_PASS') ?: '',
        'imap_sent_folder'    => getenv('IMAP_SENT_FOLDER') ?: 'Sent',
        'save_to_sent'        => 1,
        'default_sender_name' => getenv('SMTP_FROM_NAME') ?: '',
        'reply_to'            => '',
        'brand_logo'          => '',
        'brand_footer'        => '',
        'brand_primary_color' => '#1A1A1A',
        'daily_quota'         => 200,
    ];

    try {
        $row = db()->query('SELECT * FROM settings WHERE id = 1')->fetch();
    } catch (Throwable $e) {
        $row = false;
    }

    if (!$row) {
        return $cache = $env;
    }

    // DB values override .env where they are non-empty/non-null.
    $merged = $env;
    foreach ($row as $key => $value) {
        if ($value === null || $value === '') {
            continue;
        }
        $merged[$key] = $value;
    }
    // Booleans/ints that are legitimately 0 must still come through.
    $merged['save_to_sent'] = (int) $row['save_to_sent'];
    $merged['daily_quota']  = (int) $row['daily_quota'];

    return $cache = $merged;
}
