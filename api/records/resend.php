<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(dirname(__DIR__)) . '/includes/send.php';
requireAuth();
requireMethod('POST');

$id = (int) (jsonBody()['id'] ?? 0);
if ($id <= 0) jsonError('Record id required.', 422);

$stmt = db()->prepare('SELECT * FROM emails WHERE id = :id');
$stmt->execute([':id' => $id]);
$orig = $stmt->fetch();
if (!$orig) jsonError('Record not found.', 404);

// Re-send the exact previously delivered HTML to the same recipient.
$result = dispatchEmail($orig['recipient'], $orig['subject'], $orig['rendered_html']);

$ins = db()->prepare(
    'INSERT INTO emails (recipient, template_id, template_name, subject, rendered_html, personalization, status, error_message)
     VALUES (:recipient, :tid, :tname, :subject, :html, :pers, :status, :err)'
);
$ins->execute([
    ':recipient' => $orig['recipient'],
    ':tid'       => $orig['template_id'],
    ':tname'     => $orig['template_name'],
    ':subject'   => $orig['subject'],
    ':html'      => $orig['rendered_html'],
    ':pers'      => $orig['personalization'],
    ':status'    => $result['ok'] ? 'sent' : 'failed',
    ':err'       => $result['ok'] ? null : $result['error'],
]);

if (!$result['ok']) {
    jsonError('Resend failed: ' . $result['error'], 502);
}

jsonSuccess(['id' => (int) db()->lastInsertId(), 'savedToSent' => $result['savedToSent']]);
