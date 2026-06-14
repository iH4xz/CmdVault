<?php
if (!defined('ABSPATH')) {
    exit;
}

function cmdvault_logs_table_name() {
    global $wpdb;
    return $wpdb->prefix . 'cmdvault_api_logs';
}

function cmdvault_logs_maybe_create_table() {
    global $wpdb;

    $table_name = cmdvault_logs_table_name();
    $charset_collate = $wpdb->get_charset_collate();

    require_once ABSPATH . 'wp-admin/includes/upgrade.php';

    $sql = "CREATE TABLE {$table_name} (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        created_at datetime NOT NULL,
        route varchar(191) NOT NULL,
        method varchar(10) NOT NULL,
        status_code smallint(5) unsigned NOT NULL,
        user_id bigint(20) unsigned NULL,
        ip varchar(45) NOT NULL,
        level varchar(20) NOT NULL,
        message text NOT NULL,
        context longtext NULL,
        PRIMARY KEY  (id),
        KEY created_at (created_at),
        KEY route (route),
        KEY level (level),
        KEY status_code (status_code),
        KEY user_id (user_id)
    ) {$charset_collate};";

    dbDelta($sql);
    update_option('cmdvault_log_table_version', CMDVAULT_LOG_TABLE_VERSION);
}
