import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Shield, Clock, Clipboard, FileJson, AlertTriangle,
    LogOut, Smartphone, CheckCircle2, Lock, Loader2, Cpu
} from 'lucide-react';
import { useApp } from '../context/AppProvider';
import { useToast } from './Toast';
import ImportUI from './ImportUI';
import Modal from './Modal';
import PasswordChallenge from './PasswordChallenge';

const Settings = () => {
    const { setIsAuthenticated, isTravelMode, toggleTravelMode } = useApp();
    const [autoLock, setAutoLock] = useState('15');
    const [clearClipboard, setClearClipboard] = useState('30');
    const [view, setView] = useState('main');


    const [is2FAEnabled, setIs2FAEnabled] = useState(false);
    const [show2FAModal, setShow2FAModal] = useState(false);
    const [qrData, setQrData] = useState(null);
    const [twoFACode, setTwoFACode] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);


    const [showTravelChallenge, setShowTravelChallenge] = useState(false);

    const { success, error } = useToast();

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        if (window.api && window.api.settings) {
            const lock = await window.api.settings.get('auto_lock');
            const clip = await window.api.settings.get('clear_clipboard');
            const faEnabled = await window.api.settings.get('2fa_enabled');
            if (lock) setAutoLock(lock);
            if (clip) setClearClipboard(clip);
            if (faEnabled === 'true') setIs2FAEnabled(true);
        }
    };

    const saveSetting = async (key, value) => {
        if (window.api && window.api.settings) {
            await window.api.settings.set(key, value);
        }
    };

    const handleAutoLockChange = (e) => {
        const val = e.target.value;
        setAutoLock(val);
        saveSetting('auto_lock', val);
    };

    const handleClipboardChange = (e) => {
        const val = e.target.value;
        setClearClipboard(val);
        saveSetting('clear_clipboard', val);
    };

    const start2FASetup = async () => {
        setQrData(null);
        setShow2FAModal(true);
        setTwoFACode('');
        try {
            const data = await window.api.auth.setup2FA();
            setQrData(data);
        } catch (e) {
            console.error(e);
            error("Failed to start 2FA setup");
            setShow2FAModal(false);
        }
    };

    const confirm2FA = async () => {
        if (!qrData) return;
        setIsVerifying(true);
        try {
            const result = await window.api.auth.enable2FA({
                secret: qrData.secret,
                token: twoFACode
            });
            if (result) {
                setIs2FAEnabled(true);
                setShow2FAModal(false);
                success("2FA Enabled Successfully!");
                await saveSetting('2fa_enabled', 'true');
            } else {
                error("Invalid confirmation code");
            }
        } catch (e) {
            console.error(e);
            error("Verification failed");
        } finally {
            setIsVerifying(false);
        }
    };

    const handleTravelToggleRequest = () => {
        setShowTravelChallenge(true);
    };

    const handleTravelChallengeSuccess = async () => {
        const result = await toggleTravelMode();
        if (result) {
            setShowTravelChallenge(false);
        }
    };

    const handleImportFile = async (file) => {
        const text = await file.text();
        const { parseCSV } = await import('../utils/csvParser');
        const items = parseCSV(text);

        if (items.length === 0) {
            error("No items found or invalid CSV format.");
            return;
        }

        try {
            const result = await window.api.vault.import(items);
            if (result.success) {
                success(`Successfully imported ${result.count} items!`);
                if (window.location.reload) window.location.reload();
            }
        } catch (err) {
            console.error(err);
            error("Import failed");
        }
    };

    const handleExport = async () => {
        try {
            const items = await window.api.vault.export();


            const headers = ['name', 'url', 'username', 'password', 'notes', 'type'];
            const csvRows = [headers.join(',')];

            for (const item of items) {
                const values = headers.map(header => {
                    const val = item[header] || '';
                    return `"${val.toString().replace(/"/g, '""')}"`;
                });
                csvRows.push(values.join(','));
            }

            const csvContent = csvRows.join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'password_manager_export.csv');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            success("Export successful! Backup saved.");
        } catch (e) {
            console.error("Export failed", e);
            error("Failed to export vault data.");
        }
    };

    if (view === 'import') {
        return <ImportUI onBack={() => setView('main')} onImportFile={handleImportFile} />;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-8 max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar"
        >
            <h1 className="text-3xl font-bold text-white mb-8">Settings</h1>


            <section className="mb-10">
                <div className="flex items-center gap-2 mb-4">
                    <Shield size={20} className="text-indigo-400" />
                    <h2 className="text-xl font-semibold text-slate-200">Security Enforcement</h2>
                </div>

                <div className="glass-panel p-6 rounded-2xl space-y-6">

                    <div className="flex items-center justify-between">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1">Auto-Lock Vault</label>
                            <p className="text-sm text-slate-500">Lock application after period of inactivity</p>
                        </div>
                        <select
                            value={autoLock}
                            onChange={handleAutoLockChange}
                            className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                        >
                            <option value="5">5 Minutes</option>
                            <option value="15">15 Minutes</option>
                            <option value="30">30 Minutes</option>
                            <option value="60">1 Hour</option>
                            <option value="0">Never</option>
                        </select>
                    </div>


                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1 flex items-center gap-2">
                                Travel Mode
                                {isTravelMode && <span className="bg-sky-500/20 text-sky-300 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full tracking-wider">Active</span>}
                            </label>
                            <p className="text-sm text-slate-500">Hide sensitive items (Requires Master Password)</p>
                        </div>
                        <button
                            onClick={handleTravelToggleRequest}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isTravelMode ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20' : 'bg-slate-700'}`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-sm ${isTravelMode ? 'translate-x-6' : 'translate-x-1'}`}
                            />
                        </button>
                    </div>


                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1">Clear Clipboard</label>
                            <p className="text-sm text-slate-500">Securely clear copied passwords after use</p>
                        </div>
                        <select
                            value={clearClipboard}
                            onChange={handleClipboardChange}
                            className="bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                        >
                            <option value="10">10 Seconds</option>
                            <option value="30">30 Seconds</option>
                            <option value="60">1 Minute</option>
                        </select>
                    </div>


                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1 flex items-center gap-2">
                                Two-Factor Authentication (2FA)
                                {is2FAEnabled && <span className="bg-emerald-500/20 text-emerald-300 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full tracking-wider">Enabled</span>}
                            </label>
                            <p className="text-sm text-slate-500">Add an extra layer of protection to your account</p>
                        </div>
                        <div className="flex gap-2">
                            {is2FAEnabled ? (
                                <div className="flex items-center gap-2 text-emerald-500 font-medium text-sm px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                    <CheckCircle2 size={16} /> Protected
                                </div>
                            ) : (
                                <button
                                    onClick={start2FASetup}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
                                >
                                    Enable
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </section>


            <Modal
                isOpen={show2FAModal}
                onClose={() => setShow2FAModal(false)}
                title="Secure Two-Factor setup"
            >
                {!qrData ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <Loader2 className="animate-spin text-indigo-500" size={32} />
                        <span className="text-slate-500 text-sm italic">Generating Security Code...</span>
                    </div>
                ) : (
                    <div className="space-y-8">
                        <div className="bg-white p-4 rounded-2xl w-fit mx-auto shadow-2xl ring-8 ring-white/5">
                            <img src={qrData.qr} alt="2FA QR Code" className="w-48 h-48 rounded-lg" />
                        </div>
                        <div className="text-center space-y-2">
                            <p className="text-slate-300 font-semibold">Scan QR Code</p>
                            <p className="text-slate-500 text-xs px-2 leading-relaxed">
                                Scan this code with your authenticator app (e.g., Raivo, Authy, or Google Authenticator).
                            </p>
                        </div>

                        <div className="space-y-3">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block text-center">Verify 6-Digit Code</label>
                            <input
                                autoFocus
                                type="text"
                                value={twoFACode}
                                onChange={(e) => setTwoFACode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="000 000"
                                className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-4 text-center text-3xl font-mono text-white outline-none focus:border-indigo-500 transition-all shadow-inner tracking-[0.2em]"
                            />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={() => setShow2FAModal(false)}
                                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-4 rounded-xl font-semibold transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirm2FA}
                                disabled={twoFACode.length !== 6 || isVerifying}
                                className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-4 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                            >
                                {isVerifying ? <Loader2 size={18} className="animate-spin" /> : <Smartphone size={18} />}
                                {isVerifying ? 'Verifying...' : 'Enable 2FA'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>


            <PasswordChallenge
                isOpen={showTravelChallenge}
                onClose={() => setShowTravelChallenge(false)}
                onSuccess={handleTravelChallengeSuccess}
                title="Identity Verification"
                description="To toggle Travel Mode, we must verify you are the vault owner. Please enter your master password."
            />


            <section className="mb-10">
                <div className="flex items-center gap-2 mb-4">
                    <FileJson size={20} className="text-indigo-400" />
                    <h2 className="text-xl font-semibold text-slate-200">Data Management</h2>
                </div>
                <div className="glass-panel p-6 rounded-2xl space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1">Export Encrypted Data</label>
                            <p className="text-sm text-slate-500">Download your vault for manual backups</p>
                        </div>
                        <button onClick={handleExport} className="border border-white/10 hover:bg-white/5 text-slate-400 hover:text-white px-4 py-2 rounded-lg transition-colors font-medium">
                            Export CSV
                        </button>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/5 pt-6">
                        <div>
                            <label className="block text-slate-300 font-medium mb-1">Import External Vault</label>
                            <p className="text-sm text-slate-500">Import your passwords from other managers</p>
                        </div>
                        <button onClick={() => setView('import')} className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors border border-white/5">
                            Open Importer
                        </button>
                    </div>
                </div>
            </section>


            <section className="mt-16 text-center">
                <div className="inline-flex flex-col items-center gap-3 group">
                    <div className="relative">
                        <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-30 group-hover:opacity-60 transition-opacity" />
                        <img src="/icon.png" alt="Logo" className="w-12 h-12 relative z-10 rounded-xl shadow-lg" />
                    </div>
                    <div className="opacity-40">
                        <h4 className="text-white font-bold tracking-widest text-xs uppercase mb-1">Password Manager Security Suite v1.1.5</h4>
                        <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                            <Shield size={10} /> Local-Only Secure
                        </div>
                    </div>
                </div>
            </section>

        </motion.div>
    );
};

export default Settings;
