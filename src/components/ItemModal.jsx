import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { X, Shield, Lock, Eye, EyeOff, Tag, Star, Folder, ChevronDown, User, Cpu, Clock, RefreshCcw, Paperclip, FileText, Download, Trash2, Upload, Copy, CreditCard } from 'lucide-react';
import { useApp } from '../context/AppProvider';
import DynamicForm from './DynamicForm';
import { generatePassword } from '../utils/passwordGenerator';

const ItemModal = () => {
    const { isModalOpen, closeModal, editingItem, addItem, updateItem, folders, tags, setItemTags, initialTab, lockedType } = useApp();

    const [id, setId] = useState(null);
    const [type, setType] = useState('login');
    const [name, setName] = useState('');
    const [isFavorite, setIsFavorite] = useState(false);
    const [folderId, setFolderId] = useState(null);
    const [selectedTagIds, setSelectedTagIds] = useState([]);
    const [isTravelModeHidden, setIsTravelModeHidden] = useState(false);

    const [secureData, setSecureData] = useState({
        password: '',
        custom_fields: []
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showTypeDropdown, setShowTypeDropdown] = useState(false);

    const [activeTab, setActiveTab] = useState('details');
    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const [attachments, setAttachments] = useState([]);
    const [loadingAttachments, setLoadingAttachments] = useState(false);

    const [totp, setTotp] = useState(null);

    const [pendingFiles, setPendingFiles] = useState([]);
    const modalFileInputRef = React.useRef(null);

    useEffect(() => {
        if (activeTab === 'attachments' && id) {
            setLoadingAttachments(true);
            window.api.vault.getAttachments(id)
                .then(setAttachments)
                .catch(console.error)
                .finally(() => setLoadingAttachments(false));
        }
        if (activeTab === 'history' && id) {
            setLoadingHistory(true);
            window.api.vault.getHistory(id)
                .then(setHistory)
                .catch(console.error)
                .finally(() => setLoadingHistory(false));
        }
    }, [activeTab, id]);

    useEffect(() => {
        let interval;
        if (secureData.totp_secret && isModalOpen) {
            const fetchTotp = async () => {
                const res = await window.api.utils.getTOTP(secureData.totp_secret);
                if (res) setTotp(res);
            };
            fetchTotp();
            interval = setInterval(fetchTotp, 1000);
        } else {
            setTotp(null);
        }
        return () => clearInterval(interval);
    }, [secureData.totp_secret, isModalOpen]);

    const handleFileUpload = async (event) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        for (const file of files) {
            if (file.size > 10 * 1024 * 1024) {
                alert(`${file.name} exceeds 10MB limit.`);
                continue;
            }

            if (id) {
                try {
                    const buffer = await file.arrayBuffer();
                    await window.api.vault.saveAttachment({
                        itemId: id,
                        name: file.name,
                        type: file.type,
                        size: file.size,
                        buffer: new Uint8Array(buffer)
                    });

                    if (activeTab === 'attachments') {
                        const updated = await window.api.vault.getAttachments(id);
                        setAttachments(updated);
                    }
                } catch (err) {
                    console.error("Upload failed", err);
                    alert(`Failed to upload ${file.name}`);
                }
            } else {
                setPendingFiles(prev => [...prev, file]);
            }
        }
    };

    const handleDownload = async (attachmentId, name, mime) => {
        try {
            const buffer = await window.api.vault.getAttachmentContent(attachmentId);
            const blob = new Blob([buffer], { type: mime });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Download failed", err);
        }
    };

    const handleDeleteAttachment = async (attachmentId) => {
        if (!confirm("Delete this attachment?")) return;
        try {
            await window.api.vault.deleteAttachment(attachmentId);
            setAttachments(prev => prev.filter(a => a.id !== attachmentId));
        } catch (err) {
            console.error("Delete failed", err);
        }
    };

    useEffect(() => {
        if (activeTab === 'history' && id) {
            setLoadingHistory(true);
            window.api.vault.getHistory(id)
                .then(setHistory)
                .catch(console.error)
                .finally(() => setLoadingHistory(false));
        }
    }, [activeTab, id]);

    const restoreVersion = (versionData) => {
        if (confirm(`Restore this version? current unsaved changes will be lost.`)) {
            const cleanData = {
                ...versionData,
                custom_fields: Array.isArray(versionData.custom_fields) ? versionData.custom_fields : [],
                notes: versionData.notes || '',
                username: versionData.username || '',
                password: versionData.password || '',
            };
            setSecureData(cleanData);

            if (versionData.name) setName(versionData.name);
            if (versionData.type) setType(versionData.type);
            if (versionData.folder_id !== undefined) setFolderId(versionData.folder_id);
            if (versionData.is_favorite !== undefined) setIsFavorite(!!versionData.is_favorite);
            if (versionData.is_travel_mode_hidden !== undefined) setIsTravelModeHidden(!!versionData.is_travel_mode_hidden);

            setActiveTab('details');
        }
    };

    useEffect(() => {
        setActiveTab(initialTab || 'details');
        setHistory([]);
        setShowPassword(false);
        if (editingItem) {
            setId(editingItem.id || null);
            setType(editingItem.type || 'login');
            setName(editingItem.name || '');
            setIsFavorite(!!editingItem.is_favorite);
            setFolderId(editingItem.folder_id || null);
            setSecureData(editingItem.secure_data || { password: '', custom_fields: [] });
            setSelectedTagIds(editingItem.tags?.map(t => t.id) || []);
            setIsTravelModeHidden(!!editingItem.is_travel_mode_hidden);
        } else {
            setId(null);
            setType(lockedType || 'login');
            setName('');
            setIsFavorite(false);
            setFolderId(null);
            setSecureData({ password: '', custom_fields: [] });
            setSelectedTagIds([]);
            setIsTravelModeHidden(false);
        }
    }, [editingItem, isModalOpen]);

    const handleSave = async (e) => {
        e.preventDefault();
        const payload = {
            id,
            type,
            name: name || 'Untitled Item',
            is_favorite: isFavorite,
            folder_id: folderId,
            secure_data: secureData,
            is_travel_mode_hidden: isTravelModeHidden
        };

        let targetId = id;

        if (id) {
            await updateItem(payload);
            await setItemTags(id, selectedTagIds);
        } else {
            targetId = await addItem(payload);
            if (targetId) {
                await setItemTags(targetId, selectedTagIds);
            }
        }

        if (targetId && pendingFiles.length > 0) {
            for (const file of pendingFiles) {
                try {
                    const buffer = await file.arrayBuffer();
                    await window.api.vault.saveAttachment({
                        itemId: targetId,
                        name: file.name,
                        type: file.type,
                        size: file.size,
                        buffer: new Uint8Array(buffer)
                    });
                } catch (err) {
                    console.error("Post-save upload failed", err);
                }
            }
        }

        setPendingFiles([]);
        closeModal();
    };

    const addCustomField = () => {
        setSecureData(prev => ({
            ...prev,
            custom_fields: [...(prev.custom_fields || []), { label: '', value: '' }]
        }));
    };

    const removeCustomField = (index) => {
        setSecureData(prev => ({
            ...prev,
            custom_fields: prev.custom_fields.filter((_, i) => i !== index)
        }));
    };

    const updateCustomField = (index, field, value) => {
        const newFields = [...secureData.custom_fields];
        newFields[index][field] = value;
        setSecureData(prev => ({ ...prev, custom_fields: newFields }));
    };

    if (!isModalOpen) return null;

    const types = [
        { id: 'login', label: 'Login / Password', icon: Lock },
        { id: 'card', label: 'Credit Card', icon: Shield },
        { id: 'note', label: 'Secure Note', icon: Tag },
        { id: 'file', label: 'Document / File', icon: Paperclip },
        { id: 'identity', label: 'Identity', icon: User },
        { id: 'crypto', label: 'Crypto Wallet', icon: Cpu }
    ];

    const currentType = types.find(t => t.id === type) || types[0];

    const CreditCardPreview = () => (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full aspect-[1.6/1] rounded-2xl p-6 relative overflow-hidden text-white shadow-xl mb-6 bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10"
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
            <div className="flex justify-between items-start mb-12">
                <CreditCard size={32} className="text-slate-400" />
                <div className="text-xl font-bold tracking-widest text-indigo-400">VISA</div>
            </div>
            <div className="mb-8">
                <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Card Number</div>
                <div className="text-2xl font-mono tracking-[0.2em]">
                    {secureData.number ? secureData.number.replace(/\d{4}(?=.)/g, '$& ').slice(0, 19) : '•••• •••• •••• ••••'}
                </div>
            </div>
            <div className="flex justify-between items-end">
                <div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Card Holder</div>
                    <div className="font-medium truncate max-w-[150px] uppercase text-sm">{secureData.holder || 'Your Name'}</div>
                </div>
                <div className="text-right">
                    <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Expires</div>
                    <div className="font-mono text-sm">{secureData.expiry || 'MM/YY'}</div>
                </div>
            </div>
        </motion.div>
    );

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeModal}
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-xl bg-slate-900/90 border border-white/10 rounded-3xl shadow-2xl overflow-hidden glass-panel flex flex-col"
                style={{ maxHeight: '90vh' }}
            >
                <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
                            <Lock size={20} />
                        </div>
                        <h2 className="text-xl font-bold text-white">
                            {id ? 'Edit Item' : 'Add New Item'}
                        </h2>
                    </div>
                    <button onClick={closeModal} className="p-2 text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {id && (
                    <div className="flex border-b border-white/5">
                        <button
                            onClick={() => setActiveTab('details')}
                            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === 'details' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            Details
                            {activeTab === 'details' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === 'history' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <div className="flex items-center justify-center gap-2">
                                <Clock size={14} />
                                History
                            </div>
                            {activeTab === 'history' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
                        </button>
                        <button
                            onClick={() => setActiveTab('attachments')}
                            className={`flex-1 py-3 text-sm font-medium transition-colors relative ${activeTab === 'attachments' ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <div className="flex items-center justify-center gap-2">
                                <Paperclip size={14} />
                                Files
                            </div>
                            {activeTab === 'attachments' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
                        </button>
                    </div>
                )}

                <form onSubmit={handleSave} className="flex flex-col flex-1 overflow-hidden">
                    <div className="p-6 overflow-y-auto custom-scrollbar flex-1">

                        {activeTab === 'history' ? (
                            <div className="space-y-4">
                                {loadingHistory && <div className="text-center text-slate-500 py-8">Loading history...</div>}
                                {!loadingHistory && history.length === 0 && <div className="text-center text-slate-500 py-8">No history available</div>}

                                {history.map((ver) => (
                                    <HistoryItem
                                        key={ver.id}
                                        ver={ver}
                                        onRestore={restoreVersion}
                                    />
                                ))}
                            </div>
                        ) : activeTab === 'attachments' ? (
                            <div className="space-y-4">
                                <div className="relative group border-2 border-dashed border-white/10 rounded-xl p-8 text-center hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all">
                                    <input
                                        type="file"
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        onChange={handleFileUpload}
                                    />
                                    <div className="pointer-events-none">
                                        <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3 text-indigo-400">
                                            <Upload size={20} />
                                        </div>
                                        <p className="text-sm font-medium text-slate-300">Click to upload file</p>
                                        <p className="text-xs text-slate-500 mt-1">Encrypted & Stored Securely (Max 10MB)</p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    {loadingAttachments && <div className="text-center text-slate-500 py-4">Loading files...</div>}

                                    {pendingFiles.map((file, idx) => (
                                        <div key={`pending-${idx}`} className="bg-indigo-500/10 rounded-lg p-3 border border-indigo-500/30 flex items-center justify-between group">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
                                                    <Paperclip size={16} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-emerald-300 truncate">{file.name}</div>
                                                    <div className="text-xs text-emerald-400/70">{(file.size / 1024).toFixed(1)} KB • Ready (Click Save below)</div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setPendingFiles(prev => prev.filter((_, i) => i !== idx))}
                                                className="p-2 text-indigo-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                title="Remove Pending"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}

                                    {!loadingAttachments && attachments.length === 0 && pendingFiles.length === 0 && <div className="text-center text-slate-500 py-4 italic">No attachments.<br />Upload files and click 'Save to Vault' to finish.</div>}

                                    {attachments.map(file => (
                                        <div key={file.id} className="bg-slate-800/50 rounded-lg p-3 border border-white/5 flex items-center justify-between group">
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div className="p-2 bg-slate-700/50 rounded-lg text-slate-400">
                                                    <FileText size={16} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-sm font-medium text-slate-200 truncate">{file.name}</div>
                                                    <div className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB • {new Date(file.created_at).toLocaleDateString()}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => handleDownload(file.id, file.name, file.mime_type)}
                                                    className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-white/5 rounded-lg transition-colors"
                                                    title="Download"
                                                >
                                                    <Download size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteAttachment(file.id)}
                                                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6">

                                {!lockedType && (
                                    <div className="relative">
                                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">Item Type</label>
                                        <button
                                            type="button"
                                            onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                                            className="w-full flex items-center justify-between glass-input text-left"
                                        >
                                            <div className="flex items-center gap-2">
                                                <currentType.icon size={16} className="text-indigo-400" />
                                                <span>{currentType.label}</span>
                                            </div>
                                            <ChevronDown size={16} />
                                        </button>

                                        <AnimatePresence>
                                            {showTypeDropdown && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: -10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden"
                                                >
                                                    {types.map(t => (
                                                        <button
                                                            key={t.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setType(t.id);
                                                                setShowTypeDropdown(false);
                                                            }}
                                                            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/50 transition-colors ${type === t.id ? 'text-indigo-400 bg-indigo-500/5' : 'text-slate-300'}`}
                                                        >
                                                            <t.icon size={16} />
                                                            <span className="font-medium text-sm">{t.label}</span>
                                                        </button>
                                                    ))}
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                                        <Folder size={14} /> Folder
                                    </label>
                                    <select
                                        value={folderId || ''}
                                        onChange={(e) => setFolderId(e.target.value || null)}
                                        className="glass-input w-full"
                                    >
                                        <option value="">No Folder (Root)</option>
                                        {folders.map(f => (
                                            <option key={f.id} value={f.id}>{f.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex gap-4">
                                    <div className="flex-1 space-y-2">
                                        <label className="text-sm font-medium text-slate-400">Name / Title</label>
                                        <input
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="glass-input w-full font-bold"
                                            placeholder="e.g. My Amazon Account"
                                        />
                                    </div>
                                    <div className="pt-8 flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsFavorite(!isFavorite)}
                                            className={`p-3 rounded-xl border transition-all ${isFavorite ? 'bg-amber-500/10 border-amber-500/50 text-amber-500' : 'bg-slate-800 border-white/5 text-slate-500'}`}
                                            title="Toggle Favorite"
                                        >
                                            <Star size={20} fill={isFavorite ? 'currentColor' : 'none'} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsTravelModeHidden(!isTravelModeHidden)}
                                            className={`p-3 rounded-xl border transition-all ${isTravelModeHidden ? 'bg-sky-500/10 border-sky-500/50 text-sky-400' : 'bg-slate-800 border-white/5 text-slate-500'}`}
                                            title="Hide in Travel Mode"
                                        >
                                            <Shield size={20} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                                        <Tag size={14} /> Tags
                                    </label>
                                    <div className="flex flex-wrap gap-2 p-3 bg-slate-800/50 border border-white/5 rounded-xl min-h-[50px]">
                                        {tags.length === 0 && <span className="text-slate-500 text-xs italic">No tags created yet. Create them in the sidebar.</span>}
                                        {tags.map(tag => {
                                            const isSelected = selectedTagIds.includes(tag.id);
                                            return (
                                                <button
                                                    key={tag.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedTagIds(prev =>
                                                            prev.includes(tag.id)
                                                                ? prev.filter(tid => tid !== tag.id)
                                                                : [...prev, tag.id]
                                                        );
                                                    }}
                                                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-all flex items-center gap-2 ${isSelected
                                                        ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                                                        : 'bg-slate-700/30 border-white/5 text-slate-500 hover:text-slate-300'
                                                        }`}
                                                >
                                                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tag.color || '#6366f1' }} />
                                                    {tag.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {totp && (
                                    <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4 flex items-center justify-between mb-6">
                                        <div>
                                            <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-1">One-Time Password</div>
                                            <div className="text-3xl font-mono text-white tracking-widest font-bold">
                                                {totp.token.slice(0, 3)} {totp.token.slice(3)}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="relative w-10 h-10 flex items-center justify-center">
                                                <svg className="w-full h-full -rotate-90">
                                                    <circle
                                                        cx="20" cy="20" r="16"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                        className="text-slate-700"
                                                    />
                                                    <circle
                                                        cx="20" cy="20" r="16"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                        strokeDasharray="100"
                                                        strokeDashoffset={100 - ((totp.remaining / 30) * 100)}
                                                        className="text-indigo-400 transition-all duration-1000 ease-linear"
                                                    />
                                                </svg>
                                                <span className="absolute text-[10px] font-medium text-slate-300">{totp.remaining}</span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    navigator.clipboard.writeText(totp.token);
                                                }}
                                                className="p-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl transition-colors"
                                                title="Copy Code"
                                            >
                                                <Copy size={20} />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {type !== 'note' && (
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-400 flex items-center justify-between">
                                            <span>Master Password / PIN</span>
                                            {type === 'login' && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSecureData({ ...secureData, password: generatePassword() })}
                                                    className="text-xs text-indigo-400 cursor-pointer hover:underline uppercase font-bold tracking-wider"
                                                >
                                                    Generate
                                                </button>
                                            )}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={secureData.password || ''}
                                                onChange={(e) => setSecureData({ ...secureData, password: e.target.value })}
                                                className="glass-input w-full pr-12 font-mono"
                                                placeholder="••••••••••••"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <DynamicForm
                                    type={type}
                                    data={secureData}
                                    onChange={(data) => setSecureData(data)}
                                    onCustomFieldChange={updateCustomField}
                                    onAddCustomField={addCustomField}
                                    onRemoveCustomField={removeCustomField}
                                    onAttach={() => setActiveTab('attachments')}
                                    isNewItem={!id}
                                />

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-400">
                                        {type === 'note' ? 'Secure Note Content' : 'Notes / Reminders'}
                                    </label>
                                    <textarea
                                        value={secureData.notes || ''}
                                        onChange={(e) => setSecureData({ ...secureData, notes: e.target.value })}
                                        className={`glass-input w-full resize-none ${type === 'note' ? 'min-h-[250px]' : 'min-h-[100px]'}`}
                                        placeholder={type === 'note' ? 'Write your secure note here...' : 'Any extra information...'}
                                    />
                                </div>

                            </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-white/5 bg-slate-900/50">
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="flex-1 btn-primary"
                            >
                                {id ? 'Update Vault' : 'Save to Vault'}
                            </button>
                        </div>
                    </div>
                </form>

            </motion.div>
        </div>
    );
};

const HistoryItem = ({ ver, onRestore }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [showPass, setShowPass] = useState(false);

    const data = ver.secure_data || {};

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-slate-800/40 rounded-xl border border-white/5 overflow-hidden transition-colors ${isExpanded ? 'bg-slate-800/80 border-indigo-500/30' : 'hover:bg-slate-800/60'}`}
        >
            <div
                className="p-4 flex justify-between items-center cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${isExpanded ? 'bg-indigo-500 text-white border-indigo-400' : 'bg-slate-700 text-slate-400 border-white/5'}`}>
                        {ver.version}
                    </div>
                    <div>
                        <div className="text-sm text-slate-200 font-medium">
                            Version {ver.version}
                        </div>
                        <div className="text-xs text-slate-500">
                            {new Date(ver.updated_at).toLocaleString()}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onRestore(ver.secure_data);
                        }}
                        className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-medium rounded-lg transition-colors flex items-center gap-2"
                    >
                        <RefreshCcw size={12} />
                        Restore
                    </button>
                    <div className={`transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
                        <ChevronDown size={16} className="text-slate-500" />
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-white/5 bg-slate-900/30"
                    >
                        <div className="p-4 space-y-3 text-sm">
                            {(data.name || data.type) && (
                                <div className="grid grid-cols-2 gap-2 pb-2 border-b border-white/5 mb-2">
                                    {data.name && (
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Name</span>
                                            <div className="font-medium text-slate-200">{data.name}</div>
                                        </div>
                                    )}
                                    {data.type && (
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Type</span>
                                            <div className="text-slate-400 capitalize">{data.type}</div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {data.username && (
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Username</span>
                                    <div className="font-mono text-slate-300 bg-slate-900/50 px-3 py-2 rounded">{data.username}</div>
                                </div>
                            )}

                            {data.password && (
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Password</span>
                                    <div className="flex gap-2">
                                        <div className="font-mono text-slate-300 bg-slate-900/50 px-3 py-2 rounded flex-1">
                                            {showPass ? data.password : '••••••••••••'}
                                        </div>
                                        <button
                                            onClick={() => setShowPass(!showPass)}
                                            className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded"
                                        >
                                            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {data.notes && (
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Notes</span>
                                    <div className="text-slate-400 text-xs bg-slate-900/50 p-3 rounded whitespace-pre-wrap max-h-32 overflow-y-auto custom-scrollbar">
                                        {data.notes}
                                    </div>
                                </div>
                            )}

                            {data.fields && data.fields.length > 0 && (
                                <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                                    <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Custom Fields</span>
                                    {data.fields.map((f, i) => (
                                        <div key={i} className="flex justify-between items-center text-xs bg-slate-900/50 px-3 py-2 rounded">
                                            <span className="text-slate-400">{f.label || 'Unnamed'}</span>
                                            <span className="text-slate-200 font-mono">{f.value}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default ItemModal;
