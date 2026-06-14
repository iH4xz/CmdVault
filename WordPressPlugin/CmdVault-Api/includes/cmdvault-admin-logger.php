<?php
if (!defined('ABSPATH')) {
    exit;
}

function cmdvault_get_log_settings() {
    $defaults = [
        'enabled' => 1,
        'retention_days' => 30,
        'rows_per_page' => 20,
        'log_level' => 'info',
    ];

    $settings = get_option(CMDVAULT_OPTION_LOG_SETTINGS, []);
    if (!is_array($settings)) {
        $settings = [];
    }

    $settings = wp_parse_args($settings, $defaults);
    $settings['enabled'] = (int) !empty($settings['enabled']);
    $settings['retention_days'] = max(1, (int) $settings['retention_days']);
    $settings['rows_per_page'] = max(5, min(200, (int) $settings['rows_per_page']));

    if (!in_array($settings['log_level'], ['info', 'warn', 'error'], true)) {
        $settings['log_level'] = 'info';
    }

    return $settings;
}

function cmdvault_should_log_level($level) {
    $settings = cmdvault_get_log_settings();
    if (empty($settings['enabled'])) {
        return false;
    }

    $weights = [
        'info' => 1,
        'warn' => 2,
        'error' => 3,
    ];

    $minimum = $weights[$settings['log_level']] ?? 1;
    $current = $weights[$level] ?? 1;

    return $current >= $minimum;
}

function cmdvault_insert_log($args) {
    global $wpdb;

    $table = cmdvault_logs_table_name();

    $payload = [
        'created_at' => current_time('mysql', 1),
        'route' => isset($args['route']) ? sanitize_text_field($args['route']) : '',
        'method' => isset($args['method']) ? sanitize_text_field($args['method']) : '',
        'status_code' => isset($args['status_code']) ? (int) $args['status_code'] : 0,
        'user_id' => isset($args['user_id']) ? (int) $args['user_id'] : null,
        'ip' => isset($args['ip']) ? sanitize_text_field($args['ip']) : '',
        'level' => isset($args['level']) ? sanitize_text_field($args['level']) : 'info',
        'message' => isset($args['message']) ? sanitize_text_field($args['message']) : '',
        'context' => isset($args['context']) ? wp_json_encode($args['context']) : null,
    ];

    $formats = [
        '%s',
        '%s',
        '%s',
        '%d',
        '%d',
        '%s',
        '%s',
        '%s',
        '%s',
    ];

    return $wpdb->insert($table, $payload, $formats);
}

function cmdvault_extract_status_code($response) {
    if (is_wp_error($response)) {
        $data = $response->get_error_data();
        if (is_array($data) && isset($data['status'])) {
            return (int) $data['status'];
        }
        return 500;
    }

    if ($response instanceof WP_REST_Response) {
        return (int) $response->get_status();
    }

    if (is_array($response) || is_object($response)) {
        return 200;
    }

    return 200;
}

function cmdvault_maybe_log_rest_request($response, WP_REST_Request $request) {
    $route = $request->get_route();
    if (strpos($route, '/cmdvault/v1/') !== 0) {
        return;
    }

    $method = strtoupper($request->get_method());
    $tracked = [
        '/cmdvault/v1/auth' => ['POST'],
        '/cmdvault/v1/commands' => ['GET', 'POST'],
    ];

    if (!isset($tracked[$route]) || !in_array($method, $tracked[$route], true)) {
        return;
    }

    $status_code = cmdvault_extract_status_code($response);

    $level = 'info';
    if ($status_code >= 500) {
        $level = 'error';
    } elseif ($status_code >= 400) {
        $level = 'warn';
    }

    if (!cmdvault_should_log_level($level)) {
        return;
    }

    $user_id = get_current_user_id();
    $ip = isset($_SERVER['REMOTE_ADDR']) ? sanitize_text_field(wp_unslash($_SERVER['REMOTE_ADDR'])) : '';

    $context = [
        'status_code' => $status_code,
    ];

    $message = 'CmdVault API request';

    if ($route === '/cmdvault/v1/auth') {
        $username = (string) $request->get_param('username');
        $context['username'] = sanitize_user($username, true);
        $context['outcome'] = $status_code < 400 ? 'success' : 'failure';
        $message = $status_code < 400 ? 'Auth success' : 'Auth failure';
    }

    if ($route === '/cmdvault/v1/commands') {
        $context['payload_size'] = 0;
        if ($method === 'POST') {
            $raw = (string) $request->get_body();
            $context['payload_size'] = strlen($raw);
        }
        $message = $method === 'GET' ? 'Commands read' : 'Commands write';
    }

    cmdvault_insert_log([
        'route' => $route,
        'method' => $method,
        'status_code' => $status_code,
        'user_id' => $user_id ?: null,
        'ip' => $ip,
        'level' => $level,
        'message' => $message,
        'context' => $context,
    ]);
}

function cmdvault_logs_query($args = []) {
    global $wpdb;

    $table = cmdvault_logs_table_name();

    $defaults = [
        'page' => 1,
        'per_page' => 20,
        'route' => '',
        'method' => '',
        'level' => '',
        'status_code' => 0,
        'search' => '',
    ];

    $args = wp_parse_args($args, $defaults);

    $where = ['1=1'];
    $params = [];

    if (!empty($args['route'])) {
        $where[] = 'route = %s';
        $params[] = sanitize_text_field($args['route']);
    }

    if (!empty($args['method'])) {
        $where[] = 'method = %s';
        $params[] = sanitize_text_field(strtoupper($args['method']));
    }

    if (!empty($args['level'])) {
        $where[] = 'level = %s';
        $params[] = sanitize_text_field($args['level']);
    }

    if (!empty($args['status_code'])) {
        $where[] = 'status_code = %d';
        $params[] = (int) $args['status_code'];
    }

    if (!empty($args['search'])) {
        $where[] = '(message LIKE %s OR route LIKE %s OR ip LIKE %s)';
        $needle = '%' . $wpdb->esc_like(sanitize_text_field($args['search'])) . '%';
        $params[] = $needle;
        $params[] = $needle;
        $params[] = $needle;
    }

    $where_sql = implode(' AND ', $where);
    $count_sql = "SELECT COUNT(*) FROM {$table} WHERE {$where_sql}";
    $items_sql = "SELECT * FROM {$table} WHERE {$where_sql} ORDER BY id DESC";

    $per_page = max(1, (int) $args['per_page']);
    $page = max(1, (int) $args['page']);
    $offset = ($page - 1) * $per_page;

    $items_sql .= $wpdb->prepare(' LIMIT %d OFFSET %d', $per_page, $offset);

    if (!empty($params)) {
        $prepared_count_sql = $wpdb->prepare($count_sql, $params);
        $prepared_items_sql = $wpdb->prepare($items_sql, $params);
    } else {
        $prepared_count_sql = $count_sql;
        $prepared_items_sql = $items_sql;
    }

    $total = (int) $wpdb->get_var($prepared_count_sql);
    $items = $wpdb->get_results($prepared_items_sql, ARRAY_A);

    return [
        'total' => $total,
        'items' => $items,
    ];
}

function cmdvault_logs_purge_older_than($days) {
    global $wpdb;

    $days = max(1, (int) $days);
    $table = cmdvault_logs_table_name();
    $threshold_gmt = gmdate('Y-m-d H:i:s', time() - ($days * DAY_IN_SECONDS));

    return $wpdb->query($wpdb->prepare("DELETE FROM {$table} WHERE created_at < %s", $threshold_gmt));
}

function cmdvault_logs_delete_all() {
    global $wpdb;

    $table = cmdvault_logs_table_name();
    return $wpdb->query("TRUNCATE TABLE {$table}");
}
