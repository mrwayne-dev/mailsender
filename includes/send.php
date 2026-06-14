<?php
/**
 * Project: mailsender
 * send.php — dispatch one HTML email via SMTP and (optionally) copy it to the
 * Spacemail Sent folder over IMAP. Shared by test-email, compose, and resend.
 */

require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/imap.php';
require_once __DIR__ . '/settings.php';

use PHPMailer\PHPMailer\Exception;

/**
 * @return array{ok:bool, error:?string, savedToSent:bool}
 */
function dispatchEmail(string $to, string $subject, string $html): array {
    $mail = createMailer();
    try {
        $mail->addAddress($to);
        $mail->Subject = $subject;
        $mail->Body    = $html;
        $mail->AltBody = trim(html_entity_decode(strip_tags($html), ENT_QUOTES, 'UTF-8'));
        $mail->send();
    } catch (Exception $e) {
        return ['ok' => false, 'error' => $mail->ErrorInfo ?: $e->getMessage(), 'savedToSent' => false];
    }

    $saved = false;
    $s = getSettings();
    if (!empty($s['save_to_sent'])) {
        $res = saveToSent($mail->getSentMIMEMessage());
        $saved = $res['ok'];
    }

    return ['ok' => true, 'error' => null, 'savedToSent' => $saved];
}
