<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(dirname(__DIR__)) . '/includes/send.php';
require_once dirname(dirname(__DIR__)) . '/includes/email_renderer.php';

$user = requireAuth();
requireMethod('POST');

$s  = getSettings();
$to = trim((string) (jsonBody()['to'] ?? '')) ?: ($s['smtp_user'] ?: $user['email']);

if (!validateEmail($to)) {
    jsonError('No valid recipient address available for the test.', 422);
}

$template = [
    'brand'  => ['primary' => $s['brand_primary_color'] ?: '#1A1A1A'],
    'blocks' => array_values(array_filter([
        $s['brand_logo'] ? ['type' => 'logo', 'src' => $s['brand_logo'], 'width' => 140] : null,
        ['type' => 'heading', 'text' => 'Test email from Mailsender'],
        ['type' => 'body', 'text' => "If you're reading this, your Spacemail SMTP settings work.\n\nSent at " . date('Y-m-d H:i') . ' UTC.'],
        ['type' => 'button', 'label' => 'It works', 'url' => getenv('APP_URL') ?: '#'],
        $s['brand_footer'] ? ['type' => 'footer', 'text' => $s['brand_footer']] : null,
    ])),
];

$html   = renderEmail($template, []);
$result = dispatchEmail($to, 'Mailsender test email', $html);

if (!$result['ok']) {
    jsonError('Send failed: ' . $result['error'], 502);
}

jsonSuccess(['sentTo' => $to, 'savedToSent' => $result['savedToSent']]);
