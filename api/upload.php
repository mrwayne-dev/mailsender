<?php
require_once __DIR__ . '/_bootstrap.php';
requireAuth();
requireMethod('POST');

// Surface the real cause of any PHP warning/error as a JSON 500 (in dev),
// instead of a blank 500 page, so upload problems are diagnosable.
set_error_handler(function ($errno, $errstr) {
    if (!(error_reporting() & $errno)) return false; // respect @-suppression
    throw new ErrorException($errstr, 0, $errno);
});

try {
    // Map PHP upload error codes to clear messages.
    $UPLOAD_ERRORS = [
        UPLOAD_ERR_INI_SIZE   => 'File is larger than the server allows (upload_max_filesize).',
        UPLOAD_ERR_FORM_SIZE  => 'File is too large.',
        UPLOAD_ERR_PARTIAL    => 'Upload was interrupted. Try again.',
        UPLOAD_ERR_NO_FILE    => 'No file was uploaded.',
        UPLOAD_ERR_NO_TMP_DIR => 'Server is missing its temp folder (upload_tmp_dir).',
        UPLOAD_ERR_CANT_WRITE => 'Server could not write the file to the temp folder.',
        UPLOAD_ERR_EXTENSION  => 'Upload blocked by a server PHP extension.',
    ];

    $file = $_FILES['file'] ?? null;
    if (!$file) {
        jsonError('No file uploaded (the request may exceed post_max_size).', 422);
    }
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        jsonError($UPLOAD_ERRORS[$file['error']] ?? 'Upload failed.', 422);
    }
    if ($file['size'] > 2 * 1024 * 1024) {
        jsonError('File too large (max 2 MB).', 422);
    }

    // Detect the real MIME type (fileinfo), with fallbacks.
    $allowed = [
        'image/png'     => 'png',
        'image/jpeg'    => 'jpg',
        'image/gif'     => 'gif',
        'image/webp'    => 'webp',
        'image/svg+xml' => 'svg',
    ];
    $mime = '';
    if (class_exists('finfo')) {
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']) ?: '';
    } elseif (function_exists('mime_content_type')) {
        $mime = mime_content_type($file['tmp_name']) ?: '';
    }
    // SVG is XML — fileinfo may report text/plain or text/xml.
    if ($mime === '' || in_array($mime, ['text/plain', 'text/xml', 'application/xml'], true)) {
        $head = (string) file_get_contents($file['tmp_name'], false, null, 0, 256);
        if (stripos($head, '<svg') !== false) {
            $mime = 'image/svg+xml';
        }
    }
    if (!isset($allowed[$mime])) {
        jsonError('Unsupported file type (' . ($mime ?: 'unknown') . '). Use PNG, JPG, GIF, WEBP, or SVG.', 422);
    }

    // Ensure the uploads directory exists and is writable.
    if (!is_dir(UPLOADS_PATH)) {
        @mkdir(UPLOADS_PATH, 0775, true);
    }
    if (!is_dir(UPLOADS_PATH) || !is_writable(UPLOADS_PATH)) {
        jsonError('The uploads folder (' . UPLOADS_PATH . ') is not writable by the web server. '
            . 'Run: chmod -R 775 uploads and ensure the web-server user owns it.', 500);
    }

    $name = bin2hex(random_bytes(8)) . '.' . $allowed[$mime];
    $dest = UPLOADS_PATH . '/' . $name;
    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        jsonError('Could not move the uploaded file into ' . UPLOADS_PATH . '.', 500);
    }
    @chmod($dest, 0644);

    // Build an absolute URL from the actual request (scheme + host + port).
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($host !== '') {
        $https = (!empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off')
            || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443'
            || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
        $base = ($https ? 'https' : 'http') . '://' . $host;
    } else {
        $base = rtrim((string) getenv('APP_URL'), '/');
    }

    jsonSuccess(['url' => $base . '/uploads/' . $name, 'path' => '/uploads/' . $name]);

} catch (Throwable $e) {
    error_log('[upload] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    $dev = getenv('APP_ENV') === 'development';
    jsonError($dev ? ('Upload error: ' . $e->getMessage()) : 'Upload failed on the server.', 500);
}
