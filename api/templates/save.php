<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();
requireMethod('POST');

$b      = jsonBody();
$id     = (int) ($b['id'] ?? 0);
$name   = trim((string) ($b['name'] ?? ''));
$subject = trim((string) ($b['subject'] ?? ''));
$blocks = $b['blocks'] ?? null;

if ($name === '') jsonError('Template name is required.', 422);
if (!is_array($blocks)) jsonError('Template blocks are invalid.', 422);

$blocksJson = json_encode($blocks, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

if ($id > 0) {
    $stmt = db()->prepare(
        'UPDATE templates SET name = :name, subject = :subject, blocks = :blocks WHERE id = :id'
    );
    $stmt->execute([':name' => $name, ':subject' => $subject, ':blocks' => $blocksJson, ':id' => $id]);
} else {
    $stmt = db()->prepare(
        'INSERT INTO templates (name, subject, blocks) VALUES (:name, :subject, :blocks)'
    );
    $stmt->execute([':name' => $name, ':subject' => $subject, ':blocks' => $blocksJson]);
    $id = (int) db()->lastInsertId();
}

jsonSuccess(['id' => $id]);
