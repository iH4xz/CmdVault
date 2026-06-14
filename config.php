<?php
/**
 * CmdVault — Configuration
 */

define('CMDVAULT_VERSION', '1.0.0');
define('CMDVAULT_DATA_DIR', __DIR__ . '/data');
define('CMDVAULT_DATA_FILE', 'commands.json');

/**
 * Storage method controls per deployment.
 *
 * You can customize these values for demo/public/local setups.
 * - enabled: if false, user cannot switch to this storage method.
 * - hideWhenDisabled: if true and method is disabled, hide it from Settings UI.
 * - statusText: optional message shown when disabled (leave empty for no message).
 */
function cmdvault_storage_methods_config() {
    return [
        'browser' => [
            'enabled'          => true,
            'hideWhenDisabled' => false,
            'statusText'       => ''
        ],
        'json' => [
            'enabled'          => false,
            'hideWhenDisabled' => false,
            'statusText'       => 'You cannot Use it. It is disabled by the administrator.'
        ],
        'wordpress' => [
            'enabled'          => true,
            'hideWhenDisabled' => false,
            'statusText'       => ''
        ]
    ];
}

function cmdvault_normalized_storage_methods_config() {
    $defaults = [
        'browser' => ['enabled' => true, 'hideWhenDisabled' => false, 'statusText' => ''],
        'json' => ['enabled' => false, 'hideWhenDisabled' => false, 'statusText' => ''],
        'wordpress' => ['enabled' => true, 'hideWhenDisabled' => false, 'statusText' => '']
    ];

    $raw = cmdvault_storage_methods_config();
    if (!is_array($raw)) {
        return $defaults;
    }

    foreach ($defaults as $key => $fallback) {
        $candidate = isset($raw[$key]) && is_array($raw[$key]) ? $raw[$key] : [];
        $defaults[$key] = [
            'enabled'          => isset($candidate['enabled']) ? (bool)$candidate['enabled'] : $fallback['enabled'],
            'hideWhenDisabled' => isset($candidate['hideWhenDisabled']) ? (bool)$candidate['hideWhenDisabled'] : $fallback['hideWhenDisabled'],
            'statusText'       => isset($candidate['statusText']) ? (string)$candidate['statusText'] : $fallback['statusText']
        ];
    }

    return $defaults;
}

// Default data structure
function cmdvault_default_data() {
    return [
        'version'    => CMDVAULT_VERSION,
        'commands'   => [],
        'categories' => [],
        'folders'    => [],
        'settings'   => [
            'storageType' => 'browser',
            'language'    => 'en',
            'dataDir'     => CMDVAULT_DATA_DIR
        ],
        'features'   => [
            'folders'    => true,
            'categories' => true,
            'tags'       => true,
            'keybinds'   => false
        ]
    ];
}

// CORS headers for local dev
function cmdvault_cors_headers() {
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}
