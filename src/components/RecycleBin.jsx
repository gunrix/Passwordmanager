import React, { useState } from 'react';
import { useApp } from '../context/AppProvider';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const RecycleBin = () => {
    const { items, restoreItem, permanentDeleteItem, emptyTrash } = useApp();
    const [selectedItem, setSelectedItem] = useState(null);

    const deletedItems = items.filter(item => item.deleted_at !== null);

    const handleRestore = async (id) => {
        await restoreItem(id);
    };

    const handlePermanentDelete = async (id) => {
        if (confirm("Are you sure? This cannot be undone.")) {
            await permanentDeleteItem(id);
        }
    };

    const handleEmptyBin = async () => {
        if (confirm("Are you sure you want to permanently delete ALL items in the trash? This cannot be undone.")) {
            await emptyTrash();
        }
    };

    const parseUTCTime = (dateStr) => {
        if (!dateStr) return null;
        let iso = dateStr;
        if (iso.includes(' ')) iso = iso.replace(' ', 'T');
        if (!iso.endsWith('Z') && !iso.includes('+')) iso += 'Z';
        const d = new Date(iso);
        return isNaN(d.getTime()) ? new Date(dateStr) : d;
    };

    return (
        <div className="flex flex-col h-full p-8 bg-slate-950/20">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
                        <Trash2 className="text-red-500" />
                        Recycle Bin
                    </h1>
                    <p className="text-slate-400">Items are kept temporarily before permanent deletion.</p>
                </div>
                {deletedItems.length > 0 && (
                    <button
                        onClick={handleEmptyBin}
                        className="px-6 py-2.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl hover:bg-red-500/20 transition-all font-bold text-sm"
                    >
                        Empty Trash
                    </button>
                )}
            </header>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                {deletedItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center mb-6 border border-white/5 opacity-50">
                            <Trash2 size={40} className="text-slate-600" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-300">Trash is empty</h3>
                        <p className="text-slate-500 mt-2">Any items you delete will appear here.</p>
                    </div>
                ) : (
                    <div className="grid gap-3">
                        <AnimatePresence>
                            {deletedItems.map(item => (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="glass-panel p-5 flex items-center justify-between group hover:border-white/10 transition-all"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/5 flex items-center justify-center text-slate-500 font-bold text-xl">
                                            {item.name[0]?.toUpperCase()}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-slate-100">{item.name}</h3>
                                            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                                                <AlertTriangle size={12} className="text-amber-500/50" />
                                                Deleted {parseUTCTime(item.deleted_at).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => handleRestore(item.id)}
                                            className="p-3 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl transition-all"
                                            title="Restore Item"
                                        >
                                            <RotateCcw size={20} />
                                        </button>
                                        <button
                                            onClick={() => handlePermanentDelete(item.id)}
                                            className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 rounded-xl transition-all"
                                            title="Delete Permanently"
                                        >
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RecycleBin;
