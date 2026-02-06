import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Chart as ChartJS, registerables } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { ShieldAlert, ShieldCheck, RefreshCw, AlertTriangle, Key, Shield, Info } from 'lucide-react';
import { useVaultHealth } from '../hooks/useVaultHealth';
import { analyzeVault } from '../utils/analyzeVault';
import { useApp } from '../context/AppProvider';
import { useToast } from './Toast';
import PasswordChallenge from './PasswordChallenge';

ChartJS.register(...registerables);

const SecurityDashboard = () => {
    const { items, updateItem, openModal, refreshVault } = useApp();
    const toast = useToast();
    const [isScanning, setIsScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);

    const [challengeOpen, setChallengeOpen] = useState(false);
    const [pendingPassword, setPendingPassword] = useState(null);
    const [revealed, setRevealed] = useState(new Set());

    const health = useMemo(() => analyzeVault(items), [items]);

    const [score, setScore] = useState(100);

    const handleRevealAttempt = (password) => {
        setPendingPassword(password);
        setChallengeOpen(true);
    };

    const handleChallengeSuccess = () => {
        if (pendingPassword) {
            setRevealed(prev => new Set(prev).add(pendingPassword));
            toast.success("Password revealed");
        }
    };

    const handleScan = async () => {
        setIsScanning(true);
        setScanProgress(0);
        let compromisedCount = 0;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.type === 'login' && item.secure_data?.password) {
                const breachCount = await window.api.auth.checkBreach(item.secure_data.password);
                if (breachCount > 0) {
                    const updatedItem = { ...item, is_compromised: 1 };
                    await window.api.vault.saveItem(updatedItem);
                    compromisedCount++;
                }
            }
            setScanProgress(Math.round(((i + 1) / items.length) * 100));
        }

        setIsScanning(false);
        await refreshVault();
        toast.success(`Scan Complete! Found ${compromisedCount} compromised passwords.`);
    };

    useEffect(() => {
        if (!health) return;
        let newScore = 100;

        newScore -= (health.weak.length * 5);
        newScore -= (health.old.length * 5);
        newScore -= (Object.keys(health.reused).length * 10);
        newScore -= (health.breached.length * 20);

        setScore(Math.max(0, parseInt(newScore)));
    }, [health]);

    if (!health) return <div className="p-8 text-slate-500">Loading security insights...</div>;

    const data = {
        labels: ['Safe', 'Weak', 'Reused', 'Old', 'Breached'],
        datasets: [
            {
                data: [
                    Math.max(0, health.total - health.weak.length - Object.keys(health.reused).length - health.old.length - health.breached.length),
                    health.weak.length,
                    Object.keys(health.reused).length,
                    health.old.length,
                    health.breached.length
                ],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.2)',
                    'rgba(245, 158, 11, 0.2)',
                    'rgba(99, 102, 241, 0.2)',
                    'rgba(14, 165, 233, 0.2)',
                    'rgba(239, 68, 68, 0.2)',
                ],
                borderColor: [
                    'rgba(16, 185, 129, 1)',
                    'rgba(245, 158, 11, 1)',
                    'rgba(99, 102, 241, 1)',
                    'rgba(14, 165, 233, 1)',
                    'rgba(239, 68, 68, 1)',
                ],
                borderWidth: 1,
            },
        ],
    };

    if (items.length === 0) {
        return (
            <div className="p-8 h-full flex flex-col items-center justify-center text-center">
                <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center mb-4 border border-white/5">
                    <ShieldCheck size={40} className="text-slate-600" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">Vault is Empty</h2>
                <p className="text-slate-400 max-w-sm">
                    Add some login items to your vault to perform a security audit and check for password breaches.
                </p>
            </div>
        );
    }

    return (
        <div className="p-8 h-full overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Security Audit</h1>
                    <p className="text-slate-400">Identify vulnerabilities and compromised accounts</p>
                </div>
                <div className="flex items-center gap-4">
                    {isScanning && (
                        <div className="flex flex-col items-end gap-1">
                            <span className="text-[10px] text-slate-500 uppercase font-bold">Scanning... {scanProgress}%</span>
                            <div className="w-32 h-1 bg-slate-800 rounded-full overflow-hidden">
                                <motion.div
                                    className="h-full bg-indigo-500"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${scanProgress}%` }}
                                />
                            </div>
                        </div>
                    )}
                    <button
                        onClick={handleScan}
                        disabled={isScanning || items.length === 0}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Shield size={18} className={isScanning ? 'animate-pulse' : ''} />
                        <span>{isScanning ? 'Scanning...' : 'Scan for Breaches'}</span>
                    </button>
                </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="glass-panel p-6 flex flex-col items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5" />
                    <div className="relative z-10 w-40 h-40">
                        <Doughnut data={data} options={{ cutout: '75%', plugins: { legend: { display: false } } }} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-4xl font-bold text-white">{score}</span>
                            <span className="text-xs text-slate-400 uppercase tracking-widest">Score</span>
                        </div>
                    </div>
                </div>

                <div className="glass-panel p-6 col-span-2 flex flex-col justify-between">
                    <div>
                        <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                            <ShieldAlert className="text-indigo-400" />
                            Threat Intelligence
                        </h3>
                        <p className="text-slate-400 text-sm mb-4">
                            Check your passwords against known data breaches (1B+ records).
                            <br />
                            <span className="text-xs opacity-60">Powered by HaveIBeenPwned (k-anonymity safe).</span>
                        </p>
                    </div>

                    <button
                        onClick={handleScan}
                        disabled={isScanning}
                        className="w-full btn-primary py-4 flex items-center justify-center gap-2"
                    >
                        {isScanning ? <RefreshCw className="animate-spin" /> : <ShieldCheck />}
                        {isScanning ? 'Scanning Deep Web...' : 'Run Breach Scanner'}
                    </button>
                </div>
            </div>

            <div className="space-y-6">

                <AnimatePresence>
                    {health.breached.length > 0 && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
                            <h3 className="text-red-400 font-bold flex items-center gap-2 mb-4">
                                <AlertTriangle size={20} />
                                Compromised Passwords Found
                            </h3>
                            <div className="grid gap-2">
                                {health.breached.map((item) => (
                                    <div key={item.id} className="flex justify-between items-center bg-red-500/5 p-3 rounded-lg border border-red-500/10">
                                        <div className="flex items-center gap-3">
                                            <span className="text-red-200 font-medium">{item.name}</span>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className="text-[10px] uppercase font-bold bg-red-500/20 text-red-300 px-2 py-1 rounded">Compromised</span>
                                            <button
                                                onClick={() => {
                                                    const fullItem = items.find(i => i.id === item.id);
                                                    if (fullItem) openModal(fullItem);
                                                }}
                                                className="text-sm underline text-red-400 hover:text-red-300"
                                            >
                                                Fix Now
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {Object.keys(health.reused).length > 0 && (
                    <div className="glass-panel p-6">
                        <h3 className="text-indigo-300 font-bold flex items-center gap-2 mb-2">
                            <RefreshCw size={20} />
                            Reused Passwords
                        </h3>
                        <p className="text-slate-400 text-sm mb-6">
                            The following groups of accounts share the same password. If one is hacked, they all are.
                        </p>
                        <div className="space-y-4">
                            {Object.entries(health.reused).map(([password, itemList]) => {
                                const isRevealed = revealed.has(password);
                                return (
                                    <div key={password} className="bg-white/5 p-4 rounded-xl border border-white/5">
                                        <div className="flex items-center gap-3 mb-3">
                                            <button
                                                onClick={() => isRevealed ? null : handleRevealAttempt(password)}
                                                className={`px-3 py-1 rounded text-xs font-mono transition-colors ${isRevealed
                                                    ? 'bg-red-500/20 text-red-300 cursor-text'
                                                    : 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 cursor-pointer flex items-center gap-2'
                                                    }`}
                                            >
                                                {isRevealed ? password : (
                                                    <>
                                                        <span>••••••••</span>
                                                        <span className="text-[10px] opacity-70">(Click to reveal)</span>
                                                    </>
                                                )}
                                            </button>
                                            <span className="text-xs text-slate-500">used on {itemList.length} accounts:</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {itemList.map(item => (
                                                <button
                                                    key={item.id}
                                                    onClick={() => {
                                                        const fullItem = items.find(i => i.id === item.id);
                                                        if (fullItem) openModal(fullItem);
                                                    }}
                                                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm rounded-lg border border-white/10 hover:border-indigo-500/50 transition-all"
                                                >
                                                    {item.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {health.old.length > 0 && (
                    <div className="glass-panel p-6">
                        <h3 className="text-sky-300 font-bold flex items-center gap-2 mb-4">
                            <Key size={20} />
                            Old Passwords ({'>'} 1 Year)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {health.old.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        const fullItem = items.find(i => i.id === item.id);
                                        if (fullItem) openModal(fullItem);
                                    }}
                                    className="bg-sky-500/5 border border-sky-500/10 hover:bg-sky-500/10 p-3 rounded-lg flex items-center justify-between group transition-all text-left"
                                >
                                    <span className="text-sky-100 font-medium">{item.name}</span>
                                    <span className="text-xs text-sky-500/80 group-hover:text-sky-400">
                                        Updated {new Date(item.date).toLocaleDateString()}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {health.weak.length > 0 && (
                    <div className="glass-panel p-6">
                        <h3 className="text-amber-300 font-bold flex items-center gap-2 mb-4">
                            <Key size={20} />
                            Weak Passwords
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {health.weak.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        const fullItem = items.find(i => i.id === item.id);
                                        if (fullItem) openModal(fullItem);
                                    }}
                                    className="bg-amber-500/5 border border-amber-500/10 hover:bg-amber-500/10 p-3 rounded-lg flex items-center justify-between group transition-all text-left"
                                >
                                    <span className="text-amber-100 font-medium">{item.name}</span>
                                    <span className="text-xs text-amber-500/80 group-hover:text-amber-400">Too short / Common</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <PasswordChallenge
                isOpen={challengeOpen}
                onClose={() => setChallengeOpen(false)}
                onSuccess={handleChallengeSuccess}
                title="Reveal Password"
                description="Enter your master password to reveal this reused password."
            />
        </div>
    );
};

export default SecurityDashboard;
