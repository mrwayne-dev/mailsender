<?php
require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/config/constants.php';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mailsender — Personalized Email Sender</title>

  <!-- SEO -->
  <meta name="description" content="Send personalized, branded HTML emails through your Spacemail mailbox.">
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0D0D0D">

  <!-- General Sans (Fontshare) -->
  <link rel="preconnect" href="https://api.fontshare.com" crossorigin>
  <link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet">

  <!-- CSS -->
  <link rel="stylesheet" href="/assets/css/main.css">
  <link rel="stylesheet" href="/assets/css/layout.css">
  <link rel="stylesheet" href="/assets/css/components.css">
  <link rel="stylesheet" href="/assets/css/animations.css">

  <!-- Phosphor Icons -->
  <script src="https://unpkg.com/@phosphor-icons/web" defer></script>
</head>
<body>

  <div id="app"></div>
  <div id="toast-host" class="toast-host" aria-live="polite"></div>
  <div id="modal-root"></div>

  <!-- App Entry Point -->
  <script type="module" src="/assets/js/app.js"></script>

</body>
</html>
