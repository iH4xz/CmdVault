/**
 * CmdVault — Commands Module
 * CRUD logic for commands, categories, tags, and folders
 */

const Commands = (() => {
    let data = null;

    function generateId() {
        return 'cmd_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
    }

    function setData(d) {
        data = d;
        if (!data.commands)   data.commands = [];
        if (!data.categories) data.categories = [];
        if (!data.folders)    data.folders = [];
    }

    function getData() {
        return data;
    }

    // ============ Commands ============
    function addCommand({ title, command, description = '', category = '', tags = [], folder = '', pinned = false, keybind = '' }) {
        const cmd = {
            id: generateId(),
            title: title.trim(),
            command: command.trim(),
            description: description.trim(),
            category,
            tags: tags.map(t => t.trim()).filter(Boolean),
            folder,
            pinned,
            keybind: keybind.trim(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        data.commands.unshift(cmd);
        return cmd;
    }

    function editCommand(id, updates) {
        const idx = data.commands.findIndex(c => c.id === id);
        if (idx === -1) return null;
        
        const cmd = data.commands[idx];
        if (updates.title !== undefined)       cmd.title = updates.title.trim();
        if (updates.command !== undefined)      cmd.command = updates.command.trim();
        if (updates.description !== undefined)  cmd.description = updates.description.trim();
        if (updates.category !== undefined)     cmd.category = updates.category;
        if (updates.tags !== undefined)         cmd.tags = updates.tags.map(t => t.trim()).filter(Boolean);
        if (updates.folder !== undefined)       cmd.folder = updates.folder;
        if (updates.pinned !== undefined)       cmd.pinned = updates.pinned;
        if (updates.keybind !== undefined)      cmd.keybind = updates.keybind.trim();
        cmd.updatedAt = new Date().toISOString();
        
        return cmd;
    }

    function deleteCommand(id) {
        const idx = data.commands.findIndex(c => c.id === id);
        if (idx === -1) return false;
        data.commands.splice(idx, 1);
        return true;
    }

    function togglePin(id) {
        const cmd = data.commands.find(c => c.id === id);
        if (!cmd) return null;
        cmd.pinned = !cmd.pinned;
        cmd.updatedAt = new Date().toISOString();
        return cmd;
    }

    function getCommand(id) {
        return data.commands.find(c => c.id === id) || null;
    }

    function getPinnedCommands() {
        return data.commands.filter(c => c.pinned);
    }

    function getRecentCommands(limit = 10) {
        return [...data.commands]
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
            .slice(0, limit);
    }

    // ============ Keybind Lookup ============
    function getCommandByKeybind(combo) {
        return data.commands.find(c => c.keybind && c.keybind === combo) || null;
    }

    function filterByKeybind() {
        return data.commands.filter(c => c.keybind && c.keybind.trim() !== '');
    }

    function isKeybindTaken(combo, excludeId = null) {
        return data.commands.some(c => c.keybind === combo && c.id !== excludeId);
    }

    // ============ Filtering ============
    function filterByCategory(categoryId) {
        if (!categoryId) return data.commands.filter(c => !c.category);
        return data.commands.filter(c => c.category === categoryId);
    }

    function filterByFolder(folderId) {
        if (!folderId) return data.commands.filter(c => !c.folder);
        return data.commands.filter(c => c.folder === folderId);
    }

    function filterByTag(tag) {
        return data.commands.filter(c => c.tags.includes(tag));
    }

    function search(query) {
        const q = query.toLowerCase().trim();
        if (!q) return data.commands;
        return data.commands.filter(c =>
            c.title.toLowerCase().includes(q) ||
            c.command.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q) ||
            c.tags.some(t => t.toLowerCase().includes(q))
        );
    }

    // ============ Categories ============
    const TAG_COLORS = ['cyan', 'magenta', 'lime', 'amber', 'violet', 'blue'];
    const PRESET_COLORS = [
        '#00e5ff', '#ff2d75', '#39ff14', '#ffab00', '#b388ff', '#448aff',
        '#ff6b6b', '#51cf66', '#ffd43b', '#cc5de8', '#20c997', '#ff922b',
        '#339af0', '#e64980', '#94d82d', '#f06595'
    ];

    function addCategory(name, color) {
        const id = 'cat_' + Date.now().toString(36);
        const cat = { id, name: name.trim(), color: color || PRESET_COLORS[data.categories.length % PRESET_COLORS.length] };
        data.categories.push(cat);
        return cat;
    }

    function editCategory(id, name, color) {
        const cat = data.categories.find(c => c.id === id);
        if (!cat) return null;
        if (name !== undefined) cat.name = name.trim();
        if (color !== undefined) cat.color = color;
        return cat;
    }

    function deleteCategory(id) {
        const idx = data.categories.findIndex(c => c.id === id);
        if (idx === -1) return false;
        data.categories.splice(idx, 1);
        data.commands.forEach(c => {
            if (c.category === id) c.category = '';
        });
        return true;
    }

    function getCategories() {
        return data.categories;
    }

    function getCategoryById(id) {
        return data.categories.find(c => c.id === id) || null;
    }

    function getCategoryCommandCount(catId) {
        return data.commands.filter(c => c.category === catId).length;
    }

    // ============ Folders ============
    function addFolder(name) {
        const id = 'fld_' + Date.now().toString(36);
        const folder = { id, name: name.trim() };
        data.folders.push(folder);
        return folder;
    }

    function editFolder(id, name) {
        const folder = data.folders.find(f => f.id === id);
        if (!folder) return null;
        if (name !== undefined) folder.name = name.trim();
        return folder;
    }

    function deleteFolder(id) {
        const idx = data.folders.findIndex(f => f.id === id);
        if (idx === -1) return false;
        data.folders.splice(idx, 1);
        data.commands.forEach(c => {
            if (c.folder === id) c.folder = '';
        });
        return true;
    }

    function getFolders() {
        return data.folders;
    }

    function getFolderById(id) {
        return data.folders.find(f => f.id === id) || null;
    }

    function getFolderCommandCount(folderId) {
        return data.commands.filter(c => c.folder === folderId).length;
    }

    // ============ Tags ============
    function getAllTags() {
        const tagMap = {};
        data.commands.forEach(c => {
            c.tags.forEach(tag => {
                tagMap[tag] = (tagMap[tag] || 0) + 1;
            });
        });
        return Object.entries(tagMap)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    }

    function deleteTag(tagName) {
        let count = 0;
        data.commands.forEach(c => {
            const idx = c.tags.indexOf(tagName);
            if (idx !== -1) {
                c.tags.splice(idx, 1);
                count++;
            }
        });
        return count;
    }

    function renameTag(oldName, newName) {
        let count = 0;
        const trimmed = newName.trim();
        if (!trimmed) return 0;
        data.commands.forEach(c => {
            const idx = c.tags.indexOf(oldName);
            if (idx !== -1) {
                c.tags[idx] = trimmed;
                count++;
            }
        });
        return count;
    }

    return {
        setData, getData, generateId,
        addCommand, editCommand, deleteCommand, togglePin, getCommand,
        getPinnedCommands, getRecentCommands,
        getCommandByKeybind, filterByKeybind, isKeybindTaken,
        filterByCategory, filterByFolder, filterByTag, search,
        addCategory, editCategory, deleteCategory, getCategories, getCategoryById, getCategoryCommandCount,
        addFolder, editFolder, deleteFolder, getFolders, getFolderById, getFolderCommandCount,
        getAllTags, deleteTag, renameTag, TAG_COLORS, PRESET_COLORS
    };
})();
