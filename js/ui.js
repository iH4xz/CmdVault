/**
 * CmdVault — UI Module
 * Renders dashboard, sidebar, modals, and manages DOM interactions
 */

const UI = (() => {
    // -- Utility --
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function escapeAttr(str) {
        return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Opens a modal to rename a tag (stub implementation)
    function openRenameTagModal(tag) {
        alert('Rename tag: ' + tag + ' (modal not yet implemented)');
    }

    function formatDate(isoStr) {
        const d = new Date(isoStr);
        return d.toLocaleDateString();
    }

    // ============ Dashboard Rendering ============
    function renderPinnedCommands(commands) {
        const grid = document.getElementById('pinned-grid');
        const section = document.getElementById('pinned-section');
        if (!grid || !section) return;

        const pinned = commands.filter(c => c.pinned);
        section.style.display = pinned.length ? 'block' : 'none';
        if (!pinned.length) return;

        grid.innerHTML = pinned.map(c => renderCommandCard(c, true)).join('');
    }

    function renderCommandCards(commands) {
        const grid = document.getElementById('commands-grid');
        const count = document.getElementById('commands-count');
        if (!grid) return;

        if (count) count.textContent = commands.length;

        if (!commands.length) {
            grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><p>${I18n.t('empty_commands_desc')}</p></div>`;
            return;
        }

        grid.innerHTML = commands.map(c => renderCommandCard(c)).join('');
    }

    function renderCommandCard(cmd, isPinned = false) {
        const features = Commands.getData()?.features || { categories: true, folders: true, tags: true, keybinds: true };
        const cat = (features.categories && cmd.category) ? Commands.getCategoryById(cmd.category) : null;
        const catColor = cat ? cat.color : 'var(--accent-cyan)';
        const catName = cat ? escapeHtml(cat.name) : '';
        const tagsHtml = features.tags ? cmd.tags.map(t => `<span class="tag tag-cyan">${escapeHtml(t)}</span>`).join('') : '';
        const keybindBadge = (features.keybinds && cmd.keybind) ? `<span class="cmd-keybind-badge">${cmd.keybind.split('+').map(k => `<kbd>${escapeHtml(k.trim())}</kbd>`).join('')}</span>` : '';
        return `
        <div class="cmd-card fade-slide-in ${isPinned ? 'pinned' : ''}" data-id="${cmd.id}" style="${features.categories ? 'border-left-color: ' + catColor + ';' : ''}">
            <div class="cmd-card-header">
                <span class="cmd-card-title">${escapeHtml(cmd.title)}</span>
                <div class="cmd-card-actions">
                    <button class="btn-icon-sm" data-action="copy-command" data-command="${escapeAttr(cmd.command)}" data-id="${cmd.id}" title="${I18n.t('copy')}">⎘</button>
                    <button class="btn-icon-sm" data-action="${cmd.pinned ? 'unpin' : 'pin'}" data-id="${cmd.id}" title="${cmd.pinned ? I18n.t('unpin') : I18n.t('pin')}">
                        ${cmd.pinned ? '★' : '☆'}
                    </button>
                    <button class="btn-icon-sm" data-action="edit-command" data-id="${cmd.id}" title="${I18n.t('edit')}">✎</button>
                    <button class="btn-icon-sm" data-action="delete-command" data-id="${cmd.id}" title="${I18n.t('delete')}">✕</button>
                </div>
            </div>
            <div class="cmd-card-body">
                ${cmd.description ? `<div class="cmd-card-desc">${escapeHtml(cmd.description)}</div>` : ''}
                <div class="cmd-card-command"><pre><code><span class="cmd-prefix" style="color:${catColor}">$</span> ${escapeHtml(cmd.command)}</code></pre></div>
            </div>
            <div class="cmd-card-footer">
                <div class="cmd-card-tags">
                    ${catName ? `<span class="tag" style="background: ${catColor}20; color: ${catColor}; border-color: ${catColor}50;">${catName}</span>` : ''}
                    ${features.folders && cmd.folder ? `<span class="tag tag-folder">📁 ${escapeHtml(Commands.getFolderById(cmd.folder)?.name || '')}</span>` : ''}
                    ${tagsHtml}
                </div>
                <div class="cmd-card-meta">${keybindBadge}<span>${formatDate(cmd.createdAt)}</span></div>
            </div>
        </div>
        `;
    }

    // ============ Sidebar Rendering ============
    function renderSidebar() {
        const features = Commands.getData()?.features || { categories: true, folders: true, tags: true, keybinds: true };

        const folderSection = document.querySelector('[data-section="folders"]')?.closest('.sidebar-section');
        if (folderSection) folderSection.style.display = features.folders === false ? 'none' : 'block';

        const categorySection = document.querySelector('[data-section="categories"]')?.closest('.sidebar-section');
        if (categorySection) categorySection.style.display = features.categories === false ? 'none' : 'block';

        const tagSection = document.querySelector('[data-section="tags"]')?.closest('.sidebar-section');
        if (tagSection) tagSection.style.display = features.tags === false ? 'none' : 'block';

        const keybindNavItem = document.querySelector('[data-filter="keybinds"]');
        if (keybindNavItem) keybindNavItem.style.display = features.keybinds === false ? 'none' : '';

        if (features.folders !== false) renderSidebarFolders();
        if (features.categories !== false) renderSidebarCategories();
        if (features.tags !== false) renderSidebarTags();
        renderStorageIndicator();
    }

    function renderStorageIndicator() {
        const footer = document.getElementById('sidebar-footer');
        if (!footer) return;
        const type = Storage.getType();
        let dotClass = 'local';
        let label = I18n.t('storage_local');
        if (type === 'wordpress') {
            dotClass = 'wp';
            label = Storage.WordPressStorage.isConnected() ? I18n.t('storage_synced') + ' WP' : 'WP (offline)';
        } else if (type === 'json') {
            dotClass = 'json';
            label = I18n.t('storage_synced') + ' JSON';
        } else {
            label = I18n.t('storage_local');
        }
        footer.innerHTML = `
            <div class="storage-status"><span class="status-dot ${dotClass}"></span><span>${label}</span></div>
            <span class="sidebar-version">v1.2.0</span>
        `;
    }

    function renderSidebarFolders() {
        const el = document.getElementById('sidebar-folders');
        if (!el) return;
        const folders = Commands.getFolders();
        if (!folders.length) {
            el.innerHTML = `<li class="sidebar-nav-item muted" style="font-size:var(--font-size-xs);color:var(--text-muted);padding:var(--space-xs) var(--space-md)">—</li>`;
            return;
        }
        el.innerHTML = folders.map(f => {
            const count = Commands.getFolderCommandCount(f.id);
            return `<li class="sidebar-nav-item" data-filter="folder" data-id="${f.id}">
                <span class="nav-icon">📁</span>
                <span>${escapeHtml(f.name)}</span>
                <span class="nav-count">${count}</span>
                <div class="item-actions">
                    <button class="item-action-btn" data-action="edit-folder" data-id="${f.id}" title="${I18n.t('edit')}">✎</button>
                    <button class="item-action-btn danger" data-action="delete-folder" data-id="${f.id}" title="${I18n.t('delete')}">✕</button>
                </div>
            </li>`;
        }).join('');
    }

    function renderSidebarCategories() {
        const el = document.getElementById('sidebar-categories');
        if (!el) return;
        const cats = Commands.getCategories();
        if (!cats.length) {
            el.innerHTML = `<li class="sidebar-nav-item muted" style="font-size:var(--font-size-xs);color:var(--text-muted);padding:var(--space-xs) var(--space-md)">—</li>`;
            return;
        }
        el.innerHTML = cats.map(c => {
            const count = Commands.getCategoryCommandCount(c.id);
            return `<li class="sidebar-nav-item" data-filter="category" data-id="${c.id}">
                <span class="nav-icon" style="color:${c.color}">●</span>
                <span>${escapeHtml(c.name)}</span>
                <span class="nav-count">${count}</span>
                <div class="item-actions">
                    <button class="item-action-btn" data-action="edit-category" data-id="${c.id}" title="${I18n.t('edit')}">✎</button>
                    <button class="item-action-btn danger" data-action="delete-category" data-id="${c.id}" title="${I18n.t('delete')}">✕</button>
                </div>
            </li>`;
        }).join('');
    }

    function renderSidebarTags() {
        const el = document.getElementById('sidebar-tags');
        if (!el) return;
        const tags = Commands.getAllTags();
        if (!tags.length) {
            el.innerHTML = `<span style="font-size:var(--font-size-xs);color:var(--text-muted)">Tags: —</span>`;
            return;
        }
        el.innerHTML = tags.map(t =>
            `<span class="sidebar-tag-item">
                <span class="tag tag-cyan" data-filter="tag" data-tag="${escapeAttr(t.name)}" style="cursor:pointer">${escapeHtml(t.name)} <sup>${t.count}</sup></span>
                <button class="tag-action-btn" data-action="delete-tag" data-tag="${escapeAttr(t.name)}" title="${I18n.t('delete')}">✕</button>
            </span>`
        ).join('');
    }

    // ============ Modal System ============
    function openModal(contentHtml) {
        const overlay = document.getElementById('modal-overlay');
        const container = document.getElementById('modal-content');
        if (!overlay || !container) return;

        container.innerHTML = contentHtml;
        overlay.classList.add('active');
    }

    function closeModal() {
        const overlay = document.getElementById('modal-overlay');
        if (overlay) overlay.classList.remove('active');
    }

    // -- Toast Notifications --
    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const icons = { success: '✓', error: '✗', info: 'ℹ', warning: '⚠' };
        const toast = document.createElement('div');
        toast.className = `toast ${type} toast-enter`;
        toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span class="toast-message">${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            if (!toast.isConnected) return;

            toast.classList.remove('toast-enter');
            toast.classList.add('toast-exit');

            const cleanup = () => {
                if (toast.isConnected) toast.remove();
            };

            toast.addEventListener('animationend', cleanup, { once: true });
            setTimeout(cleanup, 450);
        }, 3000);
    }

    // ============ Command Modal ============
    function openCommandModal(cmd = null) {
        const features = Commands.getData()?.features || { categories: true, folders: true, tags: true, keybinds: true };
        const isEdit = !!cmd;
        const title = isEdit ? I18n.t('edit_command') : I18n.t('add_command');
        const categories = Commands.getCategories();
        const folders = Commands.getFolders();

        const catOptions = categories.map(c => 
            `<option value="${c.id}" ${cmd && cmd.category === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
        ).join('');

        const folderOptions = folders.map(f =>
            `<option value="${f.id}" ${cmd && cmd.folder === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`
        ).join('');

        const tagsHtml = (cmd ? cmd.tags : []).map(t =>
            `<span class="tag tag-cyan">${escapeHtml(t)}<span class="remove-tag" data-tag="${escapeAttr(t)}">×</span></span>`
        ).join('');

        const html = `
        <div class="modal modal-enter">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="btn-icon" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body">
                <input type="hidden" id="modal-cmd-id" value="${cmd ? cmd.id : ''}">
                <div class="form-group">
                    <label class="form-label" data-i18n="command_name">${I18n.t('command_name')}</label>
                    <input type="text" class="form-input" id="modal-cmd-title" 
                        value="${cmd ? escapeAttr(cmd.title) : ''}"
                        data-i18n-placeholder="command_name_placeholder"
                        placeholder="${I18n.t('command_name_placeholder')}">
                </div>
                <div class="form-group">
                    <label class="form-label" data-i18n="description">${I18n.t('description')}</label>
                    <textarea class="form-textarea" id="modal-cmd-desc" rows="2"
                        data-i18n-placeholder="description_placeholder"
                        placeholder="${I18n.t('description_placeholder')}">${cmd ? escapeHtml(cmd.description) : ''}</textarea>
                    <button class="expand-toggle" data-target="modal-cmd-desc" type="button">↕ ${I18n.t('expand')}</button>
                </div>
                <div class="form-group">
                    <label class="form-label" data-i18n="command_text">${I18n.t('command_text')}</label>
                    <textarea class="form-textarea" id="modal-cmd-command" rows="2"
                        data-i18n-placeholder="command_text_placeholder"
                        placeholder="${I18n.t('command_text_placeholder')}">${cmd ? escapeHtml(cmd.command) : ''}</textarea>
                    <button class="expand-toggle" data-target="modal-cmd-command" type="button">↕ ${I18n.t('expand')}</button>
                </div>
                <div class="form-row">
                    <div class="form-group" style="display: ${features.categories ? 'block' : 'none'}">
                        <label class="form-label" data-i18n="category">${I18n.t('category')}</label>
                        <select class="form-select" id="modal-cmd-category">
                            <option value="">${I18n.t('select_category')}</option>
                            ${catOptions}
                            <option value="__new__">+ ${I18n.t('new_category')}</option>
                        </select>
                        <div class="inline-create-row" id="inline-new-category">
                            <input type="text" class="form-input" id="inline-cat-name" placeholder="${I18n.t('new_category_name')}">
                            <button class="btn btn-primary btn-sm" data-action="inline-create-category">${I18n.t('create')}</button>
                        </div>
                    </div>
                    <div class="form-group" style="display: ${features.folders ? 'block' : 'none'}">
                        <label class="form-label" data-i18n="folder">${I18n.t('folder')}</label>
                        <select class="form-select" id="modal-cmd-folder">
                            <option value="">${I18n.t('select_folder')}</option>
                            ${folderOptions}
                            <option value="__new__">+ ${I18n.t('new_folder')}</option>
                        </select>
                        <div class="inline-create-row" id="inline-new-folder">
                            <input type="text" class="form-input" id="inline-folder-name" placeholder="${I18n.t('new_folder_name')}">
                            <button class="btn btn-primary btn-sm" data-action="inline-create-folder">${I18n.t('create')}</button>
                        </div>
                    </div>
                </div>
                <div class="form-group" style="display: ${features.tags ? 'block' : 'none'}">
                    <label class="form-label" data-i18n="tags_label">${I18n.t('tags_label')}</label>
                    <div class="form-tags-input" id="modal-tags-container">
                        ${tagsHtml}
                        <input type="text" id="modal-cmd-tags-input"
                            data-i18n-placeholder="tags_placeholder"
                            placeholder="${I18n.t('tags_placeholder')}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group" style="display: ${features.keybinds ? 'block' : 'none'}">
                        <label class="form-label">${I18n.t('keybind')}</label>
                        <div class="keybind-input-wrapper">
                            <input type="text" class="form-input keybind-input" id="modal-cmd-keybind"
                                value="${cmd && cmd.keybind ? escapeAttr(cmd.keybind) : ''}"
                                placeholder="${I18n.t('keybind_placeholder')}" readonly>
                            <button type="button" class="keybind-clear-btn" id="keybind-clear" title="Clear" style="display:${cmd && cmd.keybind ? 'block' : 'none'}">✕</button>
                        </div>
                        <div class="keybind-conflict-msg" id="keybind-conflict-msg" style="display:none"></div>
                    </div>
                    <div class="form-group">
                        <div class="form-inline-check" style="margin-top:24px">
                            <label class="form-check">
                                <input type="checkbox" id="modal-cmd-pinned" ${cmd && cmd.pinned ? 'checked' : ''}>
                                <span data-i18n="pin_command">${I18n.t('pin_command')}</span>
                            </label>
                        </div>
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-action="close-modal" data-i18n="cancel">${I18n.t('cancel')}</button>
                <button class="btn btn-primary" data-action="save-command" data-i18n="save">${I18n.t('save')}</button>
            </div>
        </div>`;

        openModal(html);
        bindTagsInput();
        bindExpandToggles();
        bindInlineCreateDropdowns();
        bindKeybindRecorder(cmd ? cmd.id : null);
    }

    // -- Add/Edit Category Modal --
    function openAddCategoryModal(cat = null) {
        const isEdit = !!cat;
        const title = isEdit ? I18n.t('edit_category') : I18n.t('add_category');
        const currentColor = cat ? cat.color : '#00e5ff';

        const presetSwatches = Commands.PRESET_COLORS.map(color => {
            const selected = color === currentColor ? 'selected' : '';
            return `<div class="color-swatch ${selected}" style="background:${color}" data-color="${color}"></div>`;
        }).join('');

        const html = `
        <div class="modal modal-enter">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="btn-icon" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body">
                <input type="hidden" id="modal-cat-id" value="${cat ? cat.id : ''}">
                <div class="form-group">
                    <label class="form-label" data-i18n="name">${I18n.t('name')}</label>
                    <input type="text" class="form-input color-highlighted" id="modal-cat-name" 
                        value="${cat ? escapeAttr(cat.name) : ''}"
                        style="border-color:${currentColor};box-shadow:0 0 8px ${currentColor}33"
                        data-i18n-placeholder="name_placeholder" placeholder="${I18n.t('name_placeholder')}">
                </div>
                <div class="form-group">
                    <label class="form-label" data-i18n="color">${I18n.t('color')}</label>
                    <div class="color-picker-grid" id="color-picker-grid">
                        ${presetSwatches}
                    </div>
                    <div class="color-hex-row">
                        <div class="color-preview-box" id="color-preview-box" style="background:${currentColor}"></div>
                        <input type="text" class="form-input" id="modal-cat-color-hex" 
                            value="${currentColor}" placeholder="#00e5ff" maxlength="7">
                    </div>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-action="close-modal" data-i18n="cancel">${I18n.t('cancel')}</button>
                <button class="btn btn-primary" data-action="save-category" data-i18n="${isEdit ? 'save' : 'add'}">${isEdit ? I18n.t('save') : I18n.t('add')}</button>
            </div>
        </div>`;

        openModal(html);
        bindColorPicker();
    }

    // -- Add/Edit Folder Modal --
    function openAddFolderModal(folder = null) {
        const isEdit = !!folder;
        const title = isEdit ? I18n.t('edit_folder') : I18n.t('add_folder');

        const html = `
        <div class="modal modal-enter">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="btn-icon" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body">
                <input type="hidden" id="modal-folder-id" value="${folder ? folder.id : ''}">
                <div class="form-group">
                    <label class="form-label" data-i18n="name">${I18n.t('name')}</label>
                    <input type="text" class="form-input" id="modal-folder-name" 
                        value="${folder ? escapeAttr(folder.name) : ''}"
                        data-i18n-placeholder="name_placeholder" placeholder="${I18n.t('name_placeholder')}">
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-action="close-modal" data-i18n="cancel">${I18n.t('cancel')}</button>
                <button class="btn btn-primary" data-action="save-folder" data-i18n="${isEdit ? 'save' : 'add'}">${isEdit ? I18n.t('save') : I18n.t('add')}</button>
            </div>
        </div>`;

        openModal(html);
    }

    // -- Rename Tag Modal --
    function openRenameTagModal(tagName) {
        const html = `
        <div class="modal modal-enter">
            <div class="modal-header">
                <h3>${I18n.t('rename_tag')}</h3>
                <button class="btn-icon" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body">
                <input type="hidden" id="modal-tag-old-name" value="${escapeAttr(tagName)}">
                <div class="form-group">
                    <label class="form-label">${I18n.t('rename_tag')}: <strong>${escapeHtml(tagName)}</strong></label>
                    <input type="text" class="form-input" id="modal-tag-new-name" 
                        value="${escapeAttr(tagName)}"
                        placeholder="${I18n.t('rename_tag_placeholder')}">
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" data-action="close-modal">${I18n.t('cancel')}</button>
                <button class="btn btn-primary" data-action="save-rename-tag">${I18n.t('save')}</button>
            </div>
        </div>`;

        openModal(html);
    }

    // ============ Settings Modal ============
    async function openSettingsModal() {
        const currentType = Storage.getType();
        const wpConfig = Storage.WordPressStorage.getInfo();
        const isWpConnected = Storage.WordPressStorage.isConnected();
        const storageOptions = await Storage.getStorageOptions();

        // Load appearance prefs
        const savedFont = localStorage.getItem('cmdvault_font_family') || "'JetBrains Mono'";
        const savedSize = localStorage.getItem('cmdvault_font_size') || '15';

        const fontOptions = [
            { value: "'JetBrains Mono'", label: 'JetBrains Mono' },
            { value: "'Fira Code'", label: 'Fira Code' },
            { value: "'Cascadia Code'", label: 'Cascadia Code' },
            { value: "'Consolas'", label: 'Consolas' },
            { value: "'Source Code Pro'", label: 'Source Code Pro' },
            { value: "'Courier New'", label: 'Courier New' },
        ];
        const fontDropdown = fontOptions.map(f =>
            `<option value="${f.value}" ${savedFont === f.value ? 'selected' : ''}>${f.label}</option>`
        ).join('');

        let wpSectionHtml = '';
        if (isWpConnected && wpConfig) {
            wpSectionHtml = `
                <div class="form-group" style="background:rgba(57,255,20,0.05);padding:var(--space-md);border-radius:var(--radius-md);border:1px solid rgba(57,255,20,0.15)">
                    <p style="color:var(--accent-lime);font-size:var(--font-size-sm)">✓ ${I18n.t('wp_connected_as')} <strong>${escapeHtml(wpConfig.displayName || wpConfig.username)}</strong></p>
                    <p style="font-size:var(--font-size-xs);color:var(--text-muted);margin-top:4px">${I18n.t('wp_expires')}: ${new Date(wpConfig.expiresAt).toLocaleDateString()}</p>
                    <button class="btn btn-secondary" data-action="wp-disconnect" style="margin-top:var(--space-sm)">${I18n.t('wp_disconnect')}</button>
                </div>`;
        } else {
            wpSectionHtml = `
                <div class="form-group">
                    <label class="form-label">${I18n.t('wp_url')}</label>
                    <input type="text" class="form-input" id="wp-url" placeholder="${I18n.t('wp_url_placeholder')}">
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">${I18n.t('wp_username')}</label>
                        <input type="text" class="form-input" id="wp-username" placeholder="${I18n.t('wp_username')}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">${I18n.t('wp_password')}</label>
                        <input type="password" class="form-input" id="wp-password" placeholder="${I18n.t('wp_password')}">
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">${I18n.t('wp_remember')}</label>
                    <select class="form-select" id="wp-remember">
                        <option value="14">${I18n.t('wp_2weeks')}</option>
                        <option value="30">${I18n.t('wp_1month')}</option>
                    </select>
                </div>
                <button class="btn btn-primary" data-action="wp-connect">${I18n.t('wp_connect')}</button>`;
        }

        const renderStorageOption = (type, icon, title, description) => {
            const cfg = storageOptions[type] || { enabled: true, hideWhenDisabled: false, statusText: '' };
            if (!cfg.enabled && cfg.hideWhenDisabled) return '';

            const classes = [
                'storage-option',
                currentType === type ? 'active' : '',
                !cfg.enabled ? 'disabled' : ''
            ].filter(Boolean).join(' ');

            const statusHtml = !cfg.enabled
                ? `<p class="storage-option-status">${escapeHtml(cfg.statusText || 'Unavailable on this deployment')}</p>`
                : '';

            return `
                <div class="${classes}" data-action="set-storage" data-type="${type}" data-enabled="${cfg.enabled ? '1' : '0'}">
                    <div class="storage-option-icon">${icon}</div>
                    <div class="storage-option-info">
                        <h4>${title}</h4>
                        <p>${description}</p>
                        ${statusHtml}
                    </div>
                </div>
            `;
        };

        const html = `
        <div class="modal modal-enter" style="max-width:620px">
            <div class="modal-header">
                <h3>${I18n.t('settings_title')}</h3>
                <button class="btn-icon" data-action="close-modal">✕</button>
            </div>
            <div class="modal-body">
                <!-- Appearance -->
                <div class="settings-section-label">${I18n.t('appearance')}</div>
                <div class="setting-row">
                    <label>${I18n.t('font_family')}</label>
                    <select class="form-select" id="settings-font-family">${fontDropdown}</select>
                </div>
                <div class="setting-row">
                    <label>${I18n.t('font_size')}</label>
                    <input type="range" id="settings-font-size" min="12" max="20" value="${savedSize}" step="1">
                    <span class="range-value" id="font-size-value">${savedSize}px</span>
                </div>

                <hr class="settings-divider">

                <!-- Storage -->
                <div class="settings-section-label">${I18n.t('storage_type')}</div>
                <div class="storage-options">
                    ${renderStorageOption('browser', '💾', I18n.t('storage_browser'), I18n.t('storage_browser_desc'))}
                    ${renderStorageOption('json', '📄', I18n.t('storage_json'), I18n.t('storage_json_desc'))}
                    ${renderStorageOption('wordpress', '🔗', I18n.t('storage_wordpress'), I18n.t('storage_wordpress_desc'))}
                </div>

                <!-- JSON Directory -->
                <div id="settings-json-dir" style="display:${currentType === 'json' ? 'block' : 'none'};margin-top:var(--space-lg)">
                    <div class="form-group">
                        <label class="form-label">${I18n.t('data_directory')}</label>
                        <div style="display:flex;gap:var(--space-sm)">
                            <input type="text" class="form-input" id="settings-dir-path" placeholder="${I18n.t('data_directory_placeholder')}">
                            <button class="btn btn-primary" data-action="set-directory">${I18n.t('set_directory')}</button>
                        </div>
                    </div>
                </div>

                <!-- WordPress -->
                <div id="settings-wp-section" style="display:${currentType === 'wordpress' ? 'block' : 'none'};margin-top:var(--space-lg)">
                    ${wpSectionHtml}
                </div>

                <hr class="settings-divider">

                <!-- Export / Import -->
                <div class="settings-section-label">${I18n.t('export_data')} / ${I18n.t('import_data')}</div>
                <div style="display:flex;gap:var(--space-md);flex-wrap:wrap">
                    <button class="btn btn-secondary" data-action="export-data">📤 ${I18n.t('export_data')}</button>
                    <button class="btn btn-secondary" data-action="import-data-trigger">📥 ${I18n.t('import_data')}</button>
                    <input type="file" data-action="import-file" accept=".json" style="display:none">
                </div>
            </div>
        </div>`;

        openModal(html);
        bindSettingsEvents();
    }

    // ============ Bind Helpers ============

    // -- Tags Input --
    function bindTagsInput() {
        const container = document.getElementById('modal-tags-container');
        const input = document.getElementById('modal-cmd-tags-input');
        if (!container || !input) return;

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const val = input.value.trim();
                if (!val) return;
                const tag = document.createElement('span');
                tag.className = 'tag tag-cyan';
                tag.innerHTML = `${escapeHtml(val)}<span class="remove-tag" data-tag="${escapeAttr(val)}">×</span>`;
                container.insertBefore(tag, input);
                input.value = '';
            }
        });

        container.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.remove-tag');
            if (removeBtn) removeBtn.parentElement.remove();
        });
    }

    function getModalTags() {
        const container = document.getElementById('modal-tags-container');
        if (!container) return [];
        return Array.from(container.querySelectorAll('.tag')).map(t => {
            return t.textContent.replace('×', '').trim();
        });
    }

    // -- Expand Toggles --
    function bindExpandToggles() {
        document.querySelectorAll('.expand-toggle').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetId = btn.dataset.target;
                const textarea = document.getElementById(targetId);
                if (!textarea) return;
                textarea.classList.toggle('expanded');
                const isExpanded = textarea.classList.contains('expanded');
                btn.innerHTML = `↕ ${isExpanded ? I18n.t('collapse') : I18n.t('expand')}`;
            });
        });
    }

    // -- Inline Create Dropdowns --
    function bindInlineCreateDropdowns() {
        const catSelect = document.getElementById('modal-cmd-category');
        const folderSelect = document.getElementById('modal-cmd-folder');

        if (catSelect) {
            catSelect.addEventListener('change', () => {
                const row = document.getElementById('inline-new-category');
                if (row) row.classList.toggle('active', catSelect.value === '__new__');
            });
        }
        if (folderSelect) {
            folderSelect.addEventListener('change', () => {
                const row = document.getElementById('inline-new-folder');
                if (row) row.classList.toggle('active', folderSelect.value === '__new__');
            });
        }
    }

    // -- Color Picker --
    function bindColorPicker() {
        const grid = document.getElementById('color-picker-grid');
        const hexInput = document.getElementById('modal-cat-color-hex');
        const previewBox = document.getElementById('color-preview-box');
        const nameInput = document.getElementById('modal-cat-name');
        if (!grid) return;

        function applyColor(color) {
            // Update preview box
            if (previewBox) previewBox.style.background = color;
            // Update HEX input
            if (hexInput) hexInput.value = color;
            // Highlight name input
            if (nameInput) {
                nameInput.style.borderColor = color;
                nameInput.style.boxShadow = `0 0 8px ${color}33`;
            }
            // Update swatches
            grid.querySelectorAll('.color-swatch').forEach(s => {
                s.classList.toggle('selected', s.dataset.color === color);
            });
        }

        grid.addEventListener('click', (e) => {
            const swatch = e.target.closest('.color-swatch');
            if (swatch) applyColor(swatch.dataset.color);
        });

        if (hexInput) {
            hexInput.addEventListener('input', () => {
                let val = hexInput.value.trim();
                if (!val.startsWith('#')) val = '#' + val;
                if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                    applyColor(val);
                }
            });
        }
    }

    // -- Settings Events --
    function bindSettingsEvents() {
        const fontSelect = document.getElementById('settings-font-family');
        const sizeSlider = document.getElementById('settings-font-size');
        const sizeValue = document.getElementById('font-size-value');

        if (fontSelect) {
            fontSelect.addEventListener('change', () => {
                const val = fontSelect.value;
                document.documentElement.style.setProperty('--font-mono', val + ", 'Fira Code', monospace");
                localStorage.setItem('cmdvault_font_family', val);
            });
        }

        if (sizeSlider) {
            sizeSlider.addEventListener('input', () => {
                const val = sizeSlider.value;
                if (sizeValue) sizeValue.textContent = val + 'px';
                document.documentElement.style.fontSize = val + 'px';
                localStorage.setItem('cmdvault_font_size', val);
            });
        }
    }

    // -- Apply saved theme on load --
    function applyThemePrefs() {
        const savedFont = localStorage.getItem('cmdvault_font_family');
        const savedSize = localStorage.getItem('cmdvault_font_size');
        if (savedFont) {
            document.documentElement.style.setProperty('--font-mono', savedFont + ", 'Fira Code', monospace");
        }
        if (savedSize) {
            document.documentElement.style.fontSize = savedSize + 'px';
        }
    }

    // ============ Center HUD Watcher ============
    let hudTimeout;

    function showHUD(commandObj) {
        const existing = document.getElementById('live-hud');
        if (existing) existing.remove();
        clearTimeout(hudTimeout);

        const hud = document.createElement('div');
        hud.id = 'live-hud';
        hud.className = 'hud-watcher show';

        const truncCmd = commandObj.command.length > 60 ? commandObj.command.slice(0, 57) + '...' : commandObj.command;

        hud.innerHTML = `
            <div class="hud-icon">✓</div>
            <div class="hud-title">${escapeHtml(commandObj.title)}</div>
            <div class="hud-command">> ${escapeHtml(truncCmd)}</div>
            <div class="hud-keybind-label">${I18n.t('copied_via_keybind')} [${escapeHtml(commandObj.keybind)}]</div>
            <div class="hud-progress"></div>
        `;

        document.body.appendChild(hud);

        hudTimeout = setTimeout(() => {
            hud.classList.replace('show', 'hide');
            setTimeout(() => hud.remove(), 400);
        }, 5000);
    }

    // ============ Keybind Recorder ============
    function bindKeybindRecorder(editingCmdId = null) {
        const input = document.getElementById('modal-cmd-keybind');
        const clearBtn = document.getElementById('keybind-clear');
        const conflictMsg = document.getElementById('keybind-conflict-msg');
        if (!input) return;

        input.addEventListener('focus', () => {
            input.classList.add('recording');
            input.placeholder = I18n.t('keybind_recording');
        });

        input.addEventListener('blur', () => {
            input.classList.remove('recording');
            input.placeholder = I18n.t('keybind_placeholder');
        });

        input.addEventListener('keydown', (e) => {
            e.preventDefault();
            e.stopPropagation();

            // Ignore lone modifier keys
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

            const parts = [];
            if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
            if (e.shiftKey) parts.push('Shift');
            if (e.altKey) parts.push('Alt');
            parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);

            const combo = parts.join('+');
            input.value = combo;
            clearBtn.style.display = 'block';

            // Check conflict
            const conflict = Commands.isKeybindTaken(combo, editingCmdId);
            if (conflict) {
                input.classList.add('conflict');
                conflictMsg.style.display = 'block';
                conflictMsg.textContent = I18n.t('keybind_conflict');
            } else {
                input.classList.remove('conflict');
                conflictMsg.style.display = 'none';
            }

            input.blur();
        });

        clearBtn?.addEventListener('click', () => {
            input.value = '';
            clearBtn.style.display = 'none';
            input.classList.remove('conflict');
            conflictMsg.style.display = 'none';
        });
    }

    return {
        renderPinnedCommands,
        renderCommandCards,
        renderSidebar,
        openModal,
        closeModal,
        showToast,
        showHUD,
        openCommandModal,
        openAddCategoryModal,
        openAddFolderModal,
        openRenameTagModal,
        openSettingsModal,
        getModalTags,
        applyThemePrefs
    };
})();
