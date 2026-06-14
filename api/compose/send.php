<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(dirname(__DIR__)) . '/includes/email_renderer.php';
require_once dirname(dirname(__DIR__)) . '/includes/send.php';
requireAuth();
requireMethod('POST');

$b         = jsonBody();
$recipient = trim((string) ($b['recipient'] ?? ''));
$templateId = (int) ($b['template_id'] ?? 0);
$vars      = is_array($b['vars'] ?? null) ? $b['vars'] : [];

if (!validateEmail($recipient)) {
    jsonError('A valid recipient email is required.', 422);
}
if ($templateId <= 0) {
    jsonError('Choose a template to send.', 422);
}

// Daily quota check.
$s = getSettings();
$quota = (int) $s['daily_quota'];
if ($quota > 0) {
    $sentToday = (int) db()->query(
        "SELECT COUNT(*) FROM emails WHERE status='sent' AND sent_at >= CURDATE()"
    )->fetchColumn();
    if ($sentToday >= $quota) {
        jsonError("Daily send quota reached ({$quota}).", 429);
    }
}

// Load template.
$stmt = db()->prepare('SELECT * FROM templates WHERE id = :id');
$stmt->execute([':id' => $templateId]);
$tpl = $stmt->fetch();
if (!$tpl) jsonError('Template not found.', 404);

$blocks  = json_decode($tpl['blocks'], true) ?: ['brand' => [], 'blocks' => []];
$subject = applyVariables($tpl['subject'] ?: $tpl['name'], $vars);
$html    = renderEmail($blocks, $vars);

// Dispatch.
$result = dispatchEmail($recipient, $subject, $html);

// Record (sent or failed).
$ins = db()->prepare(
    'INSERT INTO emails (recipient, template_id, template_name, subject, rendered_html, personalization, status, error_message)
     VALUES (:recipient, :tid, :tname, :subject, :html, :pers, :status, :err)'
);
$ins->execute([
    ':recipient' => $recipient,
    ':tid'       => $templateId,
    ':tname'     => $tpl['name'],
    ':subject'   => $subject,
    ':html'      => $html,
    ':pers'      => json_encode($vars, JSON_UNESCAPED_UNICODE),
    ':status'    => $result['ok'] ? 'sent' : 'failed',
    ':err'       => $result['ok'] ? null : $result['error'],
]);

if (!$result['ok']) {
    jsonError('Send failed: ' . $result['error'], 502);
}

jsonSuccess([
    'id'          => (int) db()->lastInsertId(),
    'savedToSent' => $result['savedToSent'],
]);
