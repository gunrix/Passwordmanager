const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    auth: {
        checkStatus: () => ipcRenderer.invoke('auth:check-status'),
        setup: (password) => ipcRenderer.invoke('auth:setup', password),
        login: (password) => ipcRenderer.invoke('auth:login', password),
        logout: () => ipcRenderer.invoke('auth:logout'),
        setup2FA: () => ipcRenderer.invoke('auth:2fa-setup'),
        enable2FA: (data) => ipcRenderer.invoke('auth:2fa-enable', data),
        verify2FA: (token) => ipcRenderer.invoke('auth:2fa-verify', token),
        checkBreach: (password) => ipcRenderer.invoke('auth:check-breach', password),
        checkEmailBreach: (email) => ipcRenderer.invoke('auth:check-email-breach', email),
        verifyPassword: (password) => ipcRenderer.invoke('auth:verify-password', password)
    },
    vault: {
        saveItem: (item) => ipcRenderer.invoke('vault:save-item', item),
        getAll: () => ipcRenderer.invoke('vault:get-all'),
        deleteItem: (id) => ipcRenderer.invoke('vault:delete-item', id),
        restore: (id) => ipcRenderer.invoke('vault:restore-item', id),
        permanentDelete: (id) => ipcRenderer.invoke('vault:permanent-delete', id),
        emptyTrash: () => ipcRenderer.invoke('vault:empty-trash'),
        getHistory: (id) => ipcRenderer.invoke('vault:get-history', id),
        saveAttachment: (data) => ipcRenderer.invoke('vault:save-attachment', data),
        getAttachments: (itemId) => ipcRenderer.invoke('vault:get-attachments', itemId),
        getAttachmentContent: (id) => ipcRenderer.invoke('vault:get-attachment-content', id),
        deleteAttachment: (id) => ipcRenderer.invoke('vault:delete-attachment', id),
        import: (items) => ipcRenderer.invoke('vault:import', items),
        export: () => ipcRenderer.invoke('vault:export')
    },
    folders: {
        getAll: () => ipcRenderer.invoke('folders:get-all'),
        save: (folder) => ipcRenderer.invoke('folders:save', folder),
        delete: (id) => ipcRenderer.invoke('folders:delete', id)
    },
    settings: {
        get: (key) => ipcRenderer.invoke('settings:get', key),
        set: (key, value) => ipcRenderer.invoke('settings:set', { key, value })
    },
    utils: {
        getTOTP: (secret) => ipcRenderer.invoke('utils:get-totp', secret),
        getFavicon: (domain) => ipcRenderer.invoke('utils:get-favicon', domain)
    },
    tags: {
        getAll: () => ipcRenderer.invoke('tags:get-all'),
        create: (tag) => ipcRenderer.invoke('tags:create', tag),
        delete: (id) => ipcRenderer.invoke('tags:delete', id),
        setItemTags: (itemId, tagIds) => ipcRenderer.invoke('tags:set-item-tags', { itemId, tagIds })
    },
    legacy: {
        getStatus: () => ipcRenderer.invoke('legacy:get-status'),
        startRequest: (info) => ipcRenderer.invoke('legacy:start-request', info),
        denyRequest: (id) => ipcRenderer.invoke('legacy:deny-request', id),
        setup: ({ contact, delay }) => ipcRenderer.invoke('legacy:setup', { contact, delay })
    }
});
