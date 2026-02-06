import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from '../components/Toast';

const AppContext = createContext();

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
    const toast = useToast();
    const [items, setItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [lockedType, setLockedType] = useState(null);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    const [folders, setFolders] = useState([]);
    const [activeFolderId, setActiveFolderId] = useState(null);

    const [tags, setTags] = useState([]);
    const [activeTagId, setActiveTagId] = useState(null);

    const [isTravelMode, setIsTravelMode] = useState(false);
    const [pendingLegacyRequest, setPendingLegacyRequest] = useState(null);

    const logout = useCallback(async () => {
        if (window.api && window.api.auth) {
            await window.api.auth.logout();
        }
        setIsAuthenticated(false);
    }, []);

    const refreshVault = useCallback(async () => {
        if (!window.api) return;
        setIsLoading(true);
        try {
            const [vaultData, folderData, tagData] = await Promise.all([
                window.api.vault.getAll(),
                window.api.folders.getAll(),
                window.api.tags.getAll()
            ]);
            setItems(vaultData);
            setFolders(folderData);
            setTags(tagData);

            try {
                const legacyStatus = await window.api.legacy.getStatus();
                setPendingLegacyRequest(legacyStatus?.request || null);
            } catch (e) {
                console.warn("Legacy status check failed (non-critical):", e);
            }

            try {
                const travelModeSetting = await window.api.settings.get('travel_mode');
                setIsTravelMode(travelModeSetting === 'true');
            } catch (e) {
                console.warn("Travel mode check failed (non-critical):", e);
            }

        } catch (err) {
            console.error("Critical vault load failure:", err);
            setError(err.message);
            toast.error("Database connection error");
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        if (isAuthenticated) {
            refreshVault();
        }
    }, [isAuthenticated, refreshVault]);

    useEffect(() => {
        if (!isAuthenticated) return;

        let lockTimer;
        const INACTIVITY_LIMIT = 5 * 60 * 1000;

        const resetTimer = () => {
            if (lockTimer) clearTimeout(lockTimer);
            lockTimer = setTimeout(() => {
                logout();
                toast.info("Vault locked due to inactivity");
            }, INACTIVITY_LIMIT);
        };

        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        events.forEach(name => document.addEventListener(name, resetTimer));

        resetTimer();

        return () => {
            if (lockTimer) clearTimeout(lockTimer);
            events.forEach(name => document.removeEventListener(name, resetTimer));
        };
    }, [isAuthenticated, logout, toast]);

    const saveItem = async (itemData) => {
        try {
            const result = await window.api.vault.saveItem(itemData);
            await refreshVault();
            toast.success("Item saved successfully");
            return result.id;
        } catch (err) {
            console.error("Save item failed:", err);
            toast.error("Failed to save item: " + err.message);
            return false;
        }
    };

    const deleteItem = async (id) => {
        try {
            await window.api.vault.deleteItem(id);

            if (editingItem && editingItem.id === id) {
                setEditingItem(null);
                setIsModalOpen(false);
            }

            await refreshVault();
            toast.success("Item moved to trash");
            return true;
        } catch (err) {
            console.error("Delete item failed:", err);
            toast.error("Failed to delete item: " + err.message);
            return false;
        }
    };

    const saveFolder = async (folder) => {
        try {
            await window.api.folders.save(folder);
            await refreshVault();
            return true;
        } catch (err) {
            console.error("Save folder failed:", err);
            toast.error("Failed to save folder");
            return false;
        }
    };

    const deleteFolder = async (id) => {
        try {
            if (!confirm("Are you sure? Items in this folder will be moved to Root.")) return;
            await window.api.folders.delete(id);
            if (activeFolderId === id) setActiveFolderId(null);
            await refreshVault();
            toast.success("Folder deleted successfully");
            return true;
        } catch (err) {
            console.error("Delete folder failed:", err);
            toast.error("Failed to delete folder: " + err.message);
            return false;
        }
    };

    const createTag = async (name, color) => {
        try {
            await window.api.tags.create({ name, color });
            await refreshVault();
            toast.success("Tag created");
            return true;
        } catch (err) {
            console.error("Create tag failed:", err);
            toast.error(err.message);
            return false;
        }
    };

    const deleteTag = async (id) => {
        try {
            if (!confirm("Delete this tag?")) return;
            await window.api.tags.delete(id);
            if (activeTagId === id) setActiveTagId(null);
            await refreshVault();
            toast.success("Tag deleted");
            return true;
        } catch (err) {
            console.error("Delete tag failed:", err);
            toast.error("Failed to delete tag");
            return false;
        }
    };

    const setItemTags = async (itemId, tagIds) => {
        try {
            await window.api.tags.setItemTags(itemId, tagIds);
            await refreshVault();
            return true;
        } catch (err) {
            console.error("Set item tags failed:", err);
            return false;
        }
    };

    const restoreItem = async (id) => {
        try {
            await window.api.vault.restore(id);
            await refreshVault();
            toast.success("Item restored");
            return true;
        } catch (err) {
            console.error("Restore failed:", err);
            toast.error("Failed to restore item");
            return false;
        }
    };

    const permanentDeleteItem = async (id) => {
        try {
            await window.api.vault.permanentDelete(id);
            await refreshVault();
            toast.success("Item permanently deleted");
            return true;
        } catch (err) {
            console.error("Permanent delete failed:", err);
            toast.error("Failed to delete item");
            return false;
        }
    };

    const emptyTrash = async () => {
        try {
            await window.api.vault.emptyTrash();
            await refreshVault();
            toast.success("Recycle bin emptied");
            return true;
        } catch (err) {
            console.error("Empty trash failed:", err);
            toast.error("Failed to empty trash");
            return false;
        }
    };

    const toggleTravelMode = async () => {
        const newValue = !isTravelMode;
        try {
            await window.api.settings.set('travel_mode', String(newValue));
            await refreshVault();
            toast.success(newValue ? "Travel Mode Enabled" : "Travel Mode Disabled");
            return true;
        } catch (err) {
            console.error("Toggle travel mode failed:", err);
            return false;
        }
    };

    const addItem = (data) => saveItem(data);
    const updateItem = (data) => saveItem(data);

    const [initialTab, setInitialTab] = useState('details');

    const openModal = (item = null, tab = 'details', lockType = null) => {
        setEditingItem(item);
        setInitialTab(tab);
        setLockedType(lockType);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setEditingItem(null);
        setLockedType(null);
        setIsModalOpen(false);
    };

    const value = {
        items,
        isLoading,
        error,
        isAuthenticated,
        setIsAuthenticated,
        logout,
        isModalOpen,
        openModal,
        closeModal,
        editingItem,
        lockedType,
        initialTab,
        refreshVault,
        saveItem,
        addItem,
        updateItem,
        deleteItem,
        restoreItem,
        permanentDeleteItem,
        emptyTrash,
        folders,
        saveFolder,
        deleteFolder,
        activeFolderId,
        setActiveFolderId,
        tags,
        activeTagId,
        setActiveTagId,
        createTag,
        deleteTag,
        setItemTags,
        isTravelMode,
        toggleTravelMode,
        pendingLegacyRequest
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
};
