<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();
requireMethod('POST');

$id = (int) (jsonBody()['id'] ?? 0);
if ($id <= 0) jsonError('Template id required.', 422);

$stmt = db()->prepare('SELECT name, subject, blocks FROM templates WHERE id = :id');
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();
if (!$row) jsonError('Template not found.', 404);

$ins = db()->prepare('INSERT INTO templates (name, subject, blocks) VALUES (:name, :subject, :blocks)');
$ins->execute([
    ':name'    => $row['name'] . ' (copy)',
    ':subject' => $row['subject'],
    ':blocks'  => $row['blocks'],
]);

jsonSuccess(['id' => (int) db()->lastInsertId()]);
