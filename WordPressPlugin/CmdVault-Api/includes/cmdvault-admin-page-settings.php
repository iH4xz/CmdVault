<?php
if (!defined('ABSPATH')) {
    exit;
}

function cmdvault_get_site_settings() {
    $defaults = [
        'auth_mode' => 'dual',
    ];

    $settings = get_option(CMDVAULT_OPTION_SITE_SETTINGS, []);
    if (!is_array($settings)) {
        $settings = [];
    }

    $settings = wp_parse_args($settings, $defaults);

    if (!in_array($settings['auth_mode'], ['legacy', 'app_password', 'dual'], true)) {
        $settings['auth_mode'] = 'dual';
    }

    return $settings;
}

function cmdvault_handle_save_site_settings() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to do this.', 'cmdvault-api'));
    }

    check_admin_referer('cmdvault_save_site_settings');

    $auth_mode = isset($_POST['auth_mode']) ? sanitize_text_field(wp_unslash($_POST['auth_mode'])) : 'dual';
    if (!in_array($auth_mode, ['legacy', 'app_password', 'dual'], true)) {
        $auth_mode = 'dual';
    }

    $settings = [
        'auth_mode' => $auth_mode,
    ];

    update_option(CMDVAULT_OPTION_SITE_SETTINGS, $settings);

    $redirect = add_query_arg([
        'page' => 'cmdvault-settings',
        'updated' => 1,
    ], admin_url('admin.php'));

    wp_safe_redirect($redirect);
    exit;
}

function cmdvault_render_settings_admin_page() {
    if (!current_user_can('manage_options')) {
        wp_die(esc_html__('You are not allowed to view this page.', 'cmdvault-api'));
    }

    $settings = cmdvault_get_site_settings();
    ?>
    <div class="wrap">
        <h1><?php echo cmdvault_admin_logo_html(32); esc_html_e('CmdVault Settings', 'cmdvault-api'); ?></h1>

        <?php if (isset($_GET['updated'])) : ?>
            <div class="notice notice-success is-dismissible"><p><?php esc_html_e('Settings saved.', 'cmdvault-api'); ?></p></div>
        <?php endif; ?>

        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <?php wp_nonce_field('cmdvault_save_site_settings'); ?>
            <input type="hidden" name="action" value="cmdvault_save_site_settings" />

            <h2><?php esc_html_e('API Security', 'cmdvault-api'); ?></h2>
            <table class="form-table" role="presentation">
                <tr>
                    <th scope="row"><?php esc_html_e('Auth Mode', 'cmdvault-api'); ?></th>
                    <td>
                        <select name="auth_mode">
                            <option value="dual" <?php selected($settings['auth_mode'], 'dual'); ?>><?php esc_html_e('Dual (Application Password + Legacy)', 'cmdvault-api'); ?></option>
                            <option value="app_password" <?php selected($settings['auth_mode'], 'app_password'); ?>><?php esc_html_e('Application Password Only', 'cmdvault-api'); ?></option>
                            <option value="legacy" <?php selected($settings['auth_mode'], 'legacy'); ?>><?php esc_html_e('Legacy Password Only', 'cmdvault-api'); ?></option>
                        </select>
                    </td>
                </tr>
            </table>

            <?php submit_button(__('Save Settings', 'cmdvault-api')); ?>
        </form>
    </div>
    <?php
}
