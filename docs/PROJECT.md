# Mailsender — Complete Project Documentation

> A login-protected web app for sending personalized, branded HTML emails through a
> Spacemail mailbox. Emails are delivered over SMTP and copied into the Spacemail
> **Sent** folder over IMAP. The interface follows the **Crestmark** design system.

---

## Table of Contents

1. [What It Is](#1-what-it-is)
2. [Feature Overview](#2-feature-overview)
3. [Technology Stack](#3-technology-stack)
4. [High-Level Architecture](#4-high-level-architecture)
5. [Directory Structure](#5-directory-structure)
6. [Request Lifecycle](#6-request-lifecycle)
7. [Database Schema](#7-database-schema)
8. [Backend — PHP Layer](#8-backend--php-layer)
9. [API Reference](#9-api-reference)
10. [Frontend — SPA Layer](#10-frontend--spa-layer)
11. [Authentication & Registration](#11-authentication--registration)
12. [The Email Pipeline](#12-the-email-pipeline)
13. [Templates & the Block Model](#13-templates--the-block-model)
14. [Personalization Variables](#14-personalization-variables)
15. [Settings](#15-settings)
16. [Design System (Crestmark)](#16-design-system-crestmark)
17. [Responsive & Mobile Behaviour](#17-responsive--mobile-behaviour)
18. [Configuration & Environment](#18-configuration--environment)
19. [Installation & Setup](#19-installation--setup)
20. [Running the App](#20-running-the-app)
21. [Deliverability (SPF / DKIM / DMARC)](#21-deliverability-spf--dkim--dmarc)
22. [Security Considerations](#22-security-considerations)
23. [Known Limitations & Future Work](#23-known-limitations--future-work)
24. [File-by-File Index](#24-file-by-file-index)

---

## 1. What It Is

Mailsender is a single-owner internal tool for composing and sending **personalized,
branded HTML emails** through a real mailbox (built and tested against **Spacemail**).
Unlike a transactional API or a bulk marketing platform, it is designed for a person
who wants to send well-designed one-to-one emails that:

- Go out through their **own mailbox** (so replies and reputation belong to them).
- Are **saved to the mailbox's Sent folder** (so the mailbox stays the source of truth).
- Are **personalized per recipient** via `{{variables}}`.
- Are **recorded** so every send can be reviewed, audited, and re-sent.

The app is a **single-page application (SPA)** in vanilla JavaScript talking to a
**vanilla-PHP JSON API**, backed by **MySQL**. There is no framework.

---

## 2. Feature Overview

| Area | Capabilities |
|---|---|
| **Dashboard** | Emails sent today / this week / this month · daily quota remaining · 5 most recent sends |
| **Compose** | Pick a saved template · enter a recipient · fill auto-detected personalization fields · live preview · send |
| **Templates** | Block-based editor (logo, heading, body, button, divider, spacer, footer) · brand colors · logo upload · one-click variable insertion · live desktop/mobile preview · duplicate · new templates inherit brand defaults |
| **Records** | Searchable table of every send (date, recipient, template, status) · open any row to view the **exact delivered HTML** · one-click resend |
| **Settings** | SMTP & IMAP credentials · save-to-Sent toggle · default sender name & reply-to · brand defaults (logo, footer, primary color) · daily quota · send a test email |
| **Built-in** | Sends saved to the Spacemail **Sent** folder via IMAP · mobile-responsive emails · login-protected access · invite-code registration · mobile-friendly UI with a floating nav dock |

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Server language | **PHP 8.3** (no framework) |
| Database | **MySQL** via **PDO** (prepared statements, exceptions) |
| Email send | **PHPMailer 7** over SMTP (SSL/465 for Spacemail) |
| Sent-folder copy | PHP **`imap`** extension (`imap_append`) |
| Frontend | **Vanilla JavaScript** ES modules, history-API SPA |
| Styling | Hand-written CSS with custom properties (design tokens) |
| Fonts / icons | **General Sans** (Fontshare CDN) · **Phosphor Icons** (CDN) |
| Dev server | PHP built-in server + `server.php` router |
| Production server | Apache + `.htaccess` (runs as `www-data`) |

---

## 4. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│ Browser (SPA)                                                  │
│   index.php  →  app.js  →  router.js                           │
│                     │                                          │
│        ┌────────────┼─────────────┐                           │
│   pages/public/   components/    pages/user/                   │
│   (login,         (shell, nav    (dashboard, compose,         │
│    register)       dock, modal,   templates, records,         │
│                    preview,       settings)                   │
│                    block-editor,                              │
│                    toast, loader)                            │
│                     │                                          │
│              utils/api.js  ── fetch JSON ──────────────┐      │
└────────────────────────────────────────────────────────┼──────┘
                                                          │
┌──────────────────────────────────────────────────────────────┐
│ PHP JSON API  (api/*.php)                                      │
│   _bootstrap.php → env, headers, db, auth, settings, helpers   │
│        │                                                       │
│   includes/                                                    │
│     auth.php          (sessions, guards)                       │
│     db.php            (PDO)                                    │
│     settings.php      (effective config = DB over .env)        │
│     email_renderer.php(blocks + vars → responsive HTML)        │
│     mailer.php        (PHPMailer factory)                      │
│     send.php          (SMTP send + IMAP Sent copy)             │
│     imap.php          (imap_append to Sent)                    │
│        │                                                       │
│   MySQL: users · settings · templates · emails                │
│   Spacemail: SMTP (send) · IMAP (Sent copy)                   │
└──────────────────────────────────────────────────────────────┘
```

**Design principles**

- **One responsibility per file.** Each API endpoint does one thing and returns JSON.
- **Single source of truth for rendering.** `email_renderer.php` produces the HTML used
  for live preview, sending, and the stored record — so what you preview equals what is
  delivered equals what is recorded.
- **Config layering.** `.env` provides defaults; the `settings` table overrides them at
  runtime, so credentials/branding are editable in the UI without editing files.

---

## 5. Directory Structure

```
mailsender/
├── index.php                 SPA shell (loads CSS, fonts, app.js)
├── server.php                Dev-server router (built-in PHP server only)
├── .htaccess                 Apache routing + file protection (production)
├── .env / .env.example       Environment configuration
├── composer.json/.lock       PHP dependencies (PHPMailer)
│
├── config/
│   ├── env.php               .env loader (into getenv/$_ENV)
│   ├── constants.php         APP_ROOT, paths, error reporting, timezone
│   ├── responses.php         jsonSuccess() / jsonError()
│   ├── schema.sql            Database schema (run once)
│   └── seed.php              CLI: create the owner account
│
├── includes/
│   ├── db.php                PDO connection (memoized)
│   ├── auth.php              Sessions, requireAuth(), userCount()
│   ├── settings.php          getSettings() — DB row merged over .env
│   ├── headers.php           CORS + JSON content type
│   ├── helpers.php           sanitize(), validateEmail()
│   ├── mailer.php            createMailer() — PHPMailer for Spacemail
│   ├── imap.php              saveToSent() — IMAP append
│   ├── send.php              dispatchEmail() — send + Sent copy
│   └── email_renderer.php    renderEmail(), applyVariables(), extractVariables()
│
├── api/
│   ├── _bootstrap.php        Shared endpoint bootstrap + helpers
│   ├── dashboard.php
│   ├── upload.php            Logo/image upload
│   ├── auth/                 login, logout, session, register
│   ├── templates/            list, get, save, duplicate, delete
│   ├── compose/              preview, send
│   ├── records/              list, get, resend
│   └── settings/             get, save, test-email
│
├── assets/
│   ├── css/                  main, layout, components, animations
│   └── js/
│       ├── app.js            Bootstrap + route table
│       ├── router.js         History-API router + auth guard
│       ├── utils/            api.js, dom.js, format.js
│       ├── components/       shell, toast, modal, preview, block-editor, loader
│       └── pages/
│           ├── public/       login, register, auth-shared
│           └── user/         dashboard, compose, templates, records, settings
│
├── uploads/                  Uploaded logos (gitignored; group-writable by www-data)
└── docs/PROJECT.md           This document
```

---

## 6. Request Lifecycle

**App load (any URL):**
1. The web server serves `index.php` for all non-file routes (`.htaccess` in production,
   `server.php` in dev).
2. `index.php` loads the CSS, General Sans, Phosphor, and `app.js` as an ES module.
3. `app.js` calls `GET /api/auth/session` to learn whether the visitor is authenticated,
   registers the route table, and starts the router.
4. `router.js` matches `location.pathname`, applies the auth guard, and renders the page
   module into either the full screen (public pages) or the app shell's content area.

**API call:**
1. `utils/api.js` issues `fetch('/api/<path>', …)` with `credentials: same-origin`.
2. In production Apache rewrites `/api/foo` → `api/foo.php`; in dev `server.php` maps it.
3. The endpoint requires `_bootstrap.php`, calls `requireAuth()` if needed, performs its
   work, and returns JSON via `jsonSuccess()` / `jsonError()`.
4. `api.js` parses the JSON; on HTTP 401 it dispatches `auth:expired` → redirect to
   `/login`; on failure it throws `ApiError` carrying the server message.

---

## 7. Database Schema

Defined in [`config/schema.sql`](../config/schema.sql) (MySQL, `utf8mb4`).

### `users`
The owner account(s). Created via registration or the seed script.

| Column | Type | Notes |
|---|---|---|
| `id` | INT UNSIGNED PK AI | |
| `email` | VARCHAR(255) UNIQUE | login identity |
| `password_hash` | VARCHAR(255) | bcrypt |
| `created_at` | TIMESTAMP | |

### `settings`
Exactly **one row** (`id = 1`), seeded by the schema. Holds editable configuration that
overrides `.env`.

| Column | Purpose |
|---|---|
| `smtp_host / smtp_port / smtp_encryption / smtp_user / smtp_pass / smtp_from` | SMTP overrides |
| `imap_host / imap_port / imap_encryption / imap_user / imap_pass / imap_sent_folder` | IMAP overrides |
| `save_to_sent` | TINYINT — copy sends to the Sent folder |
| `default_sender_name` | From-name on outgoing mail |
| `reply_to` | Reply-To header (blank = use the sending address) |
| `brand_logo / brand_footer / brand_primary_color` | Brand defaults for new templates & test email |
| `daily_quota` | Max sends per day (0 = unlimited) |
| `updated_at` | auto |

### `templates`
Saved, reusable email layouts.

| Column | Purpose |
|---|---|
| `id` | PK |
| `name` | template name |
| `subject` | subject line (may contain `{{variables}}`) |
| `blocks` | **JSON** — `{ brand, blocks[] }` (see [§13](#13-templates--the-block-model)) |
| `created_at / updated_at` | auto |

### `emails`
One row per send attempt (the **Records**).

| Column | Purpose |
|---|---|
| `id` | PK |
| `recipient` | to-address (indexed for search) |
| `template_id` | FK → templates (nullable, `ON DELETE SET NULL`) |
| `template_name` | denormalized name (survives template deletion) |
| `subject` | rendered subject |
| `rendered_html` | **the exact HTML delivered** (MEDIUMTEXT) |
| `personalization` | JSON of the variable values used |
| `status` | ENUM `sent` / `failed` |
| `error_message` | failure detail when status = failed |
| `sent_at` | TIMESTAMP (indexed) |

---

## 8. Backend — PHP Layer

### Bootstrap chain
- **`config/env.php`** parses `.env` and loads values via `putenv()` / `$_ENV`.
- **`config/constants.php`** defines `APP_ROOT`, `CONFIG_PATH`, `INCLUDES_PATH`,
  `UPLOADS_PATH`; toggles error display based on `APP_ENV`; sets the timezone to UTC.
- **`api/_bootstrap.php`** is required by every endpoint. It pulls in env, constants,
  responses, headers, helpers, db, settings, and auth, and provides:
  - `jsonBody()` — decode the JSON request body to an array.
  - `requireMethod('POST')` — enforce HTTP method (else 405).

### Core includes
- **`db.php`** — `db()` returns a memoized `PDO` (errmode = exceptions, assoc fetch,
  real prepares).
- **`auth.php`** — `startSession()`, `loginUser()`, `logoutUser()`, `currentUser()`,
  `requireAuth()` (401 JSON if not logged in), `userCount()`. Sessions use an HTTP-only,
  `SameSite=Lax` cookie; `loginUser()` regenerates the session id.
- **`settings.php`** — `getSettings()` returns the **effective configuration**: the
  `settings` row layered over `.env` defaults (DB non-empty values win; `save_to_sent`
  and `daily_quota` always pass through as integers). Falls back to `.env`-only if the
  table isn't available yet. Result is memoized per request.
- **`helpers.php`** — `sanitize()` (strip tags + escape), `validateEmail()`.
- **`headers.php`** — JSON content type, permissive CORS bounded to `APP_URL`, OPTIONS
  short-circuit.
- **`mailer.php`** — `createMailer()` builds a configured `PHPMailer`: chooses
  `ENCRYPTION_SMTPS` (port 465) when encryption is `ssl`, else STARTTLS; sets From,
  From-name, optional Reply-To, UTF-8, HTML mode.
- **`imap.php`** — `saveToSent($mime)` opens an IMAP connection and `imap_append()`s the
  raw MIME message to the configured Sent folder; returns `{ok, error}`; no-ops cleanly
  if the extension or credentials are missing.
- **`send.php`** — `dispatchEmail($to, $subject, $html)`: sends via SMTP, then (if
  `save_to_sent`) copies the message to the Sent folder using
  `PHPMailer::getSentMIMEMessage()`. Returns `{ok, error, savedToSent}`.
- **`email_renderer.php`** — the rendering core (see [§12](#12-the-email-pipeline)).

---

## 9. API Reference

All endpoints return `{ "success": true, "data": … }` or
`{ "success": false, "message": … }`. All except the auth endpoints require a session.

### Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | `{email, password}` | Sets session; 401 on bad credentials |
| POST | `/api/auth/register` | `{email, password, invite_code}` | Invite-gated; 8+ char password; unique email; logs in on success |
| POST | `/api/auth/logout` | — | Destroys session |
| GET | `/api/auth/session` | — | `{authenticated, email}` |

### Dashboard
| Method | Path | Returns |
|---|---|---|
| GET | `/api/dashboard` | `{today, week, month, quota, quotaRemaining, recent[5]}` |

### Templates
| Method | Path | Body / Query | Notes |
|---|---|---|---|
| GET | `/api/templates/list` | — | id, name, subject, updated_at |
| GET | `/api/templates/get` | `?id=` | full row + decoded `blocks` + `variables[]` |
| POST | `/api/templates/save` | `{id?, name, subject, blocks}` | upsert; returns `{id}` |
| POST | `/api/templates/duplicate` | `{id}` | copies as "… (copy)" |
| POST | `/api/templates/delete` | `{id}` | |

### Compose
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/api/compose/preview` | `{blocks, vars}` | `{html, variables[]}` — used for live preview |
| POST | `/api/compose/send` | `{template_id, recipient, vars}` | enforces quota; renders; sends; writes a record |

### Records
| Method | Path | Body / Query | Notes |
|---|---|---|---|
| GET | `/api/records/list` | `?q=&limit=` | search by recipient (LIKE), newest first |
| GET | `/api/records/get` | `?id=` | full record incl. `rendered_html` |
| POST | `/api/records/resend` | `{id}` | re-sends the stored HTML to the same recipient; writes a new record |

### Settings & Upload
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/api/settings/get` | — | passwords never returned; `*_pass_set` booleans instead |
| POST | `/api/settings/save` | settings fields | passwords updated only when non-empty |
| POST | `/api/settings/test-email` | `{to?}` | sends a branded test (defaults to the mailbox/owner) |
| POST | `/api/upload` | multipart `file` | image only (PNG/JPG/GIF/WEBP/SVG, ≤2 MB); returns `{url, path}` |

---

## 10. Frontend — SPA Layer

### Entry & routing
- **`app.js`** — on `DOMContentLoaded`: resolves the session, defines the route table
  (login, register, dashboard, compose, templates, records, settings), wires
  `auth:expired` → `/login`, and starts the router.
- **`router.js`** — history-API router. `navigate(path)` pushes state and re-resolves;
  link clicks with `data-link` are intercepted. The **guard** redirects unauthenticated
  users away from protected routes and authenticated users away from `/login` and
  `/register`. It shows a loader in the content area while a page module loads.

### Utilities (`utils/`)
- **`api.js`** — `api.get/post/put/del/upload`. JSON by default; FormData for uploads;
  throws `ApiError`; emits `auth:expired` on 401.
- **`dom.js`** — `el()` (HTML→element), `$`/`$$`, `escapeHtml()`, `mount()`,
  `debounce()`.
- **`format.js`** — `formatDate()`, `formatDateTime()`, `countUp()` (animated counter
  honoring reduced-motion).

### Components (`components/`)
- **`shell.js`** — the authenticated layout: dark sidebar (desktop) + content, plus a
  mobile top bar and **floating bottom nav dock**. Renders nav, active state, and logout.
- **`loader.js`** — `loaderHTML()` / `showLoader()` (centered dark spinner).
- **`toast.js`** — transient success/error/info notifications.
- **`modal.js`** — overlay dialog with header/body/footer, ESC and backdrop close.
- **`preview.js`** — sandboxed email preview in an `<iframe srcdoc>` with a
  desktop/mobile width toggle (email CSS never leaks into the app).
- **`block-editor.js`** — the template editor: add/remove/reorder blocks, per-type
  fields, brand colors, logo upload, and one-click `{{variable}}` insertion into the
  last-focused field.

### Pages
- **`pages/public/`** — `login.js`, `register.js`, and `auth-shared.js` (shared video
  hero, password field + show/hide toggle).
- **`pages/user/`** — `dashboard.js`, `compose.js`, `templates.js`, `records.js`,
  `settings.js`. Each exports a default `render(target)`.

---

## 11. Authentication & Registration

- **Model:** session-based, cookie auth for a small set of accounts.
- **Login:** `POST /auth/login` verifies the bcrypt hash and starts a session.
- **Registration:** `POST /auth/register` is **gated by an invite code** that must equal
  `INVITE_CODE` in `.env` (compared with `hash_equals`). It also requires a valid email,
  an 8+ character password, and a unique email, then logs the user in. The login page
  links to a separate `/register` page; both render the Crestmark video hero and include
  a password show/hide toggle.
- **Seed (CLI fallback):** `php config/seed.php <email> <password>` creates/updates an
  account directly and bypasses the invite code.
- **Guards:** API endpoints call `requireAuth()` (401 → the SPA redirects to `/login`).

---

## 12. The Email Pipeline

`includes/email_renderer.php` is the **single source of truth**.

- **`renderEmail($template, $vars)`** turns a template (`{brand, blocks[]}`) plus a map
  of variable values into a complete, table-based, inline-styled, Outlook-MSO-aware,
  mobile-responsive HTML document. It is used by:
  - `compose/preview` (live preview, debounced),
  - `compose/send` (the authoritative render that gets delivered **and** stored),
  - `records/resend` (re-sends the stored HTML verbatim),
  - `settings/test-email`.
- **`applyVariables($text, $vars)`** substitutes `{{Var}}` tokens; unknown variables are
  left intact (so missing values are visible rather than silently blank).
- **`extractVariables($template)`** scans all text/label/url fields for `{{Var}}` tokens
  and returns the distinct names — this drives Compose's auto-generated fields.

**Send flow (`dispatchEmail`):**
1. Build a PHPMailer instance from the effective settings.
2. Add the recipient, subject, HTML body, and a plain-text alternative.
3. `send()` over SMTP (SSL/465 for Spacemail).
4. If `save_to_sent` is on, append the full MIME (`getSentMIMEMessage()`) to the Sent
   folder via IMAP.
5. `compose/send` then writes an `emails` record (status sent/failed, rendered HTML,
   personalization, error).

**Send flow at a glance:**

```mermaid
flowchart TD
    A["Compose page<br/>template + recipient + variable values"] -->|"POST /api/compose/send"| B[compose/send.php]
    B --> C{Daily quota<br/>reached?}
    C -- yes --> C1["429 — quota error"] --> T
    C -- no --> D[Load template from DB]
    D --> E["renderEmail(blocks, vars)<br/>→ responsive HTML<br/>applyVariables on subject"]
    E --> F["dispatchEmail()"]
    F --> G["PHPMailer · SMTP send<br/>(Spacemail SSL/465)"]
    G -- fails --> H["status = failed<br/>(+ error message)"]
    G -- ok --> I{save_to_sent<br/>enabled?}
    I -- yes --> J["saveToSent()<br/>IMAP append getSentMIMEMessage()<br/>→ Spacemail Sent folder"]
    I -- no --> K["status = sent"]
    J --> K
    H --> L[("emails table<br/>recipient · subject · rendered_html<br/>personalization · status")]
    K --> L
    L --> M["JSON response<br/>{ id, savedToSent }"]
    M --> T["Toast: Sent ✓ / error"]
    M --> N["Visible in Records<br/>+ Dashboard counts"]
```

> The same `renderEmail()` output is what gets **delivered**, **copied to Sent**, and
> **stored** in `rendered_html` — so preview, delivery, and the record never diverge.
> **Resend** ([`records/resend.php`](../api/records/resend.php)) skips rendering and
> re-sends the stored HTML verbatim through the same `dispatchEmail()` path.

---

## 13. Templates & the Block Model

A template's `blocks` column is JSON of the shape:

```json
{
  "preheader": "Inbox preview text shown after the subject.",
  "brand": { "primary": "#1A1A1A", "bg": "#F8F7F5" },
  "blocks": [
    { "type": "logo",    "src": "https://…/uploads/…", "width": 130, "align": "center" },
    { "type": "eyebrow", "text": "LYMORA" },
    { "type": "heading", "text": "Hi {{Name}},", "level": 1 },
    { "type": "body",    "text": "Welcome to {{Company}}.\n\nWe're glad you're here." },
    { "type": "list",    "text": "First item\nSecond item\nThird item" },
    { "type": "button",  "label": "Get started", "url": "https://…" },
    { "type": "callout", "title": "Tip", "text": "Something worth highlighting." },
    { "type": "divider" },
    { "type": "spacer",  "height": 24 },
    { "type": "footer",  "text": "© {{Company}}. All rights reserved." }
  ]
}
```

**Block types:** `logo`, `eyebrow`, `heading` (with `level` 1 or 2), `body`, `list`
(one item per line), `button` (bulletproof VML for Outlook), `callout` (optional
`title`), `divider`, `spacer`, `footer`. Plus a template-level `preheader` (inbox
preview text). The block editor lets you add, remove, reorder, and edit each block, set
brand colors, upload a logo, and insert variables. New templates inherit the brand
defaults from Settings. Templates can be duplicated for variations.

**Starter template:** `php config/seed_templates.php` seeds (idempotently) a generic,
Crestmark-styled **Starter Template** (a neutral welcome email) using these blocks and
the brand logo/color from Settings — ready for users to use or edit as-is.

---

## 14. Personalization Variables

- Written in any text/label/url field as `{{Name}}`, `{{Company}}`, etc.
- The editor offers one-click chips for common variables and inserts them at the cursor.
- On opening a template in **Compose**, the app calls `extractVariables` and renders one
  input per distinct variable; values typed there feed both the live preview and the send.
- The exact values used are stored in the record's `personalization` JSON.

---

## 15. Settings

Editable in the UI and stored in the `settings` row (overriding `.env`):

- **Brand defaults** — default sender name, reply-to, primary color, daily quota, logo
  (uploaded), footer text. Used to seed new templates and the test email.
- **SMTP** — host, port, encryption (SSL/TLS), from address, username, password.
- **IMAP** — host, port, encryption, username, password, Sent folder name, and the
  **Save sent emails to Sent folder** toggle.
- **Test email** — sends a branded message to yourself using the current settings and
  reports whether the Sent copy succeeded.

> **Reply-to** sets the `Reply-To` header: where replies land when a recipient hits
> "Reply". Leave it blank to use the sending address. It does not change the From address.

---

## 16. Design System (Crestmark)

Tokens live in `assets/css/main.css`.

- **Palette:** page white `#FFFFFF`, warm surface `#F8F7F5`, dark `#0D0D0D`, ink
  `#1A1A1A`, muted `#636363`, accent dark `#1A1A1A`. A runtime `--brand-primary` is
  available for brand theming.
- **Type:** **General Sans** (Fontshare), weights 400/500/600, with a fixed scale
  (hero 58, h2 32, stat 56, title 20, body 16, small 14).
- **Spacing:** 4px base scale. **Radii:** pill 30px, card 8px, input 4px.
- **Depth:** achieved with surface contrast and borders — **no shadows**.
- **CSS files:** `main.css` (tokens + reset), `layout.css` (shell, grids, hero, mobile
  dock), `components.css` (buttons, cards, forms, table, accordion, toast, modal,
  preview, block editor, password toggle, loaders), `animations.css` (fades, count-up,
  spin — wrapped in `prefers-reduced-motion`).
- **Buttons:** dark pill (primary), white pill, ghost, brand, danger, square submit, icon.

---

## 17. Responsive & Mobile Behaviour

- **Desktop (>760px):** fixed dark sidebar with labelled nav + a logout button that
  inverts to a solid white pill on hover.
- **Mobile (≤760px):** the sidebar is hidden; a slim sticky **top bar** shows the brand +
  logout, and a **floating pill dock** is fixed at the bottom with the five nav icons and
  an active-state highlight. Content padding clears both (with `env(safe-area-inset)`).
- **Grids** collapse from multi-column to single-column; the two-pane editor stacks.
- **Records table** keeps every row on one line and **scrolls horizontally** instead of
  wrapping/stacking.

---

## 18. Configuration & Environment

`.env` keys (see `.env.example`):

| Key | Purpose |
|---|---|
| `DB_HOST / DB_NAME / DB_USER / DB_PASS` | MySQL connection |
| `APP_NAME / APP_URL / APP_ENV` | App name, base URL, `development` shows errors |
| `SESSION_LIFETIME` | Session cookie lifetime (seconds) |
| `PASSWORD_HASH_COST` | bcrypt cost |
| `SMTP_HOST / SMTP_PORT / MAIL_ENCRYPTION / SMTP_USER / SMTP_PASS / SMTP_FROM / SMTP_FROM_NAME` | Sending (Spacemail: `mail.spacemail.com`, `465`, `ssl`) |
| `IMAP_HOST / IMAP_PORT / IMAP_ENCRYPTION / IMAP_USER / IMAP_PASS / IMAP_SENT_FOLDER` | Sent-folder copy (`993`, `ssl`, folder `Sent`) |
| `INVITE_CODE` | Required to register through the UI |

> Values in the `settings` table override `.env` at runtime. Passwords are write-only via
> the API (`/settings/get` never returns them).

---

## 19. Installation & Setup

```bash
# 1. PHP IMAP extension (for save-to-Sent)
sudo apt install php8.3-imap && sudo phpenmod imap

# 2. Dependencies
composer install

# 3. Configure
cp .env.example .env     # fill DB_*, SMTP_*, IMAP_*, INVITE_CODE

# 4. Database
mysql -u root -p -e "CREATE DATABASE mailsender CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p mailsender < config/schema.sql

# 5. (Optional) create an account from the CLI
php config/seed.php you@example.com 'your-password'
```

**Uploads permissions (production):** the web-server user must be able to write
`uploads/`. On Apache (`www-data`):

```bash
sudo chgrp -R www-data uploads
sudo chmod -R 775 uploads
sudo chmod g+s uploads        # new files inherit the group
```

---

## 20. Running the App

**Development (PHP built-in server):**
```bash
php -S localhost:8000 server.php
```
`server.php` mirrors `.htaccess`: static files served directly, `/api/<path>` →
`api/<path>.php`, everything else → `index.php`.

**Production (Apache):** point a vhost at the project root; `.htaccess` removes the `.php`
extension, provides the SPA fallback to `index.php`, and blocks access to `.env`,
`vendor/`, and dotfiles. The app has been run at `https://mailsender.test`.

Then open the site → **Create one** → register with the invite code, or sign in.

---

## 21. Deliverability (SPF / DKIM / DMARC)

These pass based on **DNS records for the sending domain**, not application code. On the
domain's DNS:

- **SPF** — `TXT @ "v=spf1 include:spacemail.com ~all"` (use Spacemail's include).
- **DKIM** — add the selector record from the Spacemail control panel.
- **DMARC** — `TXT _dmarc "v=DMARC1; p=quarantine; rua=mailto:postmaster@yourdomain"`.

The renderer already outputs table-based, inline-styled, mobile-responsive HTML that
renders in Gmail, Outlook, and Apple Mail.

---

## 22. Security Considerations

- **Auth:** bcrypt password hashing; HTTP-only, `SameSite=Lax` session cookie; session id
  regenerated on login; all data endpoints behind `requireAuth()`.
- **Registration:** gated by a server-side invite code compared with `hash_equals`.
- **SQL:** PDO prepared statements throughout (no string-built queries with user input).
- **Uploads:** type-checked by real MIME (fileinfo) with an SVG sniff, size-capped at
  2 MB, stored with random names, written to a non-executable uploads folder.
- **Output:** the app escapes dynamic text (`escapeHtml`); email previews are sandboxed in
  an iframe; the renderer escapes block text/attributes.
- **Secrets:** `.env` is gitignored and blocked by `.htaccess`; the API never returns
  stored passwords.
- **Notes / hardening ideas:** add CSRF tokens for state-changing POSTs, rate-limit login
  and send, and consider sanitizing uploaded SVGs (SVGs can carry script) or disallowing
  SVG if untrusted users ever gain access.

---

## 23. Known Limitations & Future Work

- **Single mailbox / owner-oriented.** Built for one sending mailbox; registration is
  invite-gated rather than open self-service.
- **Local images aren't email-reachable.** A logo uploaded to a non-public dev host won't
  load in delivered email; use a publicly reachable `APP_URL`/host for real sends.
- **No CSRF tokens / rate limiting yet** (see Security).
- **Quota is global** (per day across the app), not per-user.
- **No scheduled / bulk sending** — this is a one-at-a-time personalized sender by design.
- **Possible additions:** attachments, CC/BCC, contact lists / CSV import, A/B subject
  testing, open/click tracking, per-user settings, SVG sanitization.

---

## 24. File-by-File Index

**Entry / server**
- `index.php` — SPA HTML shell.
- `server.php` — dev-server router.
- `.htaccess` — production routing + protection.

**config/**
- `env.php`, `constants.php`, `responses.php`, `schema.sql`, `seed.php`,
  `seed_templates.php` (generic "Starter Template").

**includes/**
- `db.php`, `auth.php`, `settings.php`, `headers.php`, `helpers.php`, `mailer.php`,
  `imap.php`, `send.php`, `email_renderer.php`.

**api/**
- `_bootstrap.php`, `dashboard.php`, `upload.php`
- `auth/{login,logout,session,register}.php`
- `templates/{list,get,save,duplicate,delete}.php`
- `compose/{preview,send}.php`
- `records/{list,get,resend}.php`
- `settings/{get,save,test-email}.php`

**assets/css/**
- `main.css`, `layout.css`, `components.css`, `animations.css`.

**assets/js/**
- `app.js`, `router.js`
- `utils/{api,dom,format}.js`
- `components/{shell,toast,modal,preview,block-editor,loader}.js`
- `pages/public/{login,register,auth-shared}.js`
- `pages/user/{dashboard,compose,templates,records,settings}.js`

**Other**
- `uploads/` — user uploads (gitignored, group-writable by the web server).
- `README.md`, `ARCHITECTURE.md`, `docs/PROJECT.md` — documentation.

---

*Generated for the Mailsender project. For setup quick-start see [`README.md`](../README.md);
for the design rationale see [`ARCHITECTURE.md`](../ARCHITECTURE.md).*
