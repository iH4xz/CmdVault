<?php
/**
 * Plugin Name: CmdVault API
 * Plugin URI: https://github.com/iH4xz/CmdVault-WP
 * Description: REST API connector for CmdVault — store and sync your command lines via WordPress.
 * Version: 1.4.4
 * Author: CmdVault
 * License: GPL v3
 * Text Domain: cmdvault-api
 * Contributors: iH4xz
 * To Use The Tool: Https://cmdvault.shjrh.clooud/tool
 * Official Site: Https://cmdvault.shjrh.clooud/
 */

if (!defined('ABSPATH')) {
    exit;
}

if (!defined('CMDVAULT_API_PLUGIN_FILE')) {
    define('CMDVAULT_API_PLUGIN_FILE', __FILE__);
}

require_once plugin_dir_path(__FILE__) . 'cmdvault-admin.php';

class CmdVault_API {

    const TOKEN_META_KEY = 'cmdvault_auth_token';
    const DATA_META_KEY  = 'cmdvault_commands_data';
    const TOKEN_PREFIX   = 'cvt_';

    public function __construct() {
        add_action('rest_api_init', [$this, 'register_routes']);
        // CORS: handle preflight OPTIONS requests
        add_action('rest_api_init', [$this, 'add_cors_headers'], 5);
        add_filter('rest_pre_serve_request', [$this, 'handle_preflight'], 10, 4);
    }

    /**
     * Add CORS headers to REST responses
     */
    public function add_cors_headers() {
        // remove default CORS if set
        remove_filter('rest_pre_serve_request', 'rest_send_cors_headers');

        add_filter('rest_pre_serve_request', function ($value) {
            $origin = get_http_origin();
            if ($origin) {
                header('Access-Control-Allow-Origin: ' . esc_url_raw($origin));
            } else {
                header('Access-Control-Allow-Origin: *');
            }
            header('Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE');
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce');
            return $value;
        });
    }

    /**
     * Handle OPTIONS preflight requests
     */
    public function handle_preflight($served, $result, $request, $server) {
        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            $origin = get_http_origin();
            if ($origin) {
                header('Access-Control-Allow-Origin: ' . esc_url_raw($origin));
            } else {
                header('Access-Control-Allow-Origin: *');
            }
            header('Access-Control-Allow-Methods: GET, POST, OPTIONS, PUT, DELETE');
            header('Access-Control-Allow-Credentials: true');
            header('Access-Control-Allow-Headers: Authorization, Content-Type, X-WP-Nonce');
            header('Access-Control-Max-Age: 86400');
            header('Content-Length: 0');
            header('Content-Type: text/plain');
            exit;
        }
        return $served;
    }

    /**
     * Register REST routes under /wp-json/cmdvault/v1/
     */
    public function register_routes() {
        $namespace = 'cmdvault/v1';

        // POST /auth — authenticate and get token
        register_rest_route($namespace, '/auth', [
            'methods'             => 'POST',
            'callback'            => [$this, 'handle_auth'],
            'permission_callback' => '__return_true', // Public endpoint - issues token.
        ]);

        // GET /commands — retrieve commands
        register_rest_route($namespace, '/commands', [
            'methods'             => 'GET',
            'callback'            => [$this, 'get_commands'],
            'permission_callback' => [$this, 'validate_token'],
        ]);

        // POST /commands — save commands
        register_rest_route($namespace, '/commands', [
            'methods'             => 'POST',
            'callback'            => [$this, 'save_commands'],
            'permission_callback' => [$this, 'validate_token'],
        ]);

        // GET /status — check connection status
        register_rest_route($namespace, '/status', [
            'methods'             => 'GET',
            'callback'            => [$this, 'check_status'],
            'permission_callback' => [$this, 'validate_token'],
        ]);
    }

    /**
     * Authenticate user and return a token
     */
    public function handle_auth(WP_REST_Request $request) {
        $username = $request->get_param('username');
        $password = $request->get_param('password');

        if (empty($username) || empty($password)) {
            return new WP_REST_Response([
                'success' => false,
                'message' => 'Username and password are required.'
            ], 400);
        }

        $auth = cmdvault_authenticate_user_credentials($username, $password);
        $user = $auth['user'];

        if (is_wp_error($user)) {
            return new WP_REST_Response([
                'success' => false,
                'message' => 'Invalid credentials.'
            ], 401);
        }

        $token = self::TOKEN_PREFIX . wp_generate_password(48, false, false);
        $expiry = time() + (30 * DAY_IN_SECONDS);

        update_user_meta($user->ID, self::TOKEN_META_KEY, [
            'token'      => wp_hash($token),
            'expires_at' => $expiry,
            'created_at' => time(),
            'ip'         => $_SERVER['REMOTE_ADDR'] ?? '',
        ]);

        return new WP_REST_Response([
            'success'      => true,
            'token'        => $token,
            'display_name' => $user->display_name,
            'auth_mode'    => $auth['mode'],
            'expires_at'   => $expiry,
            'message'      => 'Authenticated successfully. Application Passwords are recommended.'
        ], 200);
    }

    /**
     * Validate token from Authorization header
     */
    public function validate_token(WP_REST_Request $request) {
        $auth_header = $request->get_header('Authorization');

        if (empty($auth_header)) {
            return new WP_Error('rest_forbidden', 'Authorization header is required.', ['status' => 401]);
        }

        $token = '';
        if (preg_match('/^Bearer\s+(.+)$/i', $auth_header, $matches)) {
            $token = $matches[1];
        }

        if (empty($token)) {
            return new WP_Error('rest_forbidden', 'Invalid authorization format.', ['status' => 401]);
        }

        $user_id = $this->find_user_by_token($token);

        if (!$user_id) {
            return new WP_Error('rest_forbidden', 'Invalid or expired token.', ['status' => 401]);
        }

        wp_set_current_user($user_id);
        return true;
    }

    /**
     * Find user by matching the token hash
     */
    private function find_user_by_token($token) {
        $user_ids = get_users([
            'meta_key'     => self::TOKEN_META_KEY,
            'meta_compare' => 'EXISTS',
            'fields'       => 'ID',
        ]);
        $token_hash = wp_hash($token);

        foreach ($user_ids as $user_id) {
            $stored = get_user_meta($user_id, self::TOKEN_META_KEY, true);

            if (empty($stored) || !is_array($stored)) {
                continue;
            }

            if (isset($stored['expires_at']) && time() > $stored['expires_at']) {
                delete_user_meta($user_id, self::TOKEN_META_KEY);
                continue;
            }

            if (isset($stored['token']) && hash_equals((string) $stored['token'], $token_hash)) {
                return (int) $user_id;
            }
        }

        return null;
    }

    /**
     * GET /commands
     */
    public function get_commands(WP_REST_Request $request) {
        $user_id = get_current_user_id();
        $data = get_user_meta($user_id, self::DATA_META_KEY, true);

        if (empty($data)) {
            $data = [
                'version'    => '1.0.0',
                'commands'   => [],
                'categories' => [],
                'folders'    => [],
                'settings'   => [
                    'storageType' => 'wordpress',
                    'language'    => 'en'
                ]
            ];
        }

        return new WP_REST_Response([
            'success' => true,
            'data'    => $data
        ], 200);
    }

    /**
     * POST /commands
     */
    public function save_commands(WP_REST_Request $request) {
        $user_id = get_current_user_id();
        $body = $request->get_json_params();

        if (empty($body)) {
            return new WP_REST_Response([
                'success' => false,
                'message' => 'Request body is required.'
            ], 400);
        }

        if (!isset($body['commands']) || !is_array($body['commands'])) {
            return new WP_REST_Response([
                'success' => false,
                'message' => 'Invalid data structure.'
            ], 400);
        }

        update_user_meta($user_id, self::DATA_META_KEY, $body);

        return new WP_REST_Response([
            'success' => true,
            'message' => 'Commands saved successfully.',
            'count'   => count($body['commands'])
        ], 200);
    }

    /**
     * GET /status
     */
    public function check_status(WP_REST_Request $request) {
        $user = wp_get_current_user();

        return new WP_REST_Response([
            'success'      => true,
            'connected'    => true,
            'display_name' => $user->display_name,
            'user_id'      => $user->ID,
        ], 200);
    }
}

// Initialize
new CmdVault_API();



// Flush rewrite rules on activation
register_activation_hook(__FILE__, function() {
    if (function_exists('cmdvault_admin_activate')) {
        cmdvault_admin_activate();
    }
    flush_rewrite_rules();
});

register_deactivation_hook(__FILE__, function() {
    if (function_exists('cmdvault_admin_deactivate')) {
        cmdvault_admin_deactivate();
    }
});
