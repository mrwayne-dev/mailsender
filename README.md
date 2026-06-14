# Mailsender — Personalized Email Sender

A login-protected web app for sending personalized, branded HTML emails through a
Spacemail mailbox. Emails are delivered over SMTP and copied into the Spacemail
**Sent** folder over IMAP. Styled with the Crestmark design system.

---

## Features

- **Dashboard** — emails sent today / this week / this month, daily quota remaining, 5 recent sends.
- **Compose** — pick a template, enter a recipient, fill auto-detected personalization fields, live preview, send.
- **Templates** — block-based editor (logo, heading, body, button, divider, spacer, footer), brand colors, logo upload, one-click `{{variable}}` insertion, desktop/mobile live preview, duplicate.
- **Records** — searchable table of every send; open any row to view the exact delivered email; one-click resend.
- **Settings** — SMTP & IMAP credentials, save-to-Sent toggle, default sender name / reply-to, brand defaults, send a test email.

---

## Tech Stack

- PHP 8.3 (JSON API under `api/`), MySQL (PDO)
- Vanilla-JS SPA (history-API router, ES modules) under `assets/js/`
- PHPMailer 7 (SMTP) + PHP `imap` extension (Sent copies)
- General Sans (Fontshare) + Phosphor Icons

---

## Setup

```bash
# 1. PHP IMAP extension (for save-to-Sent)
sudo apt install php8.3-imap && sudo phpenmod imap

# 2. Dependencies
composer install

# 3. Configure credentials
cp .env.example .env   # then edit DB_* and SMTP_*/IMAP_* values

# 4. Database
mysql -u root -p -e "CREATE DATABASE mailsender CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p mailsender < config/schema.sql

# 5. (Optional) load the generic "Starter Template"
php config/seed_templates.php

# 6. Run (dev)
php -S localhost:8000 server.php
```

Open <http://localhost:8000>. Use **Create one** on the login page to register at
`/register` — account creation requires the **invite code** set as `INVITE_CODE`
in `.env`. (A CLI fallback, `php config/seed.php you@example.com 'password'`, also
works and bypasses the invite code.) In production, point Apache at the project root —
`.htaccess` handles routing (the dev `server.php` is not used there).

> **Note:** `server.php` is a router for PHP's built-in dev server only. It
> mirrors `.htaccess`: static files served directly, `/api/<path>` → `api/<path>.php`,
> everything else → `index.php`.

---

## Email deliverability (SPF / DKIM / DMARC)

These pass based on DNS records for the **sending domain**, not application code.
Configure on your domain's DNS:

- **SPF** — `TXT @  "v=spf1 include:spacemail.com ~all"` (use the include Spacemail provides).
- **DKIM** — add the CNAME/TXT selector record from the Spacemail control panel.
- **DMARC** — `TXT _dmarc  "v=DMARC1; p=quarantine; rua=mailto:postmaster@yourdomain"`.

The renderer already produces table-based, inline-styled, mobile-responsive HTML
that renders in Gmail, Outlook, and Apple Mail.

---

## Project Layout

```
index.php              SPA shell (loads CSS + app.js)
server.php             dev-server router (built-in PHP server only)
config/                env loader, constants, JSON responses, schema.sql, seed.php
includes/              db, auth, settings, mailer, imap, send, email_renderer, helpers, headers
api/                   JSON endpoints (auth/, templates/, compose/, records/, settings/, dashboard, upload)
assets/css/            main (tokens) · layout · components · animations
assets/js/             app.js · router.js · utils/ · components/ · pages/{public,user}/
uploads/               uploaded logos (gitignored)
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for the design rationale.
