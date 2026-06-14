<?php
require_once __DIR__ . '/_bootstrap.php';
requireAuth();

$pdo = db();

$today = (int) $pdo->query(
    "SELECT COUNT(*) FROM emails WHERE status='sent' AND sent_at >= CURDATE()"
)->fetchColumn();

$week = (int) $pdo->query(
    "SELECT COUNT(*) FROM emails WHERE status='sent' AND YEARWEEK(sent_at, 1) = YEARWEEK(CURDATE(), 1)"
)->fetchColumn();

$month = (int) $pdo->query(
    "SELECT COUNT(*) FROM emails WHERE status='sent'
     AND YEAR(sent_at) = YEAR(CURDATE()) AND MONTH(sent_at) = MONTH(CURDATE())"
)->fetchColumn();

$recent = $pdo->query(
    "SELECT id, recipient, template_name, subject, status, sent_at
     FROM emails ORDER BY sent_at DESC LIMIT 5"
)->fetchAll();

$s = getSettings();
$quota = (int) $s['daily_quota'];

jsonSuccess([
    'today'          => $today,
    'week'           => $week,
    'month'          => $month,
    'quota'          => $quota,
    'quotaRemaining' => max($quota - $today, 0),
    'recent'         => $recent,
]);
