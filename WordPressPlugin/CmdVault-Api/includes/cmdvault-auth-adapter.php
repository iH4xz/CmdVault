<?php
// Deprecated: CmdVault tokens now use wp_hash for both storage and validation.
// All token lookup/validation is handled in CmdVault_API::find_user_by_token.
if (!defined('ABSPATH')) {
    exit;
}

function cmdvault_get_auth_mode() {
    if (function_exists('cmdvault_get_site_settings')) {
        $settings = cmdvault_get_site_settings();
        if (!empty($settings['auth_mode'])) {
            return $settings['auth_mode'];
        }
    }

    return 'dual';
}

function cmdvault_authenticate_with_application_password($username, $password) {
    if (!function_exists('wp_authenticate_application_password')) {
        return new WP_Error('cmdvault_app_password_unavailable', __('Application Password authentication is unavailable.', 'cmdvault-api'));
    }

    $user = wp_authenticate_application_password(null, $username, $password);
    if (is_wp_error($user)) {
        return $user;
    }

    return $user;
}

function cmdvault_authenticate_user_credentials($username, $password) {
    $mode = cmdvault_get_auth_mode();

    if ($mode === 'legacy') {
        $user = wp_authenticate($username, $password);
        return [
            'user' => $user,
            'mode' => 'legacy',
        ];
    }

    if ($mode === 'app_password') {
        $user = cmdvault_authenticate_with_application_password($username, $password);
        return [
            'user' => $user,
            'mode' => 'app_password',
        ];
    }

    $app_user = cmdvault_authenticate_with_application_password($username, $password);
    if (!is_wp_error($app_user)) {
        return [
            'user' => $app_user,
            'mode' => 'app_password',
        ];
    }

    $legacy_user = wp_authenticate($username, $password);
    if (!is_wp_error($legacy_user)) {
        return [
            'user' => $legacy_user,
            'mode' => 'legacy',
        ];
    }

    return [
        'user' => new WP_Error('cmdvault_invalid_credentials', __('Invalid credentials.', 'cmdvault-api')),
        'mode' => 'dual_failed',
    ];
}
