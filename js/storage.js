/**
 * CmdVault — Storage Abstraction Layer
 * Supports: Browser (localStorage), JSON File (via api.php), WordPress API
 * Features: Auto-migration between backends, WP fallback cache
 */

const Storage = (() => {
    const STORAGE_OPTIONS_DEFAULT = {
        browser: { enabled: true, hideWhenDisabled: false, statusText: '' },
        json: { enabled: true, hideWhenDisabled: false, statusText: '' },
        wordpress: { enabled: true, hideWhenDisabled: false, statusText: '' }
    };

    let storageOptionsCache = null;

    // Default empty data structure
    const DEFAULT_DATA = {
        version: '1.0.0',
        commands: [],
        categories: [],
        folders: [],
        settings: {
            storageType: 'browser',
            language: 'en',
            dataDir: ''
        },
        features: {
            folders: true,
            categories: true,
            tags: true,
            keybinds: true
        }
    };

    // ============ Browser Storage ============
    const BrowserStorage = {
        key: 'cmdvault_data',

        async load() {
            try {
                const raw = localStorage.getItem(this.key);
                if (!raw) return JSON.parse(JSON.stringify(DEFAULT_DATA));
                const data = JSON.parse(raw);
                if (data && !data.features) data.features = JSON.parse(JSON.stringify(DEFAULT_DATA.features));
                return data || JSON.parse(JSON.stringify(DEFAULT_DATA));
            } catch (e) {
                console.error('[BrowserStorage] Load error:', e);
                return JSON.parse(JSON.stringify(DEFAULT_DATA));
            }
        },

        async save(data) {
            try {
                localStorage.setItem(this.key, JSON.stringify(data));
                return { success: true };
            } catch (e) {
                console.error('[BrowserStorage] Save error:', e);
                return { success: false, error: e.message };
            }
        }
    };

    // ============ JSON File Storage ============
    const JsonFileStorage = {
        baseUrl: 'api.php',

        async load() {
            try {
                const res = await fetch(`${this.baseUrl}?action=load`);
                const json = await res.json();
                if (json.success) {
                    if (!json.data.features) json.data.features = JSON.parse(JSON.stringify(DEFAULT_DATA.features));
                    return json.data;
                }
                throw new Error(json.error || 'Load failed');
            } catch (e) {
                console.error('[JsonFileStorage] Load error:', e);
                return JSON.parse(JSON.stringify(DEFAULT_DATA));
            }
        },

        async save(data) {
            try {
                const res = await fetch(`${this.baseUrl}?action=save`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                return await res.json();
            } catch (e) {
                console.error('[JsonFileStorage] Save error:', e);
                return { success: false, error: e.message };
            }
        },

        async setDirectory(dirPath) {
            try {
                const res = await fetch(`${this.baseUrl}?action=setdir`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dataDir: dirPath })
                });
                return await res.json();
            } catch (e) {
                return { success: false, error: e.message };
            }
        }
    };

    // ============ WordPress API Storage ============
    const WordPressStorage = {
        _getConfig() {
            try {
                const raw = localStorage.getItem('cmdvault_wp_config');
                return raw ? JSON.parse(raw) : null;
            } catch (e) {
                return null;
            }
        },

        _saveConfig(config) {
            localStorage.setItem('cmdvault_wp_config', JSON.stringify(config));
        },

        _clearConfig() {
            localStorage.removeItem('cmdvault_wp_config');
        },

        isConnected() {
            const config = this._getConfig();
            if (!config || !config.token || !config.expiresAt) return false;
            return Date.now() < config.expiresAt;
        },

        getInfo() {
            return this._getConfig();
        },

        /**
         * Pre-flight check: verify the WP REST API index is reachable
         */
        async _checkRestApi(url) {
            try {
                const res = await fetch(url.replace(/\/+$/, '') + '/wp-json/', {
                    method: 'GET',
                    headers: { 'Accept': 'application/json' }
                });
                if (res.status === 404) {
                    return { ok: false, reason: 'rest_disabled' };
                }
                if (!res.ok) {
                    return { ok: false, reason: 'server_error', status: res.status };
                }
                // Check if cmdvault namespace exists
                const json = await res.json();
                const namespaces = json.namespaces || [];
                if (!namespaces.includes('cmdvault/v1')) {
                    return { ok: false, reason: 'plugin_not_active' };
                }
                return { ok: true };
            } catch (e) {
                return { ok: false, reason: 'network_error', error: e.message };
            }
        },

        async connect(url, username, password, rememberDays = 14) {
            try {
                // Pre-flight: check REST API availability
                const check = await this._checkRestApi(url);
                if (!check.ok) {
                    if (check.reason === 'rest_disabled') {
                        throw new Error(I18n.t('wp_rest_disabled'));
                    } else if (check.reason === 'plugin_not_active') {
                        throw new Error(I18n.t('wp_not_activated'));
                    } else if (check.reason === 'network_error') {
                        throw new Error(I18n.t('wp_network_error') + ': ' + (check.error || ''));
                    } else {
                        throw new Error(`Server error: HTTP ${check.status}`);
                    }
                }

                const apiUrl = url.replace(/\/+$/, '') + '/wp-json/cmdvault/v1/auth';
                const res = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });

                if (!res.ok) {
                    if (res.status === 404) {
                        throw new Error(I18n.t('wp_not_activated'));
                    }
                    const err = await res.json().catch(() => ({}));
                    throw new Error(err.message || `HTTP ${res.status}`);
                }

                const json = await res.json();
                if (!json.success || !json.token) {
                    throw new Error(json.message || 'Authentication failed');
                }

                this._saveConfig({
                    url: url.replace(/\/+$/, ''),
                    token: json.token,
                    username: username,
                    displayName: json.display_name || username,
                    authMode: json.auth_mode || 'classic',
                    expiresAt: Date.now() + (rememberDays * 24 * 60 * 60 * 1000),
                    connectedAt: Date.now()
                });

                return { success: true, displayName: json.display_name || username };
            } catch (e) {
                console.error('[WordPressStorage] Connect error:', e);
                return { success: false, error: e.message };
            }
        },

        disconnect() {
            this._clearConfig();
        },

        async load() {
            const config = this._getConfig();
            if (!config || !this.isConnected()) {
                // Try fallback cache
                let data = _loadFallbackCache() || JSON.parse(JSON.stringify(DEFAULT_DATA));
                if (data && !data.features) data.features = JSON.parse(JSON.stringify(DEFAULT_DATA.features));
                return data;
            }

            try {
                const res = await fetch(`${config.url}/wp-json/cmdvault/v1/commands`, {
                    headers: { 'Authorization': `Bearer ${config.token}` }
                });
                const json = await res.json();
                if (json.success) {
                    if (json.data && !json.data.features) json.data.features = JSON.parse(JSON.stringify(DEFAULT_DATA.features));
                    // Save to fallback cache
                    _saveFallbackCache(json.data);
                    return json.data;
                }
                throw new Error(json.message || 'Load failed');
            } catch (e) {
                console.error('[WordPressStorage] Load error:', e);
                // Return fallback cache on network failure
                let cached = _loadFallbackCache();
                if (cached) {
                    console.info('[WordPressStorage] Serving from local fallback cache');
                    if (!cached.features) cached.features = JSON.parse(JSON.stringify(DEFAULT_DATA.features));
                    return cached;
                }
                return JSON.parse(JSON.stringify(DEFAULT_DATA));
            }
        },

        async save(data) {
            // Always save to fallback cache for fast recovery
            _saveFallbackCache(data);

            const config = this._getConfig();
            if (!config || !this.isConnected()) {
                return { success: false, error: 'Not connected to WordPress' };
            }

            try {
                const res = await fetch(`${config.url}/wp-json/cmdvault/v1/commands`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${config.token}`
                    },
                    body: JSON.stringify(data)
                });
                return await res.json();
            } catch (e) {
                console.error('[WordPressStorage] Save error:', e);
                console.info('[WordPressStorage] Data saved to local fallback cache');
                return { success: true, fallback: true };
            }
        }
    };

    // ============ Fallback Cache (for WP mode) ============
    const FALLBACK_KEY = 'cmdvault_wp_fallback';

    function _saveFallbackCache(data) {
        try {
            localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
        } catch (e) {
            console.warn('[FallbackCache] Save error:', e);
        }
    }

    function _loadFallbackCache() {
        try {
            const raw = localStorage.getItem(FALLBACK_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    // ============ Provider Factory ============
    let currentType = 'browser';

    function getProvider(type) {
        switch (type) {
            case 'json':      return JsonFileStorage;
            case 'wordpress': return WordPressStorage;
            case 'browser':
            default:          return BrowserStorage;
        }
    }

    function normalizeStorageOptions(methods) {
        const normalized = JSON.parse(JSON.stringify(STORAGE_OPTIONS_DEFAULT));
        if (!methods || typeof methods !== 'object') return normalized;

        Object.keys(normalized).forEach((key) => {
            const src = methods[key] || {};
            normalized[key] = {
                enabled: src.enabled !== false,
                hideWhenDisabled: src.hideWhenDisabled === true,
                statusText: typeof src.statusText === 'string' ? src.statusText : ''
            };
        });

        return normalized;
    }

    async function getStorageOptions(force = false) {
        if (!force && storageOptionsCache) return storageOptionsCache;

        try {
            const res = await fetch('api.php?action=storage-options', { method: 'GET' });
            const json = await res.json();
            if (json && json.success && json.data && json.data.methods) {
                storageOptionsCache = normalizeStorageOptions(json.data.methods);
                return storageOptionsCache;
            }
        } catch (e) {
            console.warn('[Storage] Failed to load storage options:', e);
        }

        storageOptionsCache = JSON.parse(JSON.stringify(STORAGE_OPTIONS_DEFAULT));
        return storageOptionsCache;
    }

    function resolveEnabledType(preferredType, options) {
        const methods = options || STORAGE_OPTIONS_DEFAULT;
        if (methods[preferredType] && methods[preferredType].enabled) {
            return preferredType;
        }

        const fallbackOrder = ['browser', 'json', 'wordpress'];
        const firstEnabled = fallbackOrder.find((key) => methods[key] && methods[key].enabled);
        return firstEnabled || 'browser';
    }

    // ============ Migration ============
    /**
     * Migrate all data from one storage backend to another.
     * Reads from sourceType, writes to targetType.
     */
    async function migrate(sourceType, targetType) {
        try {
            const sourceProvider = getProvider(sourceType);
            const targetProvider = getProvider(targetType);

            // Load from source
            const data = await sourceProvider.load();
            if (!data || (!data.commands?.length && !data.categories?.length && !data.folders?.length)) {
                console.info('[Migration] No data to migrate');
                return { success: true, migrated: 0 };
            }

            // Save to target
            const result = await targetProvider.save(data);
            const count = (data.commands || []).length;
            console.info(`[Migration] Migrated ${count} commands from ${sourceType} → ${targetType}`);
            return { success: true, migrated: count, data };
        } catch (e) {
            console.error('[Migration] Error:', e);
            return { success: false, error: e.message };
        }
    }

    return {
        DEFAULT_DATA,
        BrowserStorage,
        JsonFileStorage,
        WordPressStorage,

        setType(type) {
            currentType = type;
        },

        getType() {
            return currentType;
        },

        getProvider,
        migrate,
        getStorageOptions,
        resolveEnabledType,

        async load() {
            return getProvider(currentType).load();
        },

        async save(data) {
            return getProvider(currentType).save(data);
        }
    };
})();
