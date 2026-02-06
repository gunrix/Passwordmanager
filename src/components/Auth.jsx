import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Unlock, Loader2, AlertCircle, Shield, Lock, Cpu } from 'lucide-react';

const Auth = ({ onLogin }) => {
    const [isSetup, setIsSetup] = useState(false);
    const [isDeviceBound, setIsDeviceBound] = useState(false);
    const [loading, setLoading] = useState(true);
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [requires2FA, setRequires2FA] = useState(false);
    const [isClaiming, setIsClaiming] = useState(false);
    const [requesterInfo, setRequesterInfo] = useState('');

    const handleStartClaim = async () => {
        if (!requesterInfo.trim()) return;
        try {
            await window.api.legacy.startRequest(requesterInfo);
            alert("Emergency access request initiated. Access will be granted after the security delay if not denied by the owner.");
            setIsClaiming(false);
        } catch (err) {
            setError("Failed to start request: " + err.message);
        }
    };

    useEffect(() => {
        if (!window.api) {
            setError("Electron API (window.api) is missing. Preload failed?");
            setLoading(false);
            return;
        }
        checkStatus();
    }, []);

    const checkStatus = async () => {
        try {
            const status = await window.api.auth.checkStatus();
            setIsSetup(status.isSetup);
            setIsDeviceBound(status.isDeviceBound);
            setLoading(false);
            if (status.isAuthenticated) onLogin();
        } catch (e) {
            console.error("Auth check failed:", e);
            setError("Failed to connect to backend: " + e.message);
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (requires2FA) {
            try {
                const isValid = await window.api.auth.verify2FA(password);
                if (isValid) {
                    onLogin();
                } else {
                    setError('Invalid 2FA Code');
                }
            } catch (err) {
                console.error(err);
                setError('Verification failed');
            }
            return;
        }

        if (!isSetup) {
            if (password !== confirm) {
                setError('Passwords do not match');
                return;
            }
            await window.api.auth.setup(password);
            onLogin();
        } else {
            const res = await window.api.auth.login(password);
            if (res.requires2FA) {
                setRequires2FA(true);
                setPassword('');
                setError('');
            } else if (res.success) {
                onLogin();
            } else {
                setError(res.error || 'Invalid password');
            }
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white gap-4">
                <Loader2 className="animate-spin text-indigo-500" size={48} />
                <div className="text-xl font-light tracking-wide opacity-80">Initializing Security Core...</div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-950 relative overflow-hidden">
            <div className="absolute inset-0">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse-slow" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px] animate-pulse-slow" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full max-w-md bg-white/5 backdrop-blur-2xl border border-white/10 p-10 rounded-3xl shadow-2xl relative z-10"
            >
                <div className="flex justify-center mb-12 group relative">
                    <div className="absolute inset-0 bg-indigo-500/60 blur-[120px] scale-150 animate-pulse-slow" />
                    <div className="absolute inset-0 bg-purple-500/40 blur-[60px] scale-110" />

                    <img
                        src="/favicon.png"
                        alt="Password Manager"
                        className="w-[280px] h-auto relative z-10 drop-shadow-[0_0_50px_rgba(99,102,241,0.6)] transition-transform duration-700 group-hover:scale-105 pointer-events-none"
                    />
                </div>
                <h2 className="text-3xl font-bold text-white mt-10 mb-2 tracking-tight">
                    {requires2FA ? 'Two-Factor Auth' : (isSetup ? 'Welcome Back' : 'Setup Master Access')}
                </h2>
                <p className="text-slate-400 text-sm">
                    {requires2FA ? 'Enter the code from your authenticator app.' : (isSetup ? 'Enter your credentials to unlock the vault.' : 'This password encrypts your local database.')}
                </p>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <input
                            type={requires2FA ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={requires2FA ? "000 000" : "Master Password"}
                            className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-5 py-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                            autoFocus={requires2FA}
                        />

                        {!isSetup && password.length > 0 && (
                            <div className="px-1">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Security Strength</span>
                                    <span className={`text-[10px] font-bold uppercase ${password.length >= 12 ? 'text-green-500' : password.length >= 8 ? 'text-amber-500' : 'text-red-500'}`}>
                                        {password.length >= 12 ? 'Excellent' : password.length >= 8 ? 'Good' : 'Weak'}
                                    </span>
                                </div>
                                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                                    <motion.div
                                        className={`h-full ${password.length >= 12 ? 'bg-green-500' : password.length >= 8 ? 'bg-amber-500' : 'bg-red-500'}`}
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min((password.length / 12) * 100, 100)}%` }}
                                    />
                                </div>
                            </div>
                        )}

                        {!isSetup && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}>
                                <input
                                    type="password"
                                    value={confirm}
                                    onChange={(e) => setConfirm(e.target.value)}
                                    placeholder="Confirm Password"
                                    className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-5 py-4 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                                />
                            </motion.div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 py-2">
                        {isDeviceBound && (
                            <div className="px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center gap-1.5">
                                <Cpu size={10} className="text-indigo-400" />
                                <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">Hardware Bound</span>
                            </div>
                        )}
                        {!isDeviceBound && !loading && isSetup && (
                            <div className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center gap-1.5">
                                <AlertCircle size={10} className="text-amber-500" />
                                <span className="text-[9px] font-bold text-amber-500 uppercase tracking-widest">Migration Recommended</span>
                            </div>
                        )}
                        <div className="px-2 py-1 bg-green-500/10 border border-green-500/20 rounded-lg flex items-center gap-1.5">
                            <Shield size={10} className="text-green-500" />
                            <span className="text-[9px] font-bold text-green-500 uppercase tracking-widest">PBKDF2-SHA512 Active</span>
                        </div>
                        <div className="px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center gap-1.5">
                            <Lock size={10} className="text-indigo-500" />
                            <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest">AES-256-GCM Hardware</span>
                        </div>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm flex items-center gap-2"
                        >
                            <AlertCircle size={16} />
                            <span>{error}</span>
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-4 rounded-xl transition-all shadow-lg shadow-indigo-500/25 active:scale-95 text-lg"
                    >
                        {requires2FA ? 'Verify Code' : (isSetup ? 'Unlock Vault' : 'Secure Database')}
                    </button>

                    {isSetup && !requires2FA && (
                        <div className="pt-4 text-center">
                            <button
                                type="button"
                                onClick={() => setIsClaiming(!isClaiming)}
                                className="text-slate-500 hover:text-indigo-400 text-xs transition-colors"
                            >
                                {isClaiming ? "Back to Login" : "Emergency Access Needed?"}
                            </button>
                        </div>
                    )}

                    {isClaiming && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            className="pt-6 space-y-4 border-t border-white/5 mt-6"
                        >
                            <div className="bg-indigo-500/10 p-4 rounded-xl text-xs text-indigo-300 border border-indigo-500/20">
                                Enter your contact information to initiate an emergency access request. The vault owner will be notified.
                            </div>
                            <input
                                type="text"
                                value={requesterInfo}
                                onChange={(e) => setRequesterInfo(e.target.value)}
                                placeholder="Your Name or Email"
                                className="w-full bg-slate-900/50 border border-white/5 rounded-xl px-4 py-3 text-white placeholder-slate-600 text-sm outline-none focus:border-indigo-500"
                            />
                            <button
                                type="button"
                                onClick={handleStartClaim}
                                className="w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl text-sm font-medium transition-all"
                            >
                                Start Access Request
                            </button>
                        </motion.div>
                    )}
                </form>
            </motion.div >
        </div >
    );
};

export default Auth;
