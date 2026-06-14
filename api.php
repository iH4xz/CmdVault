<?php
/**
 * CmdVault — Backend API
 * Handles JSON file storage operations
 * 
 * Endpoints:
 *   GET  ?action=load              Load all data
 *   POST ?action=save              Save full state
 *   POST ?action=setdir            Change data directory
 *   GET  ?action=export            Export data as download
 *   POST ?action=import            Import data from upload
 *   GET  ?action=storage-options   Load storage availability options
 */

require_once __DIR__ . '/config.php';
cmdvault_cors_headers();

$action = isset($_GET['action']) ? $_GET['action'] : '';

// Read the config file for custom data dir
function get_config() {
    $configFile = __DIR__ . '/data/config.json';
    if (file_exists($configFile)) {
        $raw = file_get_contents($configFile);
        $cfg = json_decode($raw, true);
        if ($cfg) return $cfg;
    }
    return ['dataDir' => CMDVAULT_DATA_DIR];
}

function save_config($cfg) {
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    file_put_contents($dir . '/config.json', json_encode($cfg, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

function get_data_path() {
    $cfg = get_config();
    $dir = isset($cfg['dataDir']) ? $cfg['dataDir'] : CMDVAULT_DATA_DIR;
    return rtrim($dir, '/\\') . '/' . CMDVAULT_DATA_FILE;
}

function ensure_data_file() {
    $path = get_data_path();
    $dir = dirname($path);
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    if (!file_exists($path)) {
        file_put_contents($path, json_encode(cmdvault_default_data(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }
    return $path;
}

function json_response($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit;
}

function json_error($message, $code = 400) {
    json_response(['success' => false, 'error' => $message], $code);
}

// Route
switch ($action) {
    case 'load':
        handle_load();
        break;
    case 'save':
        handle_save();
        break;
    case 'setdir':
        handle_setdir();
        break;
    case 'export':
        handle_export();
        break;
    case 'import':
        handle_import();
        break;
    case 'storage-options':
        handle_storage_options();
        break;
    default:
        json_error('Unknown action. Use: load, save, setdir, export, import, storage-options', 400);
}

function handle_storage_options() {
    $methods = cmdvault_normalized_storage_methods_config();
    json_response([
        'success' => true,
        'data' => [
            'methods' => $methods
        ]
    ]);
}

function handle_load() {
    $path = ensure_data_file();
    $raw = file_get_contents($path);
    $data = json_decode($raw, true);
    if ($data === null) {
        $data = cmdvault_default_data();
    }
    json_response(['success' => true, 'data' => $data]);
}

function handle_save() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_error('POST required', 405);
    }
    
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if ($data === null) {
        json_error('Invalid JSON body');
    }
    
    $path = ensure_data_file();
    $result = file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    
    if ($result === false) {
        json_error('Failed to write file', 500);
    }
    
    json_response(['success' => true, 'message' => 'Data saved', 'path' => $path]);
}

function handle_setdir() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_error('POST required', 405);
    }
    
    $input = file_get_contents('php://input');
    $body = json_decode($input, true);
    
    if (!$body || empty($body['dataDir'])) {
        json_error('dataDir is required');
    }
    
    $dir = $body['dataDir'];
    
    // Try to create the directory
    if (!is_dir($dir)) {
        if (!@mkdir($dir, 0755, true)) {
            json_error('Cannot create directory: ' . $dir);
        }
    }
    
    // Check writable
    if (!is_writable($dir)) {
        json_error('Directory is not writable: ' . $dir);
    }
    
    $cfg = get_config();
    $cfg['dataDir'] = $dir;
    save_config($cfg);
    
    // Ensure the data file exists in the new location
    ensure_data_file();
    
    json_response(['success' => true, 'message' => 'Storage directory updated', 'dataDir' => $dir]);
}

function handle_export() {
    $path = ensure_data_file();
    $raw = file_get_contents($path);
    
    header('Content-Type: application/json');
    header('Content-Disposition: attachment; filename="cmdvault_export_' . date('Y-m-d_His') . '.json"');
    echo $raw;
    exit;
}

function handle_import() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        json_error('POST required', 405);
    }
    
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);
    
    if ($data === null) {
        json_error('Invalid JSON data');
    }
    
    // Basic validation
    if (!isset($data['commands']) || !is_array($data['commands'])) {
        json_error('Invalid data structure: missing commands array');
    }
    
    $path = ensure_data_file();
    $result = file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    
    if ($result === false) {
        json_error('Failed to import data', 500);
    }
    
    json_response(['success' => true, 'message' => 'Data imported successfully', 'count' => count($data['commands'])]);
}
