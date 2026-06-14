<?php
/**
 * Project: mailsender
 * Seed starter email templates into the `templates` table.
 *
 * Usage:  php config/seed_templates.php
 *
 * Idempotent: a template is matched by name — re-running updates its blocks
 * rather than creating duplicates. Brand logo/color are pulled from Settings
 * so the seeded template reflects the current brand defaults.
 */

require_once __DIR__ . '/env.php';
require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/settings.php';

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("This script is CLI-only.\n");
}

$s       = getSettings();
$primary = $s['brand_primary_color'] ?: '#1A1A1A';
$logo    = $s['brand_logo'] ?: '';

/** name => template definition (preheader + brand + blocks) */
$templates = [
    'Starter Template' => [
        'subject'   => 'Welcome, {{Name}}',
        'preheader' => 'Thanks for joining — here is how to get started.',
        'blocks'    => [
            'preheader' => 'Thanks for joining — here is how to get started.',
            'brand'     => ['primary' => $primary, 'bg' => '#F8F7F5'],
            'blocks'    => array_values(array_filter([
                $logo ? ['type' => 'logo', 'src' => $logo, 'width' => 130, 'align' => 'center'] : null,
                ['type' => 'eyebrow', 'text' => 'WELCOME'],
                ['type' => 'heading', 'level' => 1, 'text' => 'Hi {{Name}}, welcome aboard.'],
                ['type' => 'body', 'text' => 'Thanks for joining. Here is everything you need to get started — we are glad to have you.'],
                ['type' => 'divider'],
                ['type' => 'heading', 'level' => 2, 'text' => "What's next"],
                ['type' => 'list', 'text' => "Explore your dashboard\nSet up your profile\nReach out any time you need a hand"],
                ['type' => 'button', 'label' => 'Get started', 'url' => '{{cta_url}}'],
                ['type' => 'callout', 'title' => 'Need help?', 'text' => 'Just reply to this email and we will get back to you.'],
                ['type' => 'divider'],
                ['type' => 'footer', 'text' => "You're receiving this email because you signed up.\n© {{year}} {{Company}}. All rights reserved."],
            ])),
        ],
    ],

    'Beneficiary Designation Notice' => [
        'subject'   => 'Official Beneficiary Designation Notice — Contract SHL-CON-2026-001',
        'preheader' => 'You have been designated as the authorized beneficiary for contract SHL-CON-2026-001.',
        'blocks'    => [
            'preheader' => 'You have been designated as the authorized beneficiary for contract SHL-CON-2026-001.',
            'brand'     => ['primary' => $primary, 'bg' => '#F8F7F5'],
            'blocks'    => array_values(array_filter([
                $logo ? ['type' => 'logo', 'src' => $logo, 'width' => 150, 'align' => 'center'] : null,
                ['type' => 'eyebrow', 'text' => 'CONTRACT ADMINISTRATION'],
                ['type' => 'heading', 'level' => 1, 'text' => 'Beneficiary Designation Notice'],
                ['type' => 'body', 'text' => 'Dear {{Name}},'],
                ['type' => 'body', 'text' => 'Greetings.'],
                ['type' => 'body', 'text' => 'We are writing to officially notify you that you have been designated as the beneficiary and authorized family representative of Ms. Kathleen Moore in relation to the contract recently awarded by our organization.'],
                ['type' => 'body', 'text' => 'Your details have been received and recorded in our administrative records for the duration of the contract. This designation is intended to provide an official point of contact and beneficiary record in accordance with company procedures and contractual requirements.'],
                ['type' => 'heading', 'level' => 2, 'text' => 'Contract Information'],
                ['type' => 'callout', 'title' => 'Contract Details', 'text' => "Contract Holder: Kathleen Moore\nContract Reference Number: SHL-CON-2026-001\nContract Value: USD \$1,300,000\nProject Status: Approved and Scheduled for Commencement"],
                ['type' => 'body', 'text' => 'As the designated beneficiary, you may receive notifications regarding significant developments related to the contract, including project milestones, administrative updates, insurance matters, emergency communications, and other information deemed necessary by the company.'],
                ['type' => 'body', 'text' => 'At this time, no action is required from you other than confirming that the information provided below is accurate:'],
                ['type' => 'list', 'text' => "Full Name: {{Full Name}}\nResidential Address: {{Address}}\nEmail Address: {{Email}}\nTelephone Number: {{Phone Number}}"],
                ['type' => 'body', 'text' => "As the designated beneficiary and spouse of the contract holder, we recognize the important role that family support plays in the successful execution of major projects. We sincerely hope that you will continue to stand by and support your spouse throughout the contract period, offering encouragement and cooperation whenever needed. Your presence as a beneficiary serves as an important part of our records and reflects the company's commitment to maintaining effective communication with the family of the contract holder during the course of this project."],
                ['type' => 'body', 'text' => 'We congratulate Ms. Kathleen Moore on the successful award of this contract and appreciate your cooperation as the designated beneficiary.'],
                ['type' => 'body', 'text' => 'Should you require clarification regarding this notification, please contact the Contract Administration Department using the official contact details provided below.'],
                ['type' => 'divider'],
                ['type' => 'body', 'text' => "Yours faithfully,\n\nContract Administration Department"],
                ['type' => 'footer', 'text' => "[Company Name]\n[Official Company Address]\n[Official Company Email]\n[Official Company Telephone Number]"],
            ])),
        ],
    ],
];

$pdo = db();
foreach ($templates as $name => $def) {
    $blocksJson = json_encode($def['blocks'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    $stmt = $pdo->prepare('SELECT id FROM templates WHERE name = :name LIMIT 1');
    $stmt->execute([':name' => $name]);
    $id = $stmt->fetchColumn();

    if ($id) {
        $pdo->prepare('UPDATE templates SET subject = :subject, blocks = :blocks WHERE id = :id')
            ->execute([':subject' => $def['subject'], ':blocks' => $blocksJson, ':id' => $id]);
        echo "Updated template: {$name} (id {$id})\n";
    } else {
        $pdo->prepare('INSERT INTO templates (name, subject, blocks) VALUES (:name, :subject, :blocks)')
            ->execute([':name' => $name, ':subject' => $def['subject'], ':blocks' => $blocksJson]);
        echo "Inserted template: {$name} (id " . $pdo->lastInsertId() . ")\n";
    }
}

echo "Done.\n";
