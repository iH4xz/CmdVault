<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="CmdVault — Store, organize, and quick-copy your command lines. Dark-mode, coder-aesthetic command manager.">
    <title>CmdVault — Command Line Vault</title>

    <!-- Stylesheets -->
    <link rel="stylesheet" href="css/main.css">
    <link rel="stylesheet" href="css/components.css">
    <link rel="stylesheet" href="css/animations.css">

    <!-- Favicon -->
    <link rel="icon" type="image/svg+xml" href="assets/img/cmdvault-logo.svg">
    <link rel="apple-touch-icon" sizes="180x180" href="assets/img/cmdvault-logo-180.png">
</head>
<body class="grid-bg">

    <!-- Background Particles -->
    <div class="bg-particles">
        <div class="particle" style="left:5%;top:10%"></div>
        <div class="particle"></div>
        <div class="particle"></div>
        <div class="particle"></div>
        <div class="particle"></div>
        <div class="particle"></div>
        <div class="particle"></div>
        <div class="particle"></div>
    </div>

    <div class="app-layout">
        <!-- ============ SIDEBAR ============ -->
        <aside id="sidebar" class="sidebar">
            <div class="sidebar-header">
                <div class="sidebar-logo">
                    <div class="logo-icon"><img src="assets/img/cmdvault-logo.svg" alt="CmdVault Logo"></div>
                    <div class="logo-text neon-text">Cmd<span>Vault</span></div>
                </div>
            </div>

            <!-- Navigation -->
            <div class="sidebar-section">
                <ul class="sidebar-nav">
                    <li class="sidebar-nav-item active" data-filter="all">
                        <span class="nav-icon">📦</span>
                        <span data-i18n="all_commands">All Commands</span>
                    </li>
                    <li class="sidebar-nav-item" data-filter="pinned">
                        <span class="nav-icon">📌</span>
                        <span data-i18n="pinned">Pinned</span>
                    </li>
                    <li class="sidebar-nav-item" data-filter="recent">
                        <span class="nav-icon">🕐</span>
                        <span data-i18n="recent">Recent</span>
                    </li>
                    <li class="sidebar-nav-item" data-filter="keybinds">
                        <span class="nav-icon">⌨️</span>
                        <span data-i18n="keybinds">Keybinds</span>
                    </li>
                </ul>
            </div>

            <!-- Folders -->
            <div class="sidebar-section">
                <div class="sidebar-section-title collapsible" data-section="folders">
                    <span><span class="chevron">❯</span> <span data-i18n="folders">Folders</span></span>
                    <button class="add-btn" id="btn-add-folder" title="Add Folder">+</button>
                </div>
                <ul class="sidebar-nav sidebar-section-body" id="sidebar-folders">
                    <!-- Rendered dynamically -->
                </ul>
            </div>

            <!-- Categories -->
            <div class="sidebar-section">
                <div class="sidebar-section-title collapsible" data-section="categories">
                    <span><span class="chevron">❯</span> <span data-i18n="categories">Categories</span></span>
                    <button class="add-btn" id="btn-add-category" title="Add Category">+</button>
                </div>
                <ul class="sidebar-nav sidebar-section-body" id="sidebar-categories">
                    <!-- Rendered dynamically -->
                </ul>
            </div>

            <!-- Tags -->
            <div class="sidebar-section">
                <div class="sidebar-section-title collapsible" data-section="tags">
                    <span><span class="chevron">❯</span> <span data-i18n="tags">Tags</span></span>
                </div>
                <div class="sidebar-section-body" id="sidebar-tags" style="display:flex;flex-wrap:wrap;gap:var(--space-xs);padding:0 var(--space-md)">
                    <!-- Rendered dynamically -->
                </div>
            </div>

            <!-- Sidebar Footer -->
            <div class="sidebar-footer" id="sidebar-footer">
                <!-- Rendered dynamically by UI.renderStorageIndicator() -->
            </div>
        </aside>

        <!-- ============ MAIN CONTENT ============ -->
        <div class="main-content">
            <!-- Header -->
            <header class="app-header">
                <div class="header-left">
                    <button class="btn-icon" id="btn-sidebar-toggle" title="Toggle Sidebar">☰</button>
                    <button class="btn btn-primary" id="btn-add-command">
                        <span>+</span>
                        <span data-i18n="add_command">Add Command</span>
                    </button>
                </div>

                <div class="header-center">
                    <div class="search-bar search-wrapper">
                        <span class="search-icon">🔍</span>
                        <input type="text" id="search-input" 
                            data-i18n-placeholder="search_placeholder"
                            placeholder="Search commands..." 
                            autocomplete="off" spellcheck="false">
                        <div class="search-kbd-hint"><kbd>Ctrl</kbd><kbd>K</kbd></div>
                    </div>
                </div>

                <div class="header-right">
                    <!-- Language Toggle -->
                    <div class="lang-toggle">
                        <button data-lang="en" class="active">EN</button>
                        <button data-lang="ar">عربي</button>
                    </div>
                    <!-- Settings -->
                    <button class="btn-icon" id="btn-settings" title="Settings">⚙</button>
                </div>
            </header>

            <!-- Page Content -->
            <main class="page-content">
                <!-- Pinned Section -->
                <section id="pinned-section">
                    <div class="section-header">
                        <h2 data-i18n="pinned_commands">⚡ Pinned Commands</h2>
                    </div>
                    <div class="pinned-grid" id="pinned-grid">
                        <!-- Rendered dynamically -->
                    </div>
                </section>

                <!-- All Commands Section -->
                <section id="commands-section">
                    <div class="section-header">
                        <h2 data-i18n="all_commands_title">📦 All Commands</h2>
                        <span class="count-badge" id="commands-count">0</span>
                    </div>
                    <div class="commands-grid" id="commands-grid">
                        <!-- Rendered dynamically -->
                    </div>
                </section>
            </main>
        </div>
    </div>

    <!-- ============ MODAL OVERLAY ============ -->
    <div class="modal-overlay" id="modal-overlay">
        <div id="modal-content">
            <!-- Modal content injected dynamically -->
        </div>
    </div>

    <!-- ============ TOAST CONTAINER ============ -->
    <div class="toast-container" id="toast-container"></div>

    <!-- Scripts -->
    <script src="js/storage.js"></script>
    <script src="js/i18n.js"></script>
    <script src="js/commands.js"></script>
    <script src="js/clipboard.js"></script>
    <script src="js/ui.js"></script>
    <script src="js/app.js"></script>
</body>
</html>
