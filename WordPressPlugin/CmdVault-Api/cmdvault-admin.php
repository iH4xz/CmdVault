<?php
if (!defined('ABSPATH')) {
    exit;
}

if (!defined('CMDVAULT_ADMIN_VERSION')) {
    define('CMDVAULT_ADMIN_VERSION', '1.0.0');
}

if (!defined('CMDVAULT_LOG_TABLE_VERSION')) {
    define('CMDVAULT_LOG_TABLE_VERSION', '1.0.0');
}

if (!defined('CMDVAULT_OPTION_LOG_SETTINGS')) {
    define('CMDVAULT_OPTION_LOG_SETTINGS', 'cmdvault_log_settings');
}



if (!defined('CMDVAULT_OPTION_SITE_SETTINGS')) {
    define('CMDVAULT_OPTION_SITE_SETTINGS', 'cmdvault_site_settings');
}

require_once plugin_dir_path(__FILE__) . 'includes/cmdvault-admin-db.php';
require_once plugin_dir_path(__FILE__) . 'includes/cmdvault-admin-logger.php';
require_once plugin_dir_path(__FILE__) . 'includes/cmdvault-auth-adapter.php';
require_once plugin_dir_path(__FILE__) . 'includes/cmdvault-admin-page-logs.php';
require_once plugin_dir_path(__FILE__) . 'includes/cmdvault-admin-page-settings.php';

function cmdvault_admin_maybe_upgrade() {
    $installed = get_option('cmdvault_log_table_version', '0');
    if (version_compare((string) $installed, CMDVAULT_LOG_TABLE_VERSION, '<')) {
        cmdvault_logs_maybe_create_table();
    }
}
add_action('plugins_loaded', 'cmdvault_admin_maybe_upgrade');

function cmdvault_admin_activate() {
    cmdvault_logs_maybe_create_table();
    cmdvault_schedule_log_cleanup();
}

function cmdvault_admin_deactivate() {
    cmdvault_unschedule_log_cleanup();
}

function cmdvault_register_admin_menu() {
    if (!current_user_can('manage_options')) {
        return;
    }

        $logo_url = plugin_dir_url(__FILE__) . 'assets/img/cmdvault-logo.svg';
        add_menu_page(
            __('CmdVault', 'cmdvault-api'),
            __('CmdVault', 'cmdvault-api'),
            'manage_options',
            'cmdvault-api-logs',
            'cmdvault_render_logs_admin_page',
            $logo_url,
            56
        );
// Helper: Render CmdVault logo for admin pages
function cmdvault_admin_logo_html($size = 32) {
    $logo_url = plugin_dir_url(__FILE__) . 'assets/img/cmdvault-logo.svg';
    $size = intval($size);
    return '<img src="' . esc_url($logo_url) . '" alt="CmdVault Logo" style="width:' . $size . 'px;height:' . $size . 'px;vertical-align:middle;margin-right:10px;">';
}

    add_submenu_page(
        'cmdvault-api-logs',
        __('API Logs', 'cmdvault-api'),
        __('API Logs', 'cmdvault-api'),
        'manage_options',
        'cmdvault-api-logs',
        'cmdvault_render_logs_admin_page'
    );

    add_submenu_page(
        'cmdvault-api-logs',
        __('Settings', 'cmdvault-api'),
        __('Settings', 'cmdvault-api'),
        'manage_options',
        'cmdvault-settings',
        'cmdvault_render_settings_admin_page'
    );
}
add_action('admin_menu', 'cmdvault_register_admin_menu');

function cmdvault_admin_handle_rest_logging($response, $handler, $request) {
    cmdvault_maybe_log_rest_request($response, $request);
    return $response;
}
add_filter('rest_request_after_callbacks', 'cmdvault_admin_handle_rest_logging', 10, 3);

function cmdvault_register_admin_actions() {
    add_action('admin_post_cmdvault_save_log_settings', 'cmdvault_handle_save_log_settings');
    add_action('admin_post_cmdvault_export_logs_csv', 'cmdvault_handle_export_logs_csv');
    add_action('admin_post_cmdvault_clear_logs', 'cmdvault_handle_clear_logs');
    add_action('admin_post_cmdvault_save_site_settings', 'cmdvault_handle_save_site_settings');
}
add_action('init', 'cmdvault_register_admin_actions');

function cmdvault_schedule_log_cleanup() {
    if (!wp_next_scheduled('cmdvault_daily_log_cleanup')) {
        wp_schedule_event(time() + HOUR_IN_SECONDS, 'daily', 'cmdvault_daily_log_cleanup');
    }
}

function cmdvault_unschedule_log_cleanup() {
    $timestamp = wp_next_scheduled('cmdvault_daily_log_cleanup');
    if ($timestamp) {
        wp_unschedule_event($timestamp, 'cmdvault_daily_log_cleanup');
    }
}

function cmdvault_run_log_cleanup() {
    $settings = cmdvault_get_log_settings();
    if (empty($settings['enabled'])) {
        return;
    }

    cmdvault_logs_purge_older_than((int) $settings['retention_days']);
}
add_action('cmdvault_daily_log_cleanup', 'cmdvault_run_log_cleanup');
