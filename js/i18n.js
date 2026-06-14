/**
 * CmdVault — Internationalization (EN / AR)
 */

const I18n = (() => {
    const dictionaries = {
        en: {
            // Header
            'search_placeholder': 'Search commands... (Ctrl+K)',
            'settings': 'Settings',
            
            // Sidebar
            'all_commands': 'All Commands',
            'pinned': 'Pinned',
            'recent': 'Recent',
            'folders': 'Folders',
            'categories': 'Categories',
            'tags': 'Tags',
            'uncategorized': 'Uncategorized',
            'no_folder': 'No Folder',

            // Dashboard
            'pinned_commands': '⚡ Pinned Commands',
            'all_commands_title': '📦 All Commands',
            'empty_pinned': 'No pinned commands yet',
            'empty_pinned_desc': 'Pin your most-used commands for quick access',
            'empty_commands': 'No commands yet',
            'empty_commands_desc': 'Click the + button to add your first command',
            'empty_search': 'No commands match your search',

            // Command Card
            'copy': 'Copy',
            'copied': 'Copied!',
            'edit': 'Edit',
            'delete': 'Delete',
            'pin': 'Pin',
            'unpin': 'Unpin',
            'created': 'Created',

            // Modal — Add/Edit Command
            'add_command': 'Add Command',
            'edit_command': 'Edit Command',
            'command_name': 'Command Name',
            'command_name_placeholder': 'e.g., Deploy to Production',
            'command_text': 'Command',
            'command_text_placeholder': 'e.g., docker compose up -d --build',
            'description': 'Description',
            'description_placeholder': 'Optional description...',
            'category': 'Category',
            'select_category': '— Select Category —',
            'new_category': '+ New Category',
            'folder': 'Folder',
            'select_folder': '— Select Folder —',
            'new_folder': '+ New Folder',
            'tags_label': 'Tags',
            'tags_placeholder': 'Type and press Enter...',
            'pin_command': 'Pin to Dashboard',
            'save': 'Save',
            'cancel': 'Cancel',
            'create': 'Create',
            'delete_confirm': 'Are you sure you want to delete this command?',
            'expand': 'Expand',
            'collapse': 'Collapse',
            'new_category_name': 'New category name...',
            'new_folder_name': 'New folder name...',

            // Modal — Settings
            'settings_title': '⚙ Settings',
            'storage_type': 'Storage Type',
            'storage_browser': 'Browser Storage',
            'storage_browser_desc': 'Data stays in your browser (localStorage)',
            'storage_json': 'JSON File',
            'storage_json_desc': 'Save to local .json file via PHP backend',
            'storage_wordpress': 'WordPress API',
            'storage_wordpress_desc': 'Sync with a WordPress site via plugin',
            'data_directory': 'Data Directory',
            'data_directory_placeholder': '/path/to/your/directory',
            'set_directory': 'Set Directory',
            'export_data': 'Export Data',
            'import_data': 'Import Data',
            'language': 'Language',

            // Settings — Appearance
            'appearance': 'Appearance',
            'font_family': 'Font Family',
            'font_size': 'Font Size',
            
            // Modal — WordPress Connect
            'wp_connect_title': '🔗 Connect to WordPress',
            'wp_url': 'WordPress URL',
            'wp_url_placeholder': 'https://your-site.com',
            'wp_username': 'Username',
            'wp_password': 'Password',
            'wp_remember': 'Remember for',
            'wp_2weeks': '2 Weeks',
            'wp_1month': '1 Month',
            'wp_connect': 'Connect',
            'wp_disconnect': 'Disconnect',
            'wp_connected_as': 'Connected as',
            'wp_expires': 'Session expires',
            'wp_not_activated': 'Plugin not activated or URL is incorrect. Make sure the CmdVault API plugin is installed and activated on your WordPress site.',
            'wp_rest_disabled': 'WordPress REST API is not reachable. Check your site URL and permalink settings.',
            'wp_network_error': 'Cannot connect to the server. Check the URL and your network.',

            // Keybind
            'keybind': 'Keybind',
            'keybind_placeholder': 'Click and press keys...',
            'keybind_conflict': 'This keybind is already assigned to another command.',
            'keybind_recording': 'Recording... press your combo',
            'keybinds': 'Keybinds',
            'hud_copied': 'Copied!',
            'copied_via_keybind': 'Copied via',

            // Storage
            'storage_synced': 'Synced',
            'storage_local': 'Local',
            'storage_migrating': 'Migrating data...',
            'toast_migrated': 'Data migrated successfully',

            // Modal — Add/Edit Category/Folder
            'add_category': 'Add Category',
            'edit_category': 'Edit Category',
            'add_folder': 'Add Folder',
            'edit_folder': 'Edit Folder',
            'name': 'Name',
            'name_placeholder': 'Enter name...',
            'color': 'Color',
            'hex_color': 'HEX Color',
            'add': 'Add',
            'delete_category_confirm': 'Delete this category? Commands will become uncategorized.',
            'delete_folder_confirm': 'Delete this folder? Commands will be moved out.',
            'delete_tag_confirm': 'Remove this tag from all commands?',
            'rename_tag': 'Rename Tag',
            'rename_tag_placeholder': 'New tag name...',

            // Toasts
            'toast_saved': 'Command saved successfully',
            'toast_deleted': 'Command deleted',
            'toast_copied': 'Command copied to clipboard',
            'toast_exported': 'Data exported',
            'toast_imported': 'Data imported successfully',
            'toast_dir_set': 'Storage directory updated',
            'toast_wp_connected': 'Connected to WordPress',
            'toast_wp_disconnected': 'Disconnected from WordPress',
            'toast_error': 'An error occurred',
            'toast_storage_changed': 'Storage type changed',
            'toast_category_saved': 'Category saved',
            'toast_category_deleted': 'Category deleted',
            'toast_folder_saved': 'Folder saved',
            'toast_folder_deleted': 'Folder deleted',
            'toast_tag_deleted': 'Tag removed from all commands',
            'toast_tag_renamed': 'Tag renamed'
        },

        ar: {
            // Header
            'search_placeholder': 'بحث في الأوامر... (Ctrl+K)',
            'settings': 'الإعدادات',
            
            // Sidebar
            'all_commands': 'جميع الأوامر',
            'pinned': 'المثبتة',
            'recent': 'الأخيرة',
            'folders': 'المجلدات',
            'categories': 'التصنيفات',
            'tags': 'الوسوم',
            'uncategorized': 'بدون تصنيف',
            'no_folder': 'بدون مجلد',

            // Dashboard
            'pinned_commands': '⚡ الأوامر المثبتة',
            'all_commands_title': '📦 جميع الأوامر',
            'empty_pinned': 'لا توجد أوامر مثبتة',
            'empty_pinned_desc': 'ثبّت أوامرك الأكثر استخداماً للوصول السريع',
            'empty_commands': 'لا توجد أوامر',
            'empty_commands_desc': 'اضغط على زر + لإضافة أول أمر',
            'empty_search': 'لا توجد أوامر مطابقة للبحث',

            // Command Card
            'copy': 'نسخ',
            'copied': 'تم النسخ!',
            'edit': 'تعديل',
            'delete': 'حذف',
            'pin': 'تثبيت',
            'unpin': 'إلغاء التثبيت',
            'created': 'تاريخ الإنشاء',

            // Modal — Add/Edit Command
            'add_command': 'إضافة أمر',
            'edit_command': 'تعديل الأمر',
            'command_name': 'اسم الأمر',
            'command_name_placeholder': 'مثال: نشر إلى الإنتاج',
            'command_text': 'الأمر',
            'command_text_placeholder': 'مثال: docker compose up -d --build',
            'description': 'الوصف',
            'description_placeholder': 'وصف اختياري...',
            'category': 'التصنيف',
            'select_category': '— اختر تصنيف —',
            'new_category': '+ تصنيف جديد',
            'folder': 'المجلد',
            'select_folder': '— اختر مجلد —',
            'new_folder': '+ مجلد جديد',
            'tags_label': 'الوسوم',
            'tags_placeholder': 'اكتب واضغط Enter...',
            'pin_command': 'تثبيت في لوحة التحكم',
            'save': 'حفظ',
            'cancel': 'إلغاء',
            'create': 'إنشاء',
            'delete_confirm': 'هل أنت متأكد من حذف هذا الأمر؟',
            'expand': 'توسيع',
            'collapse': 'تصغير',
            'new_category_name': 'اسم التصنيف الجديد...',
            'new_folder_name': 'اسم المجلد الجديد...',

            // Modal — Settings
            'settings_title': '⚙ الإعدادات',
            'storage_type': 'نوع التخزين',
            'storage_browser': 'تخزين المتصفح',
            'storage_browser_desc': 'البيانات تبقى في المتصفح (localStorage)',
            'storage_json': 'ملف JSON',
            'storage_json_desc': 'حفظ في ملف .json محلي عبر PHP',
            'storage_wordpress': 'واجهة ووردبريس',
            'storage_wordpress_desc': 'مزامنة مع موقع ووردبريس عبر إضافة',
            'data_directory': 'مجلد البيانات',
            'data_directory_placeholder': '/المسار/إلى/المجلد',
            'set_directory': 'تعيين المجلد',
            'export_data': 'تصدير البيانات',
            'import_data': 'استيراد البيانات',
            'language': 'اللغة',

            // Settings — Appearance
            'appearance': 'المظهر',
            'font_family': 'نوع الخط',
            'font_size': 'حجم الخط',

            // Modal — WordPress Connect
            'wp_connect_title': '🔗 الاتصال بووردبريس',
            'wp_url': 'رابط ووردبريس',
            'wp_url_placeholder': 'https://موقعك.com',
            'wp_username': 'اسم المستخدم',
            'wp_password': 'كلمة المرور',
            'wp_remember': 'تذكّر لمدة',
            'wp_2weeks': 'أسبوعين',
            'wp_1month': 'شهر واحد',
            'wp_connect': 'اتصال',
            'wp_disconnect': 'قطع الاتصال',
            'wp_connected_as': 'متصل بحساب',
            'wp_expires': 'تنتهي الجلسة',
            'wp_not_activated': 'الإضافة غير مفعّلة أو الرابط غير صحيح. تأكد من تثبيت وتفعيل إضافة CmdVault API على موقع ووردبريس.',
            'wp_rest_disabled': 'واجهة REST غير متاحة. تحقق من الرابط وإعدادات الروابط الدائمة.',
            'wp_network_error': 'لا يمكن الاتصال بالخادم. تحقق من الرابط والشبكة.',

            // Keybind
            'keybind': 'اختصار لوحة المفاتيح',
            'keybind_placeholder': 'انقر واضغط على المفاتيح...',
            'keybind_conflict': 'هذا الاختصار مستخدم بالفعل في أمر آخر.',
            'keybind_recording': 'جاري التسجيل... اضغط الاختصار',
            'keybinds': 'الاختصارات',
            'hud_copied': 'تم النسخ!',
            'copied_via_keybind': 'تم النسخ عبر',

            // Storage
            'storage_synced': 'متزامن',
            'storage_local': 'محلي',
            'storage_migrating': 'جاري نقل البيانات...',
            'toast_migrated': 'تم نقل البيانات بنجاح',

            // Modal — Add/Edit Category/Folder
            'add_category': 'إضافة تصنيف',
            'edit_category': 'تعديل التصنيف',
            'add_folder': 'إضافة مجلد',
            'edit_folder': 'تعديل المجلد',
            'name': 'الاسم',
            'name_placeholder': 'أدخل الاسم...',
            'color': 'اللون',
            'hex_color': 'لون HEX',
            'add': 'إضافة',
            'delete_category_confirm': 'حذف هذا التصنيف؟ ستصبح الأوامر بدون تصنيف.',
            'delete_folder_confirm': 'حذف هذا المجلد؟ ستتم إزالة الأوامر منه.',
            'delete_tag_confirm': 'إزالة هذا الوسم من جميع الأوامر؟',
            'rename_tag': 'إعادة تسمية الوسم',
            'rename_tag_placeholder': 'الاسم الجديد للوسم...',

            // Toasts
            'toast_saved': 'تم حفظ الأمر بنجاح',
            'toast_deleted': 'تم حذف الأمر',
            'toast_copied': 'تم نسخ الأمر إلى الحافظة',
            'toast_exported': 'تم تصدير البيانات',
            'toast_imported': 'تم استيراد البيانات بنجاح',
            'toast_dir_set': 'تم تحديث مجلد التخزين',
            'toast_wp_connected': 'تم الاتصال بووردبريس',
            'toast_wp_disconnected': 'تم قطع الاتصال عن ووردبريس',
            'toast_error': 'حدث خطأ',
            'toast_storage_changed': 'تم تغيير نوع التخزين',
            'toast_category_saved': 'تم حفظ التصنيف',
            'toast_category_deleted': 'تم حذف التصنيف',
            'toast_folder_saved': 'تم حفظ المجلد',
            'toast_folder_deleted': 'تم حذف المجلد',
            'toast_tag_deleted': 'تمت إزالة الوسم من جميع الأوامر',
            'toast_tag_renamed': 'تمت إعادة تسمية الوسم'
        }
    };

    let currentLang = 'en';

    function t(key) {
        const dict = dictionaries[currentLang] || dictionaries['en'];
        return dict[key] || dictionaries['en'][key] || key;
    }

    function setLang(lang) {
        if (!dictionaries[lang]) return;
        currentLang = lang;

        // Set direction
        const html = document.documentElement;
        if (lang === 'ar') {
            html.setAttribute('dir', 'rtl');
            html.setAttribute('lang', 'ar');
        } else {
            html.setAttribute('dir', 'ltr');
            html.setAttribute('lang', 'en');
        }

        // Update all i18n elements
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            el.textContent = t(key);
        });

        // Update placeholders
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            el.setAttribute('placeholder', t(key));
        });

        // Update lang toggle buttons
        document.querySelectorAll('.lang-toggle button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });

        // Store preference
        localStorage.setItem('cmdvault_lang', lang);
    }

    function getLang() {
        return currentLang;
    }

    function init() {
        const saved = localStorage.getItem('cmdvault_lang');
        if (saved && dictionaries[saved]) {
            currentLang = saved;
        }
        setLang(currentLang);
    }

    return { t, setLang, getLang, init };
})();
