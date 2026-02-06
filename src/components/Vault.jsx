import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search, Plus, Filter, Shield, MoreVertical, Copy,
    Trash2, Edit2, Lock, CreditCard, Tag, AlertTriangle,
    Cpu, ExternalLink, History, Share2, Paperclip, ChevronRight,
    FolderInput, Globe, FileText, User
} from 'lucide-react';
import { useApp } from '../context/AppProvider';
import { analyzeVault } from '../utils/analyzeVault';

const ensureProtocol = (url) => {
    if (!url) return '';
    if (url.startsWith('https://') || url.startsWith('http://')) return url;
    return `https://${url}`;
};

const getFallbackIcon = (item) => {
    switch (item.type) {
        case 'login': return Lock;
        case 'card': return CreditCard;
        case 'note': return Tag;
        case 'identity':
            const idType = item.secure_data?.identity_type;
            if (idType === 'passport') return Globe;
            if (idType === 'drivers_license') return Shield;
            if (idType === 'ssn') return FileText;
            return User;
        case 'crypto': return Cpu;
        case 'file': return Paperclip;
        default: return Lock;
    }
};

const VaultItemIcon = ({ item }) => {
    const [iconSrc, setIconSrc] = useState(null);
    const IconComponent = getFallbackIcon(item);

    useEffect(() => {
        let mounted = true;
        const loadIcon = async () => {
            if (item.type === 'login' && item.secure_data?.url) {
                try {
                    const domain = new URL(ensureProtocol(item.secure_data.url)).hostname;
                    const dataUrl = await window.api.utils.getFavicon(domain);
                    if (mounted && dataUrl) {
                        setIconSrc(dataUrl);
                    }
                } catch (e) {
                }
            }
        };

        setIconSrc(null);
        loadIcon();

        return () => { mounted = false; };
    }, [item.secure_data?.url, item.type]);

    if (iconSrc) {
        return (
            <img
                src={iconSrc}
                alt={item.name}
                className="w-full h-full object-cover"
            />
        );
    }

    return <IconComponent size={20} />;
};

const Vault = ({ filterType, title = 'My Vault', description = 'Manage your secure credentials' }) => {
    const { items, isLoading, openModal, deleteItem, refreshVault, activeFolderId, activeTagId, folders } = useApp();
    const [searchTerm, setSearchTerm] = useState('');
    const [activeMenuId, setActiveMenuId] = useState(null);
    const fileInputRef = useRef(null);
    const [attachmentItemId, setAttachmentItemId] = useState(null);

    const [selectedIds, setSelectedIds] = useState(new Set());

    const health = useMemo(() => analyzeVault(items), [items]);

    const parseUTCTime = (dateStr) => {
        if (!dateStr) return null;
        let iso = dateStr;
        if (iso.includes(' ')) iso = iso.replace(' ', 'T');
        if (!iso.endsWith('Z') && !iso.includes('+')) iso += 'Z';
        const d = new Date(iso);
        return isNaN(d.getTime()) ? new Date(dateStr) : d;
    };

    const toggleSelection = (e, id) => {
        e.stopPropagation();
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const toggleAll = () => {
        if (selectedIds.size === filteredItems.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredItems.map(i => i.id)));
        }
    };

    const handleCopy = (e, text, label) => {
        e.stopPropagation();
        if (text) {
            navigator.clipboard.writeText(text);
        }
        setActiveMenuId(null);
    };

    const handleShare = (e, item) => {
        e.stopPropagation();
        const shareText = `Vault Item: ${item.name}\n` +
            (item.secure_data?.url ? `URL: ${item.secure_data.url}\n` : '') +
            (item.secure_data?.username ? `Username: ${item.secure_data.username}\n` : '') +
            (item.secure_data?.password ? `Password: ${item.secure_data.password}\n` : '');

        navigator.clipboard.writeText(shareText);
        setActiveMenuId(null);
        alert("Item details copied to clipboard in shareable format!");
    };

    const handleFileUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file || !attachmentItemId) return;

        if (file.size > 10 * 1024 * 1024) {
            alert("File size exceeds 10MB limit.");
            return;
        }

        try {
            const buffer = await file.arrayBuffer();
            await window.api.vault.saveAttachment({
                itemId: attachmentItemId,
                name: file.name,
                type: file.type,
                size: file.size,
                buffer: new Uint8Array(buffer)
            });
            alert("File attached successfully!");
            await refreshVault();
        } catch (err) {
            console.error("Upload failed", err);
            alert("Failed to upload attachment");
        } finally {
            setAttachmentItemId(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleAction = (e, action, item) => {
        e.stopPropagation();
        setActiveMenuId(null);

        switch (action) {
            case 'edit':
                openModal(item, 'details');
                break;
            case 'history':
                openModal(item, 'history');
                break;
            case 'attach':
                setAttachmentItemId(item.id);
                fileInputRef.current?.click();
                break;
            case 'delete':
                if (confirm("Move this item to trash?")) {
                    deleteItem(item.id);
                }
                break;
            default:
                break;
        }
    };

    const formatRelativeTime = (dateStr) => {
        if (!dateStr) return 'Never';
        const date = parseUTCTime(dateStr);
        const now = new Date();
        const diffInSeconds = Math.floor((now - date) / 1000);

        if (diffInSeconds < 0) return 'Just now';
        if (diffInSeconds < 60) return 'A few seconds ago';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
        return date.toLocaleDateString();
    };

    const filteredItems = items
        .filter(i => !i.deleted_at)
        .filter(i => filterType ? i.type === filterType : true)
        .filter(i => {
            const matchesSearch = (i.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                (i.secure_data?.username || '').toLowerCase().includes(searchTerm.toLowerCase());
            const matchesFolder = activeFolderId ? i.folder_id === activeFolderId : true;
            const matchesTag = activeTagId ? i.tags?.some(t => t.id === activeTagId) : true;
            return matchesSearch && matchesFolder && matchesTag;
        });

    const renderContextMenu = (item) => (
        <AnimatePresence>
            {activeMenuId === item.id && (
                <>
                    <div
                        className="fixed inset-0 z-[60]"
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(null);
                        }}
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        className="absolute top-12 right-6 w-56 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl z-[70] overflow-hidden backdrop-blur-xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-1.5 space-y-0.5">
                            {item.type === 'note' ? (
                                <button onClick={e => handleCopy(e, item.secure_data?.notes, 'Note Content')} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                                    <Copy size={16} className="text-slate-500" /> Copy Note Content
                                </button>
                            ) : (
                                <>
                                    <button onClick={e => handleCopy(e, item.secure_data?.username || item.secure_data?.email, 'Username')} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                                        <Copy size={16} className="text-slate-500" /> Copy Email/User
                                    </button>
                                    <button onClick={e => handleCopy(e, item.secure_data?.password, 'Password')} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                                        <Lock size={16} className="text-slate-500" /> Copy Password
                                    </button>
                                </>
                            )}
                            <div className="h-px bg-white/5 my-1" />
                            <button onClick={e => handleAction(e, 'attach', item)} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                                <Paperclip size={16} className="text-slate-500" /> Attach File
                            </button>
                            <button onClick={e => handleAction(e, 'edit', item)} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all">
                                <Edit2 size={16} className="text-slate-500" /> Edit
                            </button>
                            <button onClick={e => handleAction(e, 'delete', item)} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all">
                                <Trash2 size={16} /> Move to Trash
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );

    return (
        <div className="h-full flex flex-col p-8 bg-slate-950/20">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
            />
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">{title}</h1>
                        <p className="text-slate-400">{description}</p>
                    </div>
                    {selectedIds.size > 0 && (
                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 ml-4 pl-4 border-l border-white/10">
                            <span className="text-sm font-bold text-indigo-400">{selectedIds.size} selected</span>
                            <button
                                onClick={() => { if (confirm(`Delete ${selectedIds.size} items?`)) { selectedIds.forEach(id => deleteItem(id)); setSelectedIds(new Set()); } }}
                                className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg border border-red-500/20 transition-all"
                            >
                                <Trash2 size={18} />
                            </button>
                        </motion.div>
                    )}
                </div>
                <button onClick={() => openModal(null, 'details', filterType)} className="btn-primary shadow-lg shadow-indigo-500/20">
                    <Plus size={20} />
                    <span>New Item</span>
                </button>
            </div>

            {!filterType && (
                <div className="flex items-center px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-white/5 mb-2">
                    <div className="w-8 flex justify-center">
                        <input
                            type="checkbox"
                            checked={selectedIds.size > 0 && selectedIds.size === filteredItems.length}
                            onChange={toggleAll}
                            className="rounded bg-slate-800 border-white/10 cursor-pointer"
                        />
                    </div>
                    <div className="flex-1 flex items-center gap-1 cursor-pointer hover:text-slate-300 transition-colors ml-4">
                        Title <ChevronRight size={12} className="rotate-90" />
                    </div>
                    <div className="w-48 hidden md:flex items-center gap-1 cursor-pointer hover:text-slate-300 transition-colors">
                        Last Used <ChevronRight size={12} className="rotate-90" />
                    </div>
                    <div className="w-12"></div>
                </div>
            )}

            <div className={`flex-1 overflow-y-auto custom-scrollbar pr-2 ${filterType === 'note' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-min' : 'space-y-1'}`}>
                {isLoading ? (
                    <div className="text-center text-slate-500 py-20">Loading vault...</div>
                ) : filteredItems.length === 0 ? (
                    <div className="py-20 text-center col-span-full">
                        <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                            <Shield size={32} className="text-slate-600" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-400">No {filterType === 'note' ? 'notes' : 'items'} found</h3>
                    </div>
                ) : (
                    filteredItems.map((item) => {
                        const isNote = item.type === 'note';

                        if (isNote && filterType === 'note') {
                            return (
                                <motion.div
                                    key={item.id}
                                    layout
                                    className={`group relative p-6 rounded-2xl transition-all duration-200 border cursor-pointer h-64 flex flex-col ${selectedIds.has(item.id) ? 'bg-indigo-500/10 border-indigo-500/50 shadow-lg shadow-indigo-500/10' : 'bg-slate-900/40 hover:bg-slate-800/60 border-white/5 hover:border-white/10'}`}
                                    onClick={() => openModal(item)}
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                                            <FileText size={20} />
                                        </div>
                                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.has(item.id)}
                                                onChange={(e) => toggleSelection(e, item.id)}
                                                className="rounded bg-slate-800 border-white/10 text-indigo-500"
                                            />
                                            <button
                                                className="p-1.5 text-slate-500 hover:text-white"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setActiveMenuId(activeMenuId === item.id ? null : item.id);
                                                }}
                                            >
                                                <MoreVertical size={18} />
                                            </button>
                                        </div>
                                    </div>
                                    <h3 className="font-bold text-slate-100 mb-2 truncate group-hover:text-indigo-400 transition-colors">{item.name}</h3>
                                    <p className="text-sm text-slate-400 line-clamp-4 flex-1">
                                        {item.secure_data?.notes || "No content"}
                                    </p>
                                    <div className="mt-4 flex items-center justify-between text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                                        <span>Modified {formatRelativeTime(item.updated_at || item.created_at)}</span>
                                        {item.folder_id && <span className="text-indigo-500/50">#Folder</span>}
                                    </div>

                                    {renderContextMenu(item)}
                                </motion.div>
                            );
                        }

                        return (
                            <div
                                key={item.id}
                                className={`group relative flex items-center px-6 py-4 rounded-2xl transition-all duration-200 border ${selectedIds.has(item.id) ? 'bg-indigo-500/5 border-indigo-500/30' : 'hover:bg-white/5 border-transparent hover:border-white/5'}`}
                                onClick={() => openModal(item)}
                            >
                                <div className="w-8 flex justify-center" onClick={e => e.stopPropagation()}>
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.has(item.id)}
                                        onChange={(e) => toggleSelection(e, item.id)}
                                        className="rounded bg-slate-800 border-white/10 text-indigo-500 focus:ring-indigo-500/50 cursor-pointer"
                                    />
                                </div>

                                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-white/5 flex items-center justify-center text-indigo-400 shrink-0 overflow-hidden">
                                    <VaultItemIcon item={item} />
                                </div>
                                <div className="min-w-0 flex-1 ml-4">
                                    <h3 className="font-bold text-slate-100 truncate group-hover:text-indigo-400 transition-colors">{item.name}</h3>
                                    <p className="text-xs text-slate-500 truncate font-medium">
                                        {item.type === 'login' ? (item.secure_data?.username || item.secure_data?.email) :
                                            item.type === 'file' ? 'Encrypted Document' :
                                                item.type.toUpperCase()}
                                    </p>
                                </div>

                                <div className="w-48 hidden md:block text-xs font-medium text-slate-500">
                                    {formatRelativeTime(item.updated_at || item.created_at)}
                                </div>

                                <div className="w-12 flex justify-end relative">
                                    <div className="flex items-center gap-2">
                                        {item.secure_data?.url && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); window.open(ensureProtocol(item.secure_data.url), '_blank'); }}
                                                className="p-2 text-slate-500 hover:text-white opacity-0 group-hover:opacity-100 transition-all"
                                            >
                                                <ExternalLink size={18} />
                                            </button>
                                        )}
                                        <button
                                            className="p-2 text-slate-500 hover:text-white transition-all"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setActiveMenuId(activeMenuId === item.id ? null : item.id);
                                            }}
                                        >
                                            <MoreVertical size={20} />
                                        </button>
                                    </div>

                                    {renderContextMenu(item)}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default Vault;
