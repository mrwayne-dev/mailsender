<?php
require_once dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(dirname(__DIR__)) . '/includes/email_renderer.php';
requireAuth();
requireMethod('POST');

$b      = jsonBody();
$blocks = $b['blocks'] ?? null;
$vars   = $b['vars'] ?? [];

if (!is_array($blocks)) jsonError('Template blocks are invalid.', 422);
if (!is_array($vars)) $vars = [];

$html = renderEmail($blocks, $vars);
jsonSuccess(['html' => $html, 'variables' => extractVariables($blocks)]);
