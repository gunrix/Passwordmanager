import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Loader2, AlertCircle } from 'lucide-react';
import Modal from './Modal';

const PasswordChallenge = ({ isOpen, onClose, onSuccess, title = "Master Password Required", description = "Enter your master password to continue." }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setPassword('');
            setError('');
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsVerifying(true);

        try {
            const result = await window.api.auth.verifyPassword(password);
            const isValid = typeof result === 'object' ? result.success : result;

            if (isValid) {
                onSuccess();
                onClose();
            } else {
                if (result.debug) {
                    console.error("[AUTH DEBUG]", result.debug);
                    alert(`Debug Error: ${result.debug}`);
                }
                setError("Verification failed" + (result.debug ? " (See Alert)" : ""));
            }
        } catch (err) {
            setError("Verification failed");
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex items-center gap-4 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl mb-4">
                    <Shield className="text-indigo-400 shrink-0" size={24} />
                    <p className="text-sm text-indigo-300">
                        {description}
                    </p>
                </div>

                <div className="space-y-4">
                    <input
                        ref={inputRef}
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Master Password"
                        className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-5 py-4 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-all shadow-inner"
                    />

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-xs flex items-center gap-2"
                        >
                            <AlertCircle size={14} />
                            <span>{error}</span>
                        </motion.div>
                    )}
                </div>

                <div className="flex gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl font-medium transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={!password || isVerifying}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2"
                    >
                        {isVerifying ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
                        {isVerifying ? 'Verifying...' : 'Authorize'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default PasswordChallenge;
