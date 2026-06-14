<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();

$id = (int) ($_GET['id'] ?? 0);
if ($id <= 0) jsonError('Record id required.', 422);

$stmt = db()->prepare('SELECT * FROM emails WHERE id = :id');
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();
if (!$row) jsonError('Record not found.', 404);

$row['personalization'] = json_decode($row['personalization'] ?? '{}', true) ?: [];
jsonSuccess($row);
