import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, UploadCloud, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { IMPORT_SOURCES, INSTRUCTIONS } from './ImportData';

const ImportUI = ({ onBack, onImportFile }) => {
    const [selectedSource, setSelectedSource] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const [file, setFile] = useState(null);
    const [importing, setImporting] = useState(false);

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleImportClick = async () => {
        if (!file) return;
        setImporting(true);
        setTimeout(async () => {
            await onImportFile(file);
            setImporting(false);
        }, 500);
    };

    if (!selectedSource) {
        return (
            <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-6 h-full flex flex-col"
            >
                <div className="flex items-center gap-4 mb-8">
                    <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </button>
                    <h2 className="text-2xl font-bold text-white">Where do you keep your passwords?</h2>
                </div>

                <div className="overflow-y-auto custom-scrollbar flex-1 pr-2">
                    {IMPORT_SOURCES.map((category) => (
                        <div key={category.category} className="mb-8">
                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-1">{category.category}</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {category.items.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => setSelectedSource(item)}
                                        className="flex items-center justify-between p-4 bg-slate-800/50 hover:bg-indigo-600/10 border border-white/5 hover:border-indigo-500/50 rounded-xl transition-all group text-left"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-slate-800 rounded-lg group-hover:bg-indigo-500/20 group-hover:text-indigo-300 text-slate-400 transition-colors flex items-center justify-center w-10 h-10 overflow-hidden">
                                                {item.imageUrl ? (
                                                    <img src={item.imageUrl} alt={item.name} className="w-6 h-6 object-contain" />
                                                ) : (
                                                    <item.icon size={20} />
                                                )}
                                            </div>
                                            <span className="font-medium text-slate-200 group-hover:text-white">{item.name}</span>
                                        </div>
                                        <div className="w-5 h-5 rounded-full border border-slate-600 group-hover:border-indigo-500 group-hover:bg-indigo-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                            <ArrowLeft size={12} className="rotate-180 text-white" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </motion.div>
        );
    }

    const instructions = INSTRUCTIONS[selectedSource.id] || INSTRUCTIONS.default;

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-6 h-full flex flex-col"
        >
            <div className="flex items-center gap-4 mb-8">
                <button onClick={() => setSelectedSource(null)} className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400 hover:text-white">
                    <ArrowLeft size={20} />
                </button>
                <h2 className="text-2xl font-bold text-white">Import from {selectedSource.name}</h2>
            </div>

            <div className="glass-panel p-8 rounded-3xl max-w-3xl mx-auto w-full">
                <div className="space-y-4 mb-8">
                    {instructions.map((step, idx) => (
                        <div key={idx} className="flex gap-4 items-start text-slate-300">
                            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 mt-0.5">{idx + 1}</span>
                            <p>{step}</p>
                        </div>
                    ))}
                </div>

                <div
                    className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all ${dragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        accept=".csv"
                        onChange={handleChange}
                    />

                    {file ? (
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-500 rounded-2xl flex items-center justify-center mb-4">
                                <FileText size={32} />
                            </div>
                            <h3 className="text-lg font-medium text-white mb-1">{file.name}</h3>
                            <p className="text-slate-400 text-sm">{(file.size / 1024).toFixed(1)} KB</p>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-indigo-500/20 text-indigo-500 rounded-2xl flex items-center justify-center mb-4">
                                <UploadCloud size={32} />
                            </div>
                            <h3 className="text-lg font-medium text-white mb-1">Drag and drop or upload</h3>
                            <p className="text-slate-400 text-sm">Supported formats: CSV</p>
                        </div>
                    )}
                </div>

                <div className="mt-8 flex justify-end">
                    <button
                        onClick={handleImportClick}
                        disabled={!file || importing}
                        className={`btn-primary px-8 py-3 flex items-center gap-2 ${(!file || importing) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {importing ? (
                            <><span>Importing...</span></>
                        ) : (
                            <>
                                <CheckCircle size={18} />
                                <span>Complete Import</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

export default ImportUI;
