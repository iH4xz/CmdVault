/**
 * CmdVault — Application Bootstrap & Event Wiring
 */

const App = (() => {
    let currentFilter = { type: 'all', value: null };
    let searchQuery = '';

    // ============ Init ============
    async function init() {
        // Apply saved theme preferences
        UI.applyThemePrefs();

        // Init i18n
        I18n.init();

        // Determine storage type
        const savedType = localStorage.getItem('cmdvault_storage_type') || 'browser';
        const storageOptions = await Storage.getStorageOptions();
        const startupType = Storage.resolveEnabledType(savedType, storageOptions);
        Storage.setType(startupType);
        if (startupType !== savedType) {
            localStorage.setItem('cmdvault_storage_type', startupType);
        }

        // Load data
        const data = await Storage.load();
        Commands.setData(data);

        // Render
        refresh();

        // Bind events
        bindHeaderEvents();
        bindSidebarEvents();
        bindCardEvents();
        bindModalEvents();
        bindGlobalKeybinds();
    }

    function refresh() {
        UI.renderSidebar();

        let commands = Commands.getData().commands || [];
        const features = Commands.getData()?.features || { categories: true, folders: true, tags: true, keybinds: true };

        // Apply filters
        if (currentFilter.type === 'pinned') {
            commands = Commands.getPinnedCommands();
        } else if (currentFilter.type === 'recent') {
            commands = Commands.getRecentCommands(20);
        } else if (features.folders !== false && currentFilter.type === 'folder') {
            commands = Commands.filterByFolder(currentFilter.value);
        } else if (features.categories !== false && currentFilter.type === 'category') {
            commands = Commands.filterByCategory(currentFilter.value);
        } else if (features.tags !== false && currentFilter.type === 'tag') {
            commands = Commands.filterByTag(currentFilter.value);
        } else if (features.keybinds !== false && currentFilter.type === 'keybinds') {
            commands = Commands.filterByKeybind();
        } else if (['folder', 'category', 'tag', 'keybinds'].includes(currentFilter.type)) {
            // Reset to 'all' if a disabled filter was active
            currentFilter = { type: 'all', value: null };
        }

        // Apply search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            commands = commands.filter(c =>
                c.title.toLowerCase().includes(q) ||
                c.command.toLowerCase().includes(q) ||
                (c.description || '').toLowerCase().includes(q) ||
                (features.tags !== false && c.tags && c.tags.some(t => t.toLowerCase().includes(q)))
            );
        }

        // Always render pinned from all commands
        UI.renderPinnedCommands(Commands.getData().commands);
        UI.renderCommandCards(commands);

        // Keep active-state updates in one place across all render paths.
        setActiveFilter();
    }

    function setActiveFilter() {
        document.querySelectorAll('.sidebar-nav-item, .header-nav-btn').forEach(item => {
            item.classList.remove('active');

            const filter = item.dataset.filter;
            if (filter !== currentFilter.type) return;

            if (!currentFilter.value) {
                item.classList.add('active');
                return;
            }

            const itemValue = item.dataset.id || item.dataset.tag || null;
            if (itemValue === currentFilter.value) {
                item.classList.add('active');
            }
        });
    }

    function toggleSidebarSection(title) {
        const sectionKey = title.dataset.section;
        const body = title.nextElementSibling;
        if (!sectionKey || !body || !body.classList.contains('sidebar-section-body')) return;

        const isCollapsed = title.classList.toggle('collapsed');
        body.classList.toggle('collapsed', isCollapsed);

        const state = JSON.parse(localStorage.getItem('cmdvault_sidebar_collapse') || '{}');
        state[sectionKey] = isCollapsed;
        localStorage.setItem('cmdvault_sidebar_collapse', JSON.stringify(state));
    }

    async function saveAndRefresh() {
        await Storage.save(Commands.getData());
        refresh();
    }

    // ============ Header Events ============
    function bindHeaderEvents() {
        // Add command button
        document.getElementById('btn-add-command')?.addEventListener('click', () => {
            UI.openCommandModal();
        });

        // Settings button
        document.getElementById('btn-settings')?.addEventListener('click', () => {
            UI.openSettingsModal();
        });

        const initialCollapsed = document.getElementById('sidebar')?.classList.contains('collapsed');
        if (window.innerWidth > 900 && initialCollapsed) {
            injectNavToHeader(true);
        }

        // Sidebar toggle
        document.getElementById('btn-sidebar-toggle')?.addEventListener('click', () => {
            const sidebar = document.getElementById('sidebar');
            if (window.innerWidth <= 900) {
                sidebar.classList.toggle('open');
            } else {
                sidebar.classList.toggle('collapsed');
                document.body.classList.toggle('sidebar-is-collapsed', sidebar.classList.contains('collapsed'));
                injectNavToHeader(sidebar.classList.contains('collapsed'));
            }
        });

        // Re-check on resize
        window.addEventListener('resize', () => {
            if (window.innerWidth > 900) {
                const isCollapsed = document.getElementById('sidebar')?.classList.contains('collapsed');
                injectNavToHeader(isCollapsed);
            } else {
                injectNavToHeader(false);
            }
        });
        
        function injectNavToHeader(shouldInject) {
            let container = document.getElementById('header-injected-nav');
            if (!container) {
                container = document.createElement('div');
                container.id = 'header-injected-nav';
                container.className = 'header-injected-nav';
                const searchWrapper = document.querySelector('.header-center .search-wrapper');
                if (searchWrapper) {
                    searchWrapper.parentNode.insertBefore(container, searchWrapper);
                }
            }
            if (shouldInject) {
                // Copy the main 4 nav items as icon-only buttons
                container.innerHTML = `
                    <button class="btn-icon header-nav-btn" data-filter="all" title="${I18n.t('all_commands') || 'All'}">📦</button>
                    <button class="btn-icon header-nav-btn" data-filter="pinned" title="${I18n.t('pinned') || 'Pinned'}">📌</button>
                    <button class="btn-icon header-nav-btn" data-filter="recent" title="${I18n.t('recent') || 'Recent'}">🕐</button>
                    <button class="btn-icon header-nav-btn" data-filter="keybinds" title="${I18n.t('keybinds') || 'Keybinds'}">⌨️</button>
                `;
                container.style.display = 'flex';
                container.style.gap = 'var(--space-sm)';
                container.style.marginRight = 'var(--space-md)';
                setActiveFilter();
            } else {
                container.style.display = 'none';
                container.innerHTML = '';
            }
        }

        // Search
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            let debounce;
            searchInput.addEventListener('input', () => {
                clearTimeout(debounce);
                debounce = setTimeout(() => {
                    searchQuery = searchInput.value;
                    refresh();
                }, 200);
            });
        }

        // Ctrl+K search shortcut
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                searchInput?.focus();
            }
        });

        // Language toggles
        document.querySelectorAll('.lang-toggle button').forEach(btn => {
            btn.addEventListener('click', () => {
                const lang = btn.dataset.lang;
                I18n.setLang(lang);
                refresh();
            });
        });
    }

    // ============ Card & Action Events ============
    function bindCardEvents() {
        document.addEventListener('click', async (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;

            const action = btn.dataset.action;
            const id = btn.dataset.id;
            const tag = btn.dataset.tag;

            await handleAction(action, id, tag, btn, e);
        });
    }

    async function handleAction(action, id, tag, btn, e) {
        switch (action) {
            case 'rename-tag': {
                e.stopPropagation();
                UI.openRenameTagModal(tag);
                break;
            }
            // == Modal controls ==
            case 'close-modal':
                UI.closeModal();
                break;

            // == Command CRUD ==
            case 'copy-command': {
                const command = btn.dataset.command;
                if (command) {
                    await Clipboard.copy(command);
                    const card = btn.closest('.cmd-card');
                    const commandEl = card?.querySelector('.cmd-card-command');

                    if (card) card.classList.add('copy-flash');
                    if (commandEl) commandEl.classList.add('copied');

                    UI.showToast(I18n.t('toast_copied'), 'success');
                    setTimeout(() => {
                        card?.classList.remove('copy-flash');
                        commandEl?.classList.remove('copied');
                    }, 700);
                }
                break;
            }
            case 'pin':
            case 'unpin':
                Commands.togglePin(id);
                await saveAndRefresh();
                break;

            case 'edit-command': {
                const cmd = Commands.getCommand(id);
                if (cmd) UI.openCommandModal(cmd);
                break;
            }
            case 'delete-command': {
                if (confirm(I18n.t('delete_confirm'))) {
                    Commands.deleteCommand(id);
                    await saveAndRefresh();
                    UI.showToast(I18n.t('toast_deleted'), 'info');
                }
                break;
            }
            case 'save-command':
                await handleSaveCommand();
                break;

            // == Category CRUD ==
            case 'save-category':
                await handleSaveCategory();
                break;
            case 'edit-category': {
                e.stopPropagation();
                const cat = Commands.getCategoryById(id);
                if (cat) UI.openAddCategoryModal(cat);
                break;
            }
            case 'delete-category': {
                e.stopPropagation();
                if (confirm(I18n.t('delete_category_confirm'))) {
                    Commands.deleteCategory(id);
                    await saveAndRefresh();
                    UI.showToast(I18n.t('toast_category_deleted'), 'info');
                }
                break;
            }

            // == Folder CRUD ==
            case 'save-folder':
                await handleSaveFolder();
                break;
            case 'edit-folder': {
                e.stopPropagation();
                const folder = Commands.getFolderById(id);
                if (folder) UI.openAddFolderModal(folder);
                break;
            }
            case 'delete-folder': {
                e.stopPropagation();
                if (confirm(I18n.t('delete_folder_confirm'))) {
                    Commands.deleteFolder(id);
                    await saveAndRefresh();
                    UI.showToast(I18n.t('toast_folder_deleted'), 'info');
                }
                break;
            }

            // == Tag CRUD ==
            case 'delete-tag': {
                e.stopPropagation();
                if (confirm(I18n.t('delete_tag_confirm'))) {
                    Commands.deleteTag(tag);
                    await saveAndRefresh();
                    UI.showToast(I18n.t('toast_tag_deleted'), 'info');
                }
                break;
            }
            case 'save-rename-tag': {
                const oldName = document.getElementById('modal-tag-old-name')?.value;
                const newName = document.getElementById('modal-tag-new-name')?.value;
                if (oldName && newName) {
                    Commands.renameTag(oldName, newName.trim());
                    await saveAndRefresh();
                    UI.closeModal();
                    UI.showToast(I18n.t('toast_tag_renamed'), 'success');
                }
                break;
            }

            // == Inline Create (from command modal) ==
            case 'inline-create-category': {
                const name = document.getElementById('inline-cat-name')?.value?.trim();
                if (name) {
                    const cat = Commands.addCategory(name);
                    // Rebuild the dropdown
                    const select = document.getElementById('modal-cmd-category');
                    if (select) {
                        // Remove __new__ option, add new cat, re-add __new__
                        const newOption = document.createElement('option');
                        newOption.value = cat.id;
                        newOption.textContent = name;
                        newOption.selected = true;
                        const newOpt = select.querySelector('option[value="__new__"]');
                        select.insertBefore(newOption, newOpt);
                        select.value = cat.id;
                    }
                    document.getElementById('inline-new-category')?.classList.remove('active');
                    document.getElementById('inline-cat-name').value = '';
                    await Storage.save(Commands.getData());
                    UI.renderSidebar();
                    UI.showToast(I18n.t('toast_category_saved'), 'success');
                }
                break;
            }
            case 'inline-create-folder': {
                const name = document.getElementById('inline-folder-name')?.value?.trim();
                if (name) {
                    const folder = Commands.addFolder(name);
                    const select = document.getElementById('modal-cmd-folder');
                    if (select) {
                        const newOption = document.createElement('option');
                        newOption.value = folder.id;
                        newOption.textContent = name;
                        newOption.selected = true;
                        const newOpt = select.querySelector('option[value="__new__"]');
                        select.insertBefore(newOption, newOpt);
                        select.value = folder.id;
                    }
                    document.getElementById('inline-new-folder')?.classList.remove('active');
                    document.getElementById('inline-folder-name').value = '';
                    await Storage.save(Commands.getData());
                    UI.renderSidebar();
                    UI.showToast(I18n.t('toast_folder_saved'), 'success');
                }
                break;
            }

            // == Storage ==
            case 'set-storage': {
                const type = btn.dataset.type;
                if (type) await handleSetStorage(type);
                break;
            }
            case 'set-directory':
                await handleSetDirectory();
                break;
            case 'wp-connect':
                await handleWpConnect();
                break;
            case 'wp-disconnect':
                Storage.WordPressStorage.disconnect();
                UI.showToast(I18n.t('toast_wp_disconnected'), 'info');
                UI.openSettingsModal();
                break;

            // == Export / Import ==
            case 'export-data':
                await handleExport();
                break;
            case 'import-data-trigger': {
                const fileInput = document.querySelector('[data-action="import-file"]');
                if (fileInput) fileInput.click();
                break;
            }
        }
    }

    // ============ Save Command ============
    async function handleSaveCommand() {
        const id = document.getElementById('modal-cmd-id')?.value;
        const title = document.getElementById('modal-cmd-title')?.value;
        const command = document.getElementById('modal-cmd-command')?.value;
        const description = document.getElementById('modal-cmd-desc')?.value || '';
        const category = document.getElementById('modal-cmd-category')?.value || '';
        const folder = document.getElementById('modal-cmd-folder')?.value || '';
        const pinned = document.getElementById('modal-cmd-pinned')?.checked || false;
        const tags = UI.getModalTags();

        const keybind = document.getElementById('modal-cmd-keybind')?.value || '';

        // Don't save if __new__ is still selected (user didn't create)
        const finalCategory = category === '__new__' ? '' : category;
        const finalFolder = folder === '__new__' ? '' : folder;

        if (!title || !command) {
            UI.showToast(I18n.t('toast_error') + ': Title and Command are required', 'error');
            return;
        }

        if (id) {
            Commands.editCommand(id, { title, command, description, category: finalCategory, folder: finalFolder, tags, pinned, keybind });
        } else {
            Commands.addCommand({ title, command, description, category: finalCategory, folder: finalFolder, tags, pinned, keybind });
        }

        await saveAndRefresh();
        UI.closeModal();
        UI.showToast(I18n.t('toast_saved'), 'success');
    }

    // ============ Save Category ============
    async function handleSaveCategory() {
        const id = document.getElementById('modal-cat-id')?.value;
        const name = document.getElementById('modal-cat-name')?.value;
        const color = document.getElementById('modal-cat-color-hex')?.value || '#00e5ff';

        if (!name) {
            UI.showToast(I18n.t('toast_error'), 'error');
            return;
        }

        if (id) {
            Commands.editCategory(id, name, color);
        } else {
            Commands.addCategory(name, color);
        }

        await saveAndRefresh();
        UI.closeModal();
        UI.showToast(I18n.t('toast_category_saved'), 'success');
    }

    // ============ Save Folder ============
    async function handleSaveFolder() {
        const id = document.getElementById('modal-folder-id')?.value;
        const name = document.getElementById('modal-folder-name')?.value;

        if (!name) {
            UI.showToast(I18n.t('toast_error'), 'error');
            return;
        }

        if (id) {
            Commands.editFolder(id, name);
        } else {
            Commands.addFolder(name);
        }

        await saveAndRefresh();
        UI.closeModal();
        UI.showToast(I18n.t('toast_folder_saved'), 'success');
    }

    // ============ Storage with Migration ============
    async function handleSetStorage(type) {
        const storageOptions = await Storage.getStorageOptions();
        const option = storageOptions[type] || { enabled: true, statusText: '' };
        if (!option.enabled) {
            UI.showToast(option.statusText || 'This storage method is disabled on this deployment', 'error');
            return;
        }

        const oldType = Storage.getType();
        if (oldType === type) return;

        const currentData = Commands.getData();

        // If we have data, migrate to new storage
        if (currentData.commands && currentData.commands.length > 0) {
            UI.showToast(I18n.t('storage_migrating'), 'info');
            Storage.setType(type);
            localStorage.setItem('cmdvault_storage_type', type);
            await Storage.save(currentData);
            Commands.setData(currentData);
            UI.showToast(I18n.t('toast_migrated') + ` (${currentData.commands.length} commands)`, 'success');
        } else {
            Storage.setType(type);
            localStorage.setItem('cmdvault_storage_type', type);
            const newData = await Storage.load();
            Commands.setData(newData);
        }

        refresh();

        document.querySelectorAll('.storage-option').forEach(opt => opt.classList.remove('active'));
        const active = document.querySelector(`[data-type="${type}"]`);
        if (active) active.classList.add('active');

        const jsonDir = document.getElementById('settings-json-dir');
        const wpSection = document.getElementById('settings-wp-section');
        if (jsonDir) jsonDir.style.display = type === 'json' ? 'block' : 'none';
        if (wpSection) wpSection.style.display = type === 'wordpress' ? 'block' : 'none';

        UI.showToast(I18n.t('toast_storage_changed'), 'info');
    }

    async function handleSetDirectory() {
        const dirPath = document.getElementById('settings-dir-path')?.value;
        if (!dirPath) return;

        const result = await Storage.JsonFileStorage.setDirectory(dirPath);
        if (result.success) {
            UI.showToast(I18n.t('toast_dir_set'), 'success');
        } else {
            UI.showToast(result.error || I18n.t('toast_error'), 'error');
        }
    }

    async function handleWpConnect() {
        const url = document.getElementById('wp-url')?.value;
        const username = document.getElementById('wp-username')?.value;
        const password = document.getElementById('wp-password')?.value;
        const days = parseInt(document.getElementById('wp-remember')?.value) || 14;

        if (!url || !username || !password) {
            UI.showToast(I18n.t('toast_error') + ': All fields are required', 'error');
            return;
        }

        const connectBtn = document.querySelector('[data-action="wp-connect"]');
        if (connectBtn) {
            connectBtn.disabled = true;
            connectBtn.innerHTML = '<span class="spinner"></span>';
        }

        const result = await Storage.WordPressStorage.connect(url, username, password, days);
        
        if (result.success) {
            UI.showToast(I18n.t('toast_wp_connected'), 'success');
            const data = await Storage.load();
            Commands.setData(data);
            refresh();
            UI.openSettingsModal();
        } else {
            UI.showToast(result.error || I18n.t('toast_error'), 'error');
            if (connectBtn) {
                connectBtn.disabled = false;
                connectBtn.textContent = I18n.t('wp_connect');
            }
        }
    }

    // ============ Export / Import ============
    async function handleExport() {
        const storageType = Storage.getType();
        const storageLabel = storageType === 'json' ? 'json' : storageType === 'wordpress' ? 'wp' : 'browser';

        try {
            if (storageType === 'json') {
                window.location.href = 'api.php?action=export';
                UI.showToast(I18n.t('toast_exported') + ` (${I18n.t('storage_json')})`, 'success');
                return;
            }

            const data = await Storage.load();
            const exportPayload = {
                _exportMeta: {
                    exportedAt: new Date().toISOString(),
                    storageType: storageType,
                    version: data.version || '1.0.0',
                    commandCount: (data.commands || []).length
                },
                ...data
            };

            const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `cmdvault_${storageLabel}_export_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            const label = storageType === 'wordpress' ? I18n.t('storage_wordpress') : I18n.t('storage_browser');
            UI.showToast(I18n.t('toast_exported') + ` (${label})`, 'success');
        } catch (err) {
            console.error('[Export] Error:', err);
            UI.showToast(I18n.t('toast_error') + ': ' + err.message, 'error');
        }
    }

    async function handleImport(file) {
        if (!file) return;
        const storageType = Storage.getType();

        try {
            const text = await file.text();
            const importedData = JSON.parse(text);

            if (!importedData.commands || !Array.isArray(importedData.commands)) {
                throw new Error('Invalid data: missing commands array');
            }

            const cleanData = { ...importedData };
            delete cleanData._exportMeta;
            if (!cleanData.categories) cleanData.categories = [];
            if (!cleanData.folders) cleanData.folders = [];
            if (!cleanData.settings) cleanData.settings = {};

            Commands.setData(cleanData);
            const result = await Storage.save(cleanData);
            if (result && result.success === false) {
                throw new Error(result.error || 'Storage save failed');
            }

            refresh();
            UI.closeModal();

            const label = storageType === 'json' ? I18n.t('storage_json')
                        : storageType === 'wordpress' ? I18n.t('storage_wordpress')
                        : I18n.t('storage_browser');
            UI.showToast(
                I18n.t('toast_imported') + ` — ${importedData.commands.length} commands → ${label}`,
                'success'
            );
        } catch (err) {
            console.error('[Import] Error:', err);
            UI.showToast(I18n.t('toast_error') + ': ' + err.message, 'error');
        }
    }

    // ============ Sidebar Events ============
    function bindSidebarEvents() {
        document.addEventListener('click', (e) => {
            const navItem = e.target.closest('[data-filter]');
            if (!navItem) return;
            // Don't handle filter if clicking an action button
            if (e.target.closest('.item-actions') || e.target.closest('.tag-action-btn')) return;

            const filterType = navItem.dataset.filter;
            const filterId = navItem.dataset.id;
            const filterTag = navItem.dataset.tag;

            if (filterType === 'all') {
                currentFilter = { type: 'all', value: null };
            } else if (filterType === 'pinned') {
                currentFilter = { type: 'pinned', value: null };
            } else if (filterType === 'recent') {
                currentFilter = { type: 'recent', value: null };
            } else if (filterType === 'folder') {
                currentFilter = { type: 'folder', value: filterId };
            } else if (filterType === 'category') {
                currentFilter = { type: 'category', value: filterId };
            } else if (filterType === 'tag') {
                currentFilter = { type: 'tag', value: filterTag };
            } else if (filterType === 'keybinds') {
                currentFilter = { type: 'keybinds', value: null };
            }

            searchQuery = '';
            const searchInput = document.getElementById('search-input');
            if (searchInput) searchInput.value = '';

            refresh();

            if (window.innerWidth <= 900) {
                const sidebar = document.getElementById('sidebar');
                sidebar.classList.remove('open');
            }
        });

        document.getElementById('btn-add-category')?.addEventListener('click', (e) => {
            e.stopPropagation();
            UI.openAddCategoryModal();
        });

        document.getElementById('btn-add-folder')?.addEventListener('click', (e) => {
            e.stopPropagation();
            UI.openAddFolderModal();
        });
    }

    // ============ Modal Events ============
    function bindModalEvents() {
        // File import
        document.addEventListener('change', async (e) => {
            if (e.target.type === 'file' && e.target.dataset.action === 'import-file') {
                const file = e.target.files[0];
                if (file) {
                    await handleImport(file);
                }
                e.target.value = '';
            }
        });

        // Void click prevention — do NOT close modal on overlay click
        // Modals only close via ✕ button or Cancel button
        // (We intentionally do NOT add overlay click-to-close)

        // Sidebar section collapse
        document.addEventListener('click', (e) => {
            const title = e.target.closest('.sidebar-section-title.collapsible');
            if (!title) return;
            // Don't toggle if clicking the add button
            if (e.target.closest('.add-btn')) return;
            e.preventDefault();
            toggleSidebarSection(title);
        });
    }

    // ============ Global Keybind Listener ============
    function bindGlobalKeybinds() {
        document.addEventListener('keydown', (e) => {
            const features = Commands.getData()?.features || {};
            if (features.keybinds === false) return;

            // Don't intercept when typing in inputs/textareas
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            // Don't intercept when modal is open
            const modal = document.getElementById('modal-overlay');
            if (modal && modal.classList.contains('active')) return;

            // Build combo string
            if (!e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) return; // Need at least one modifier

            const parts = [];
            if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
            if (e.shiftKey) parts.push('Shift');
            if (e.altKey) parts.push('Alt');
            parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);

            const combo = parts.join('+');

            // Skip Ctrl+K (search shortcut)
            if (combo === 'Ctrl+K') return;

            const matchedCmd = Commands.getCommandByKeybind(combo);
            if (matchedCmd) {
                e.preventDefault();
                e.stopPropagation();
                Clipboard.copy(matchedCmd.command);
                UI.showHUD(matchedCmd);
            }
        });
    }


    // ============ Boot ============
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return { init, refresh };
})();
