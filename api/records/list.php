<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();

$q     = trim((string) ($_GET['q'] ?? ''));
$limit = min(max((int) ($_GET['limit'] ?? 100), 1), 500);

if ($q !== '') {
    $stmt = db()->prepare(
        'SELECT id, recipient, template_name, subject, status, sent_at
         FROM emails WHERE recipient LIKE :q
         ORDER BY sent_at DESC LIMIT ' . $limit
    );
    $stmt->execute([':q' => '%' . $q . '%']);
    $rows = $stmt->fetchAll();
} else {
    $rows = db()->query(
        'SELECT id, recipient, template_name, subject, status, sent_at
         FROM emails ORDER BY sent_at DESC LIMIT ' . $limit
    )->fetchAll();
}

jsonSuccess($rows);
