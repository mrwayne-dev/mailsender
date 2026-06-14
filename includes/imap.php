<?php
/**
 * Project: mailsender
 * imap.php — append a sent message to the Spacemail "Sent" folder via IMAP,
 * so messages sent through SMTP also appear in webmail's Sent folder.
 */

require_once __DIR__ . '/settings.php';

/**
 * Append a raw MIME message to the configured Sent folder.
 *
 * @param string $rawMime  Full MIME (e.g. PHPMailer::getSentMIMEMessage()).
 * @return array{ok:bool,error:?string}
 */
function saveToSent(string $rawMime): array {
    if (!function_exists('imap_open')) {
        return ['ok' => false, 'error' => 'IMAP extension not installed.'];
    }

    $s = getSettings();
    $host = $s['imap_host'] ?? '';
    $user = $s['imap_user'] ?? '';
    $pass = $s['imap_pass'] ?? '';
    if ($host === '' || $user === '' || $pass === '') {
        return ['ok' => false, 'error' => 'IMAP credentials are not configured.'];
    }

    $port    = (int) ($s['imap_port'] ?? 993);
    $enc     = strtolower($s['imap_encryption'] ?? 'ssl');
    $flags   = $enc === 'ssl' ? '/imap/ssl' : '/imap/tls';
    $folder  = $s['imap_sent_folder'] ?? 'Sent';
    $mailbox = '{' . $host . ':' . $port . $flags . '}';

    // Connect to the server (OP_HALFOPEN — no mailbox selected yet).
    $imap = @imap_open($mailbox, $user, $pass, OP_HALFOPEN);
    if ($imap === false) {
        return ['ok' => false, 'error' => 'IMAP connection failed: ' . imap_last_error()];
    }

    // Normalise line endings to CRLF as required by RFC 3501 APPEND.
    $rawMime = preg_replace('/\r\n|\r|\n/', "\r\n", $rawMime);

    $ok = @imap_append($imap, $mailbox . $folder, $rawMime, "\\Seen");
    $err = $ok ? null : ('IMAP append failed: ' . imap_last_error());

    imap_errors(); // drain error stack
    imap_close($imap);

    return ['ok' => (bool) $ok, 'error' => $err];
}
