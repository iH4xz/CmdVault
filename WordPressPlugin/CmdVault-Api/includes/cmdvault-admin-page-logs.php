<?php
if (!defined('ABSPATH')) {
    exit;
}

function cmdvault_handle_save_log_settings() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to do this.', 'cmdvault-api'));
    }

    check_admin_referer('cmdvault_save_log_settings');

    $enabled = isset($_POST['enabled']) ? 1 : 0;
    $retention_days = isset($_POST['retention_days']) ? (int) wp_unslash($_POST['retention_days']) : 30;
    $rows_per_page = isset($_POST['rows_per_page']) ? (int) wp_unslash($_POST['rows_per_page']) : 20;
    $log_level = isset($_POST['log_level']) ? sanitize_text_field(wp_unslash($_POST['log_level'])) : 'info';

    if (!in_array($log_level, ['info', 'warn', 'error'], true)) {
        $log_level = 'info';
    }

    update_option(CMDVAULT_OPTION_LOG_SETTINGS, [
        'enabled' => $enabled,
        'retention_days' => max(1, $retention_days),
        'rows_per_page' => max(5, min(200, $rows_per_page)),
        'log_level' => $log_level,
    ]);

    $redirect = add_query_arg([
        'page' => 'cmdvault-api-logs',
        'settings-updated' => '1',
    ], admin_url('admin.php'));

    wp_safe_redirect($redirect);
    exit;
}

function cmdvault_handle_clear_logs() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to do this.', 'cmdvault-api'));
    }

    check_admin_referer('cmdvault_clear_logs');
    cmdvault_logs_delete_all();

    $redirect = add_query_arg([
        'page' => 'cmdvault-api-logs',
        'cleared' => '1',
    ], admin_url('admin.php'));

    wp_safe_redirect($redirect);
    exit;
}

function cmdvault_handle_export_logs_csv() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to do this.', 'cmdvault-api'));
    }

    check_admin_referer('cmdvault_export_logs_csv');

    $route = isset($_GET['route']) ? sanitize_text_field(wp_unslash($_GET['route'])) : '';
    $method = isset($_GET['method']) ? sanitize_text_field(wp_unslash($_GET['method'])) : '';
    $level = isset($_GET['level']) ? sanitize_text_field(wp_unslash($_GET['level'])) : '';
    $status_code = isset($_GET['status_code']) ? (int) wp_unslash($_GET['status_code']) : 0;
    $search = isset($_GET['search']) ? sanitize_text_field(wp_unslash($_GET['search'])) : '';

    $result = cmdvault_logs_query([
        'page' => 1,
        'per_page' => 100000,
        'route' => $route,
        'method' => $method,
        'level' => $level,
        'status_code' => $status_code,
        'search' => $search,
    ]);

    nocache_headers();
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename=cmdvault-api-logs-' . gmdate('Ymd-His') . '.csv');

    $out = fopen('php://output', 'w');
    fputcsv($out, ['id', 'created_at', 'route', 'method', 'status_code', 'user_id', 'ip', 'level', 'message', 'context']);

    foreach ($result['items'] as $row) {
        fputcsv($out, [
            $row['id'],
            $row['created_at'],
            $row['route'],
            $row['method'],
            $row['status_code'],
            $row['user_id'],
            $row['ip'],
            $row['level'],
            $row['message'],
            $row['context'],
        ]);
    }

    fclose($out);
    exit;
}

function cmdvault_render_logs_admin_page() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to view this page.', 'cmdvault-api'));
    }

    $settings = cmdvault_get_log_settings();

    $route = isset($_GET['route']) ? sanitize_text_field(wp_unslash($_GET['route'])) : '';
    $method = isset($_GET['method']) ? sanitize_text_field(wp_unslash($_GET['method'])) : '';
    $level = isset($_GET['level']) ? sanitize_text_field(wp_unslash($_GET['level'])) : '';
    $status_code = isset($_GET['status_code']) ? (int) wp_unslash($_GET['status_code']) : 0;
    $search = isset($_GET['search']) ? sanitize_text_field(wp_unslash($_GET['search'])) : '';
    $paged = isset($_GET['paged']) ? max(1, (int) wp_unslash($_GET['paged'])) : 1;

    $result = cmdvault_logs_query([
        'page' => $paged,
        'per_page' => (int) $settings['rows_per_page'],
        'route' => $route,
        'method' => $method,
        'level' => $level,
        'status_code' => $status_code,
        'search' => $search,
    ]);

    $total_pages = (int) ceil(max(1, $result['total']) / (int) $settings['rows_per_page']);

    $pagination_base = add_query_arg([
        'page' => 'cmdvault-api-logs',
        'route' => $route,
        'method' => $method,
        'level' => $level,
        'status_code' => $status_code ?: '',
        'search' => $search,
        'paged' => '%#%',
    ], admin_url('admin.php'));

    $export_url = wp_nonce_url(add_query_arg([
        'action' => 'cmdvault_export_logs_csv',
        'route' => $route,
        'method' => $method,
        'level' => $level,
        'status_code' => $status_code,
        'search' => $search,
    ], admin_url('admin-post.php')), 'cmdvault_export_logs_csv');

    ?>
    <div class="wrap">
        <h1><?php echo cmdvault_admin_logo_html(32); esc_html_e('CmdVault API Logs', 'cmdvault-api'); ?></h1>

        <?php if (isset($_GET['settings-updated'])) : ?>
            <div class="notice notice-success is-dismissible"><p><?php esc_html_e('Log settings updated.', 'cmdvault-api'); ?></p></div>
        <?php endif; ?>
        <?php if (isset($_GET['cleared'])) : ?>
            <div class="notice notice-success is-dismissible"><p><?php esc_html_e('Logs were cleared.', 'cmdvault-api'); ?></p></div>
        <?php endif; ?>

        <h2><?php esc_html_e('Logging Settings', 'cmdvault-api'); ?></h2>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <?php wp_nonce_field('cmdvault_save_log_settings'); ?>
            <input type="hidden" name="action" value="cmdvault_save_log_settings" />
            <table class="form-table" role="presentation">
                <tr>
                    <th scope="row"><?php esc_html_e('Enable Logging', 'cmdvault-api'); ?></th>
                    <td>
                        <label>
                            <input type="checkbox" name="enabled" value="1" <?php checked(!empty($settings['enabled'])); ?> />
                            <?php esc_html_e('Capture CmdVault API auth and commands requests.', 'cmdvault-api'); ?>
                        </label>
                    </td>
                </tr>
                <tr>
                    <th scope="row"><?php esc_html_e('Retention Days', 'cmdvault-api'); ?></th>
                    <td>
                        <input type="number" min="1" name="retention_days" value="<?php echo esc_attr((string) $settings['retention_days']); ?>" class="small-text" />
                    </td>
                </tr>
                <tr>
                    <th scope="row"><?php esc_html_e('Rows Per Page', 'cmdvault-api'); ?></th>
                    <td>
                        <input type="number" min="5" max="200" name="rows_per_page" value="<?php echo esc_attr((string) $settings['rows_per_page']); ?>" class="small-text" />
                    </td>
                </tr>
                <tr>
                    <th scope="row"><?php esc_html_e('Log Level', 'cmdvault-api'); ?></th>
                    <td>
                        <select name="log_level">
                            <option value="info" <?php selected($settings['log_level'], 'info'); ?>>info</option>
                            <option value="warn" <?php selected($settings['log_level'], 'warn'); ?>>warn</option>
                            <option value="error" <?php selected($settings['log_level'], 'error'); ?>>error</option>
                        </select>
                    </td>
                </tr>
            </table>
            <?php submit_button(__('Save Settings', 'cmdvault-api')); ?>
        </form>

        <hr />

        <h2><?php esc_html_e('Log Records', 'cmdvault-api'); ?></h2>

        <form method="get" action="<?php echo esc_url(admin_url('admin.php')); ?>" style="margin-bottom:12px;">
            <input type="hidden" name="page" value="cmdvault-api-logs" />
            <input type="text" name="search" value="<?php echo esc_attr($search); ?>" placeholder="<?php esc_attr_e('Search message/route/IP', 'cmdvault-api'); ?>" />
            <select name="route">
                <option value=""><?php esc_html_e('All Routes', 'cmdvault-api'); ?></option>
                <option value="/cmdvault/v1/auth" <?php selected($route, '/cmdvault/v1/auth'); ?>>/cmdvault/v1/auth</option>
                <option value="/cmdvault/v1/commands" <?php selected($route, '/cmdvault/v1/commands'); ?>>/cmdvault/v1/commands</option>
            </select>
            <select name="method">
                <option value=""><?php esc_html_e('All Methods', 'cmdvault-api'); ?></option>
                <option value="GET" <?php selected($method, 'GET'); ?>>GET</option>
                <option value="POST" <?php selected($method, 'POST'); ?>>POST</option>
            </select>
            <select name="level">
                <option value=""><?php esc_html_e('All Levels', 'cmdvault-api'); ?></option>
                <option value="info" <?php selected($level, 'info'); ?>>info</option>
                <option value="warn" <?php selected($level, 'warn'); ?>>warn</option>
                <option value="error" <?php selected($level, 'error'); ?>>error</option>
            </select>
            <input type="number" min="0" name="status_code" value="<?php echo esc_attr($status_code ? (string) $status_code : ''); ?>" placeholder="status" class="small-text" />
            <?php submit_button(__('Filter', 'cmdvault-api'), 'secondary', '', false); ?>
            <a href="<?php echo esc_url(add_query_arg(['page' => 'cmdvault-api-logs'], admin_url('admin.php'))); ?>" class="button button-secondary"><?php esc_html_e('Reset', 'cmdvault-api'); ?></a>
            <a href="<?php echo esc_url($export_url); ?>" class="button button-secondary"><?php esc_html_e('Export CSV', 'cmdvault-api'); ?></a>
        </form>

        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="margin-bottom:12px;">
            <?php wp_nonce_field('cmdvault_clear_logs'); ?>
            <input type="hidden" name="action" value="cmdvault_clear_logs" />
            <?php submit_button(__('Clear All Logs', 'cmdvault-api'), 'delete', '', false, ['onclick' => "return confirm('Clear all CmdVault logs?');"]); ?>
        </form>

        <table class="widefat striped">
            <thead>
                <tr>
                    <th><?php esc_html_e('Date (UTC)', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('Route', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('Method', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('Status', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('User', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('IP', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('Level', 'cmdvault-api'); ?></th>
                    <th><?php esc_html_e('Message', 'cmdvault-api'); ?></th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($result['items'])) : ?>
                    <tr><td colspan="8"><?php esc_html_e('No logs found.', 'cmdvault-api'); ?></td></tr>
                <?php else : ?>
                    <?php foreach ($result['items'] as $row) : ?>
                        <tr>
                            <td><?php echo esc_html($row['created_at']); ?></td>
                            <td><?php echo esc_html($row['route']); ?></td>
                            <td><?php echo esc_html($row['method']); ?></td>
                            <td><?php echo esc_html((string) $row['status_code']); ?></td>
                            <td><?php echo esc_html(!empty($row['user_id']) ? (string) $row['user_id'] : '-'); ?></td>
                            <td><?php echo esc_html($row['ip']); ?></td>
                            <td><?php echo esc_html($row['level']); ?></td>
                            <td><?php echo esc_html($row['message']); ?></td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>

        <?php
        echo wp_kses_post(
            paginate_links([
                'base' => $pagination_base,
                'format' => '',
                'current' => $paged,
                'total' => max(1, $total_pages),
                'type' => 'plain',
            ])
        );
        ?>
    </div>
    <?php
}
