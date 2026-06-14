<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(dirname(__DIR__)) . '/includes/email_renderer.php';
requireAuth();

$id = (int) ($_GET['id'] ?? 0);
if ($id <= 0) jsonError('Template id required.', 422);

$stmt = db()->prepare('SELECT * FROM templates WHERE id = :id');
$stmt->execute([':id' => $id]);
$row = $stmt->fetch();
if (!$row) jsonError('Template not found.', 404);

$row['blocks'] = json_decode($row['blocks'], true) ?: ['brand' => [], 'blocks' => []];
$row['variables'] = extractVariables($row['blocks']);

jsonSuccess($row);
