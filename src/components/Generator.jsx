import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Copy, Check, Shield, Settings2, Hash, Type } from 'lucide-react';
import { generatePassword, generatePassphrase } from '../utils/passwordGenerator';

const Generator = () => {
    const [mode, setMode] = useState('chars');
    const [password, setPassword] = useState('');
    const [copied, setCopied] = useState(false);

    const [length, setLength] = useState(20);
    const [options, setOptions] = useState({
        upper: true,
        lower: true,
        numbers: true,
        symbols: true
    });

    const [wordCount, setWordCount] = useState(4);
    const [separator, setSeparator] = useState('-');
    const [capitalize, setCapitalize] = useState(true);

    const handleGenerate = () => {
        if (mode === 'chars') {
            const newPass = generatePassword({
                length,
                useUpper: options.upper,
                useLower: options.lower,
                useNumbers: options.numbers,
                useSymbols: options.symbols
            });
            setPassword(newPass);
        } else {
            const newPass = generatePassphrase({
                wordCount,
                separator,
                capitalize
            });
            setPassword(newPass);
        }
    };

    useEffect(() => {
        handleGenerate();
    }, [mode, length, options, wordCount, separator, capitalize]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const calculateStrength = () => {
        if (!password) return 0;
        if (mode === 'words') {
            return Math.min(100, (wordCount / 6) * 100);
        }
        let strength = 0;
        if (password.length > 12) strength += 40;
        if (options.upper) strength += 15;
        if (options.numbers) strength += 15;
        if (options.symbols) strength += 30;
        return Math.min(100, strength);
    };

    const strength = calculateStrength();
    const strengthColor = strength > 70 ? 'bg-emerald-500' : strength > 40 ? 'bg-amber-500' : 'bg-red-500';

    return (
        <div className="p-8 max-w-2xl mx-auto h-full flex flex-col justify-center">
            <div className="text-center mb-10">
                <h1 className="text-3xl font-bold text-white mb-2">Password Generator</h1>
                <p className="text-slate-400">Create unbreakable security in seconds.</p>
            </div>

            <div className="flex bg-slate-900/50 p-1 rounded-2xl mb-8 self-center border border-white/5">
                <button
                    onClick={() => setMode('chars')}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition-all ${mode === 'chars' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}
                >
                    <Hash size={18} /> Chars
                </button>
                <button
                    onClick={() => setMode('words')}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl transition-all ${mode === 'words' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-400 hover:text-white'}`}
                >
                    <Type size={18} /> Words
                </button>
            </div>

            <div className="glass-panel p-6 rounded-3xl mb-8 relative group">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 overflow-x-auto custom-scrollbar">
                        <span className="text-2xl font-mono text-white whitespace-nowrap">
                            {password}
                        </span>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={handleGenerate}
                            className="p-3 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-xl transition-all"
                            title="Regenerate"
                        >
                            <RefreshCw size={22} className="active:rotate-180 transition-transform duration-500" />
                        </button>
                        <button
                            onClick={copyToClipboard}
                            className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                        >
                            {copied ? <Check size={22} /> : <Copy size={22} />}
                        </button>
                    </div>
                </div>

                <div className="mt-6">
                    <div className="flex justify-between text-xs font-semibold uppercase tracking-wider mb-2">
                        <span className="text-slate-500">Security Level</span>
                        <span className={strength > 70 ? 'text-emerald-400' : strength > 40 ? 'text-amber-400' : 'text-red-400'}>
                            {strength > 70 ? 'Strong' : strength > 40 ? 'Moderate' : 'Weak'}
                        </span>
                    </div>
                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${strength}%` }}
                            className={`h-full ${strengthColor} shadow-[0_0_10px_rgba(0,0,0,0.3)]`}
                        />
                    </div>
                </div>
            </div>

            <div className="glass-panel p-8 rounded-3xl grid grid-cols-1 md:grid-cols-2 gap-8">
                {mode === 'chars' ? (
                    <>
                        <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300 font-medium">Password Length</span>
                                <span className="bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-lg text-sm font-bold">{length}</span>
                            </div>
                            <input
                                type="range"
                                min="8"
                                max="64"
                                value={length}
                                onChange={(e) => setLength(parseInt(e.target.value))}
                                className="w-full accent-indigo-500"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            {Object.entries(options).map(([key, val]) => (
                                <button
                                    key={key}
                                    onClick={() => setOptions({ ...options, [key]: !val })}
                                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${val ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300' : 'bg-slate-800/50 border-white/5 text-slate-500'}`}
                                >
                                    <span className="capitalize text-sm font-medium">{key}</span>
                                    <div className={`w-4 h-4 rounded-md border ${val ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                                        {val && <Check size={14} className="text-white" />}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </>
                ) : (
                    <>
                        <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-300 font-medium">Word Count</span>
                                <span className="bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-lg text-sm font-bold">{wordCount}</span>
                            </div>
                            <input
                                type="range"
                                min="3"
                                max="10"
                                value={wordCount}
                                onChange={(e) => setWordCount(parseInt(e.target.value))}
                                className="w-full accent-indigo-500"
                            />
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-300 text-sm">Separator</span>
                                <select
                                    className="bg-slate-800 border-white/5 text-white rounded-lg px-2 py-1 outline-none"
                                    value={separator}
                                    onChange={(e) => setSeparator(e.target.value)}
                                >
                                    <option value="-">Hyphen (-)</option>
                                    <option value="_">Underscore (_)</option>
                                    <option value=" ">Space ( )</option>
                                </select>
                            </div>
                            <button
                                onClick={() => setCapitalize(!capitalize)}
                                className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${capitalize ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300' : 'bg-slate-800/50 border-white/5 text-slate-500'}`}
                            >
                                <span className="text-sm font-medium">Capitalize Words</span>
                                <div className={`w-4 h-4 rounded-md border ${capitalize ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                                    {capitalize && <Check size={14} className="text-white" />}
                                </div>
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default Generator;
