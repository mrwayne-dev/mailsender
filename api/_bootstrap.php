<?php
/**
 * Project: mailsender
 * Shared bootstrap for every API endpoint.
 *
 *   require __DIR__ . '/../_bootstrap.php';   // sets JSON headers, loads core
 *
 * After this runs you have: jsonSuccess/jsonError, db(), getSettings(),
 * sanitize/validateEmail, and the auth helpers. Call requireAuth() in any
 * endpoint that needs a logged-in user.
 */

require_once dirname(__DIR__) . '/config/env.php';
require_once dirname(__DIR__) . '/config/constants.php';
require_once dirname(__DIR__) . '/config/responses.php';
require_once dirname(__DIR__) . '/includes/headers.php';
require_once dirname(__DIR__) . '/includes/helpers.php';
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/settings.php';
require_once dirname(__DIR__) . '/includes/auth.php';

/** Decode a JSON request body into an array (empty array if none/invalid). */
function jsonBody(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/** Enforce the HTTP method, else 405. */
function requireMethod(string $method): void {
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        jsonError('Method not allowed.', 405);
    }
}
