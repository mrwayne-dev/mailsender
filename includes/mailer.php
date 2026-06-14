<?php
/**
 * Project: mailsender
 * PHPMailer wrapper configured for Spacemail (SSL/465 by default).
 *
 * createMailer() builds a ready-to-use PHPMailer instance. SMTP credentials
 * come from the settings row when present, falling back to .env values.
 */

require_once dirname(__DIR__) . '/vendor/autoload.php';
require_once __DIR__ . '/settings.php';

use PHPMailer\PHPMailer\PHPMailer;

function createMailer(): PHPMailer {
    $s = getSettings();

    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host     = $s['smtp_host'] ?: 'mail.spacemail.com';
    $mail->SMTPAuth = true;
    $mail->Username = $s['smtp_user'];
    $mail->Password = $s['smtp_pass'];

    $encryption = strtolower($s['smtp_encryption'] ?: 'ssl');
    if ($encryption === 'ssl' || $encryption === 'smtps') {
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        $mail->Port = (int)($s['smtp_port'] ?: 465);
    } else {
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = (int)($s['smtp_port'] ?: 587);
    }

    $fromName = $s['default_sender_name'] ?: ($s['smtp_from_name'] ?: 'mailsender');
    $mail->setFrom($s['smtp_from'] ?: $s['smtp_user'], $fromName);

    if (!empty($s['reply_to'])) {
        $mail->addReplyTo($s['reply_to'], $fromName);
    }

    $mail->CharSet  = 'UTF-8';
    $mail->Encoding = 'base64';
    $mail->isHTML(true);

    return $mail;
}
