<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();
requireMethod('POST');

$id = (int) (jsonBody()['id'] ?? 0);
if ($id <= 0) jsonError('Template id required.', 422);

$stmt = db()->prepare('DELETE FROM templates WHERE id = :id');
$stmt->execute([':id' => $id]);

jsonSuccess(['deleted' => true]);
