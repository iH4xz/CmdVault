/**
 * CmdVault — Clipboard Helper
 */

const Clipboard = (() => {
    async function copy(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
            // Fallback
            return fallbackCopy(text);
        } catch (e) {
            return fallbackCopy(text);
        }
    }

    function fallbackCopy(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        let success = false;
        try {
            success = document.execCommand('copy');
        } catch (e) {
            success = false;
        }
        document.body.removeChild(textarea);
        return success;
    }

    function flashElement(el) {
        el.classList.remove('copy-flash', 'pulse-ring');
        void el.offsetWidth; // trigger reflow
        el.classList.add('copy-flash', 'pulse-ring');
        setTimeout(() => {
            el.classList.remove('copy-flash', 'pulse-ring');
        }, 700);
    }

    return { copy, flashElement };
})();
