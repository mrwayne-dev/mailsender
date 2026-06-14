<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
requireAuth();

$rows = db()->query(
    'SELECT id, name, subject, updated_at FROM templates ORDER BY updated_at DESC'
)->fetchAll();

jsonSuccess($rows);
