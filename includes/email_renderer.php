<?php
/**
 * Project: mailsender
 * email_renderer.php — the single source of truth for turning a template's
 * block JSON + personalization variables into a responsive HTML email.
 *
 * Used by compose/preview, compose/send, records/resend, and settings/test
 * so the stored record always matches what was delivered.
 *
 * Styled per the Crestmark design system. Output is table-based, inline-styled,
 * Outlook-MSO-aware (ghost tables + bulletproof VML button), light/dark capable,
 * and mobile-responsive via a single media query.
 *
 * Template shape (JSON in templates.blocks):
 * {
 *   "preheader": "Inbox preview text…",
 *   "brand":  { "primary": "#1A1A1A", "bg": "#F8F7F5", "text": "#1A1A1A" },
 *   "blocks": [
 *     { "type": "logo",       "src": "https://… or /uploads/…", "width": 140, "align": "center" },
 *     { "type": "eyebrow",    "text": "LYMORA" },
 *     { "type": "heading",    "text": "Hi {{Name}},", "level": 1 },
 *     { "type": "body",       "text": "Paragraph…\n\nSecond paragraph." },
 *     { "type": "list",       "text": "First item\nSecond item" },
 *     { "type": "button",     "label": "Get started", "url": "https://…" },
 *     { "type": "callout",    "title": "Tip", "text": "Highlighted note." },
 *     { "type": "divider" },
 *     { "type": "spacer",     "height": 24 },
 *     { "type": "footer",     "text": "© {{Company}}. All rights reserved." }
 *   ]
 * }
 */

/** Substitute {{Var}} tokens from $vars. Missing vars are left untouched. */
function applyVariables(string $text, array $vars): string {
    return preg_replace_callback('/\{\{\s*([\w .-]+?)\s*\}\}/', function ($m) use ($vars) {
        $key = trim($m[1]);
        return array_key_exists($key, $vars) && $vars[$key] !== ''
            ? $vars[$key]
            : $m[0];
    }, $text);
}

/** Collect every distinct {{Var}} name used across a template. */
function extractVariables(array $template): array {
    $found = [];
    $scan = function ($text) use (&$found) {
        if (preg_match_all('/\{\{\s*([\w .-]+?)\s*\}\}/', (string) $text, $m)) {
            foreach ($m[1] as $name) { $found[trim($name)] = true; }
        }
    };
    $scan($template['preheader'] ?? '');
    foreach (($template['blocks'] ?? []) as $b) {
        $scan($b['text'] ?? '');
        $scan($b['label'] ?? '');
        $scan($b['url'] ?? '');
        $scan($b['title'] ?? '');
        $scan($b['src'] ?? '');
    }
    return array_keys($found);
}

/** Make a relative/path URL absolute using APP_URL (so it resolves in email clients). */
function absoluteUrl(string $url): string {
    $url = trim($url);
    if ($url === '') return '';
    if (preg_match('#^(https?:)?//#i', $url) || stripos($url, 'data:') === 0 || stripos($url, 'cid:') === 0) {
        return $url;
    }
    $base = rtrim((string) getenv('APP_URL'), '/');
    return $base . (str_starts_with($url, '/') ? '' : '/') . $url;
}

function e_attr(string $s): string {
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}
/** Escape text but keep author line breaks as <br>. */
function e_text(string $s): string {
    return nl2br(htmlspecialchars($s, ENT_QUOTES, 'UTF-8'));
}

/**
 * Render the full email document.
 * @param array $template  decoded template (preheader + brand + blocks)
 * @param array $vars      personalization values keyed by variable name
 */
function renderEmail(array $template, array $vars = []): string {
    $brand   = $template['brand'] ?? [];
    $primary = $brand['primary'] ?? '#1A1A1A';
    $pageBg  = $brand['bg'] ?? '#F8F7F5';
    $heading = $brand['text'] ?? '#1A1A1A';
    $bodyCol = '#4a4a4a';
    $muted   = '#636363';
    $cardBg  = '#FFFFFF';
    $border  = '#ECEAE6';
    $font    = "'General Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

    $preheader = trim((string) applyVariables($template['preheader'] ?? '', $vars));

    $rows = '';
    foreach (($template['blocks'] ?? []) as $b) {
        $type = $b['type'] ?? '';
        switch ($type) {
            case 'logo':
                $src = absoluteUrl(applyVariables($b['src'] ?? '', $vars));
                if ($src === '') break;
                $w     = (int) ($b['width'] ?? 140);
                $align = $b['align'] ?? 'center';
                if (!in_array($align, ['left', 'center', 'right'], true)) $align = 'center';
                $rows .= '<tr><td style="padding:0 0 24px;text-align:' . $align . '">'
                       . '<img src="' . e_attr($src) . '" width="' . $w . '" alt="" '
                       . 'style="display:inline-block;border:0;outline:none;max-width:' . $w . 'px;height:auto"></td></tr>';
                break;

            case 'eyebrow':
                $rows .= '<tr><td style="padding:0 0 14px;font-family:' . $font . ';'
                       . 'font-size:12px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;color:' . $muted . '">'
                       . e_text(applyVariables($b['text'] ?? '', $vars)) . '</td></tr>';
                break;

            case 'heading':
                $lvl = ((int) ($b['level'] ?? 1)) === 2 ? 2 : 1;
                $size = $lvl === 1 ? '28px' : '21px';
                $rows .= '<tr><td style="padding:0 0 14px;font-family:' . $font . ';'
                       . 'font-size:' . $size . ';line-height:1.25;font-weight:600;letter-spacing:-0.4px;color:' . e_attr($heading) . '">'
                       . e_text(applyVariables($b['text'] ?? '', $vars)) . '</td></tr>';
                break;

            case 'body':
                $rows .= '<tr><td style="padding:0 0 16px;font-family:' . $font . ';'
                       . 'font-size:16px;line-height:1.6;color:' . $bodyCol . '">'
                       . e_text(applyVariables($b['text'] ?? '', $vars)) . '</td></tr>';
                break;

            case 'list':
                $raw = applyVariables($b['text'] ?? '', $vars);
                $items = array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $raw)), fn($l) => $l !== '');
                if (!$items) break;
                $li = '';
                foreach ($items as $item) {
                    $li .= '<li style="margin:0 0 8px 0">' . e_text($item) . '</li>';
                }
                $rows .= '<tr><td style="padding:0 0 16px;font-family:' . $font . ';'
                       . 'font-size:16px;line-height:1.5;color:' . $bodyCol . '">'
                       . '<ul style="margin:0;padding-left:22px">' . $li . '</ul></td></tr>';
                break;

            case 'button':
                $label = applyVariables($b['label'] ?? 'Learn more', $vars);
                $url   = absoluteUrl(applyVariables($b['url'] ?? '#', $vars));
                $rows .= '<tr><td style="padding:12px 0 20px">'
                       . '<!--[if mso]>'
                       . '<v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" '
                       . 'href="' . e_attr($url) . '" style="height:48px;v-text-anchor:middle;width:230px;" arcsize="50%" '
                       . 'fillcolor="' . e_attr($primary) . '" stroke="f">'
                       . '<center style="color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">' . e_attr($label) . '</center>'
                       . '</v:roundrect><![endif]-->'
                       . '<!--[if !mso]><!-->'
                       . '<a href="' . e_attr($url) . '" target="_blank" '
                       . 'style="background:' . e_attr($primary) . ';border-radius:30px;color:#ffffff;display:inline-block;'
                       . 'font-family:' . $font . ';font-size:16px;font-weight:600;line-height:48px;text-align:center;'
                       . 'text-decoration:none;padding:0 30px;mso-hide:all">' . e_attr($label) . '</a>'
                       . '<!--<![endif]--></td></tr>';
                break;

            case 'callout':
                $title = trim((string) applyVariables($b['title'] ?? '', $vars));
                $titleHtml = $title !== ''
                    ? '<span style="color:' . e_attr($heading) . ';font-weight:600">' . e_attr($title) . ':</span> '
                    : '';
                $rows .= '<tr><td style="padding:4px 0 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
                       . '<tr><td style="background:' . $pageBg . ';border-radius:8px;padding:18px 22px;'
                       . 'font-family:' . $font . ';font-size:15px;line-height:1.55;color:' . $bodyCol . '">'
                       . $titleHtml . e_text(applyVariables($b['text'] ?? '', $vars))
                       . '</td></tr></table></td></tr>';
                break;

            case 'divider':
                $rows .= '<tr><td style="padding:8px 0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
                       . '<tr><td style="border-top:1px solid ' . $border . ';font-size:1px;line-height:1px">&nbsp;</td></tr></table></td></tr>';
                break;

            case 'spacer':
                $h = (int) ($b['height'] ?? 16);
                $rows .= '<tr><td style="height:' . $h . 'px;line-height:' . $h . 'px;font-size:0">&nbsp;</td></tr>';
                break;

            case 'footer':
                $rows .= '<tr><td style="padding:24px 0 0;border-top:1px solid ' . $border . ';'
                       . 'font-family:' . $font . ';font-size:13px;line-height:1.7;color:' . $muted . '">'
                       . e_text(applyVariables($b['text'] ?? '', $vars)) . '</td></tr>';
                break;
        }
    }

    $preheaderHtml = $preheader !== ''
        ? '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:' . $pageBg . ';opacity:0">'
          . e_attr($preheader)
          . str_repeat('&#847;&zwnj;&nbsp;', 8) . '</div>'
        : '';

    return '<!DOCTYPE html>'
        . '<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en" dir="ltr">'
        . '<head><meta charset="utf-8"><title></title>'
        . '<meta name="viewport" content="width=device-width,initial-scale=1.0">'
        . '<meta http-equiv="X-UA-Compatible" content="IE=edge">'
        . '<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">'
        . '<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch><o:AllowPNG/></o:OfficeDocumentSettings></xml><![endif]-->'
        . '<!--[if !mso]><!--><link href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap" rel="stylesheet"><!--<![endif]-->'
        . '<style>'
        . 'html,body{margin:0!important;padding:0!important;width:100%!important}'
        . '*{-ms-text-size-adjust:100%;-webkit-text-size-adjust:100%}'
        . 'table,td{mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;border-collapse:collapse!important}'
        . 'img{-ms-interpolation-mode:bicubic;border:0;height:auto;line-height:100%;outline:none;text-decoration:none}'
        . 'a{text-decoration:none}'
        . '@media only screen and (max-width:620px){.es-container{width:100%!important}.es-pad{padding:24px!important}.es-btn a{display:block!important}}'
        . '</style></head>'
        . '<body class="es-page" style="margin:0;padding:0;width:100%;background:' . e_attr($pageBg) . '">'
        . $preheaderHtml
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="es-page" style="background:' . e_attr($pageBg) . '">'
        . '<tr><td align="center" style="padding:32px 12px">'
        . '<!--[if mso]><table role="presentation" width="600" align="center" border="0" cellpadding="0" cellspacing="0"><tr><td><![endif]-->'
        . '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="es-container" style="width:600px;max-width:600px;margin:0 auto">'
        . '<tr><td class="es-card es-pad" style="background:' . $cardBg . ';border-radius:8px;padding:40px">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">'
        . $rows
        . '</table></td></tr></table>'
        . '<!--[if mso]></td></tr></table><![endif]-->'
        . '</td></tr></table></body></html>';
}
