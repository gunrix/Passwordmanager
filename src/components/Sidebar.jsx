import React from 'react';
import { LayoutDashboard, Wallet, StickyNote, Settings, LogOut, Folder, Plus, Trash2, Shield, UserCheck, Paperclip, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppProvider';

const Sidebar = ({ currentView, setView }) => {
    const {
        logout,
        folders, saveFolder, deleteFolder, activeFolderId, setActiveFolderId,
        tags, createTag, deleteTag, activeTagId, setActiveTagId
    } = useApp();

    const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);
    const [newFolderName, setNewFolderName] = React.useState('');

    const handleCreateFolder = async (e) => {
        e.preventDefault();
        const name = newFolderName.trim();
        if (!name) return;

        try {
            const success = await saveFolder({ name });
            if (success) {
                setNewFolderName('');
                setIsCreatingFolder(false);
            }
        } catch (err) {
            console.error("Folder creation UI error:", err);
        }
    };

    const [isCreatingTag, setIsCreatingTag] = React.useState(false);
    const [newTagName, setNewTagName] = React.useState('');

    const handleCreateTag = async (e) => {
        e.preventDefault();
        const name = newTagName.trim();
        if (!name) return;

        try {
            const colors = ['#f87171', '#fb923c', '#fbbf24', '#a3e635', '#34d399', '#22d3ee', '#818cf8', '#c084fc', '#f472b6'];
            const randomColor = colors[Math.floor(Math.random() * colors.length)];

            const success = await createTag(name, randomColor);
            if (success) {
                setNewTagName('');
                setIsCreatingTag(false);
            }
        } catch (err) {
            console.error("Tag creation UI error:", err);
        }
    };

    const navItems = [
        { id: 'vault', label: 'Vault', icon: LayoutDashboard },
        { id: 'security', label: 'Security Audit', icon: Shield },
        { id: 'files', label: 'Secure Files', icon: Paperclip },
        { id: 'generator', label: 'Generator', icon: Wallet },
        { id: 'notes', label: 'Secure Notes', icon: StickyNote },
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'trash', label: 'Recycle Bin', icon: Trash2 },
        { id: 'legacy', label: 'Digital Legacy', icon: UserCheck },
    ];

    return (
        <aside className="w-64 h-screen glass-panel flex flex-col relative z-20">
            <div className="p-8 pb-4">
                <div className="flex items-center gap-4 group">
                    <div className="relative">
                        <div className="absolute -inset-2 bg-indigo-500/80 blur-2xl rounded-full opacity-0 group-hover:opacity-60 transition-all duration-700" />
                        <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-60 group-hover:opacity-100 transition-opacity" />
                        <div className="absolute -inset-1 bg-purple-500 blur-lg opacity-40 group-hover:opacity-80 transition-opacity" />

                        <img src="/icon.png" alt="Logo" className="w-10 h-10 relative z-10 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.5)]" />
                    </div>
                    <span className="font-bold text-2xl tracking-tighter text-white">
                        Password <span className="text-indigo-400">manager</span>
                    </span>
                </div>
            </div>

            <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto custom-scrollbar">
                {navItems.map((item) => {
                    const isMainActive = currentView === item.id && !activeFolderId;
                    const Icon = item.icon;

                    return (
                        <button
                            key={item.id}
                            onClick={() => {
                                setView(item.id);
                                setActiveFolderId(null);
                                setActiveTagId(null);
                            }}
                            className={`w-full relative flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${isMainActive ? 'text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {isMainActive && (
                                <motion.div
                                    layoutId="activeTab"
                                    className="absolute inset-0 bg-indigo-600/10 border border-indigo-500/20 rounded-xl"
                                    initial={false}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                />
                            )}

                            <Icon size={20} className={`relative z-10 transition-colors ${isMainActive ? 'text-indigo-400 filter drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'group-hover:text-slate-200'}`} />
                            <span className="relative z-10 font-medium">{item.label}</span>
                        </button>
                    );
                })}

                <div className="pt-6 mt-2 border-t border-white/5">
                    <div className="flex items-center justify-between px-4 mb-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Folders</span>
                        <button
                            onClick={() => setIsCreatingFolder(true)}
                            className="text-slate-500 hover:text-white transition-colors"
                        >
                            <Plus size={14} />
                        </button>
                    </div>

                    {isCreatingFolder && (
                        <form onSubmit={handleCreateFolder} className="px-2 mb-2">
                            <input
                                autoFocus
                                type="text"
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                onBlur={() => setIsCreatingFolder(false)}
                                placeholder="Folder name..."
                                className="w-full bg-slate-800 border border-indigo-500/50 rounded-lg px-3 py-1.5 text-sm text-white outline-none"
                            />
                        </form>
                    )}

                    {folders.map(folder => {
                        const isActive = activeFolderId === folder.id;
                        return (
                            <div key={folder.id} className="group relative">
                                <button
                                    onClick={() => {
                                        setView('vault');
                                        setActiveFolderId(folder.id);
                                        setActiveTagId(null);
                                    }}
                                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all text-sm ${isActive ? 'bg-indigo-500/10 text-indigo-300' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                                >
                                    <Folder size={16} className={isActive ? 'text-indigo-400' : 'text-slate-500'} />
                                    <span className="truncate pr-8">{folder.name}</span>
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteFolder(folder.id);
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-all"
                                    title="Delete Folder"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        );
                    })}
                </div>


                <div className="pt-6 mt-2 border-t border-white/5">
                    <div className="flex items-center justify-between px-4 mb-2">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tags</span>
                        <button
                            onClick={() => setIsCreatingTag(true)}
                            className="text-slate-500 hover:text-white transition-colors"
                        >
                            <Plus size={14} />
                        </button>
                    </div>

                    {isCreatingTag && (
                        <form onSubmit={handleCreateTag} className="px-2 mb-2">
                            <input
                                autoFocus
                                type="text"
                                value={newTagName}
                                onChange={(e) => setNewTagName(e.target.value)}
                                onBlur={() => setIsCreatingTag(false)}
                                placeholder="Tag name..."
                                className="w-full bg-slate-800 border border-indigo-500/50 rounded-lg px-3 py-1.5 text-sm text-white outline-none"
                            />
                        </form>
                    )}

                    {tags.map(tag => {
                        const isActive = activeTagId === tag.id;
                        return (
                            <div key={tag.id} className="group relative">
                                <button
                                    onClick={() => {
                                        setView('vault');
                                        setActiveTagId(tag.id);
                                    }}
                                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-all text-sm ${isActive ? 'bg-indigo-500/10 text-indigo-300' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}
                                >
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color || '#6366f1' }} />
                                    <span className="truncate pr-8">{tag.name}</span>
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteTag(tag.id);
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-all"
                                    title="Delete Tag"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        );
                    })}
                </div>
            </nav>

            <div className="p-4 border-t border-white/5 space-y-2">
                <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all group"
                >
                    <Lock size={20} className="group-hover:text-indigo-400" />
                    <span className="font-medium">Lock Vault</span>
                </button>
                <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 shadow-lg shadow-green-500/20" />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Local-Only Secure</span>
                    </div>
                    <button
                        onClick={() => setView('settings')}
                        className={`p-2 rounded-lg transition-all ${currentView === 'settings' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-500 hover:bg-white/5 hover:text-white'}`}
                    >
                        <Settings size={18} />
                    </button>
                </div>
            </div>
        </aside >
    );
};

export default Sidebar;
