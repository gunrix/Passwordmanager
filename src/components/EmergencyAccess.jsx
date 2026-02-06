import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Clock, Mail, AlertTriangle, UserCheck, XCircle } from 'lucide-react';
import { useApp } from '../context/AppProvider';

const EmergencyAccess = () => {
    const [status, setStatus] = useState(null);
    const [contact, setContact] = useState('');
    const [delay, setDelay] = useState(7);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        loadStatus();
    }, []);

    const loadStatus = async () => {
        const res = await window.api.legacy.getStatus();
        setStatus(res.request);
        setContact(res.settings.contact || '');
        setDelay(res.settings.delay);
    };

    const handleSave = async () => {
        setIsSaving(true);
        await window.api.legacy.setup({ contact, delay });
        setIsSaving(false);
        alert("Emergency access settings saved.");
    };

    const handleDeny = async (id) => {
        if (!confirm("Deny this emergency access request?")) return;
        await window.api.legacy.denyRequest(id);
        loadStatus();
    };

    return (
        <div className="p-8 max-w-4xl mx-auto h-full overflow-y-auto custom-scrollbar">
            <h1 className="text-3xl font-bold text-white mb-8">Digital Legacy</h1>

            {status && status.status === 'pending' && (
                <div className="bg-amber-500/10 border border-amber-500/50 rounded-2xl p-6 mb-8 flex items-start gap-4">
                    <div className="p-3 bg-amber-500/20 rounded-xl text-amber-500">
                        <AlertTriangle size={24} />
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-white mb-1">Emergency Access Requested!</h3>
                        <p className="text-slate-300 text-sm mb-4">
                            Someone is claiming access to your vault. Request expires on:
                            <span className="font-bold text-amber-400 ml-1">
                                {new Date(status.expires_at).toLocaleString()}
                            </span>
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => handleDeny(status.id)}
                                className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                            >
                                Deny Request
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <section className="space-y-6">
                    <div className="glass-panel p-6 rounded-2xl">
                        <h2 className="text-xl font-semibold text-slate-200 mb-6 flex items-center gap-2">
                            <Shield size={20} className="text-indigo-400" />
                            Emergency Contact
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-slate-400 text-sm mb-2">Trusted Person's Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                                    <input
                                        type="email"
                                        value={contact}
                                        onChange={(e) => setContact(e.target.value)}
                                        placeholder="trusted@example.com"
                                        className="glass-input w-full pl-10"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-400 text-sm mb-2">Access Delay (Days)</label>
                                <div className="relative">
                                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                                    <input
                                        type="number"
                                        value={delay}
                                        onChange={(e) => setDelay(e.target.value)}
                                        min="1"
                                        max="30"
                                        className="glass-input w-full pl-10"
                                    />
                                </div>
                                <p className="text-[11px] text-slate-500 mt-2">
                                    After a request is made, you will have this many days to deny it before access is granted.
                                </p>
                            </div>

                            <button
                                onClick={handleSave}
                                disabled={isSaving}
                                className="w-full btn-primary py-3 mt-4"
                            >
                                {isSaving ? 'Saving...' : 'Update Settings'}
                            </button>
                        </div>
                    </div>
                </section>

                <section className="space-y-6 text-slate-400 text-sm leading-relaxed">
                    <div className="p-6">
                        <h3 className="text-slate-200 font-bold mb-3 uppercase tracking-wider text-xs">How it works</h3>
                        <p className="mb-4">
                            Digital Legacy ensures your loved ones can access your secure data in case of an emergency. This is a local-only implementation:
                        </p>
                        <ul className="space-y-3 list-disc pl-4">
                            <li>You designate a trusted email address.</li>
                            <li>A requester uses this email to "Claim Access" locally on this app.</li>
                            <li>A countdown timer starts (e.g., 7 days).</li>
                            <li>If you open the app during this time, you'll be alerted and can <span className="text-red-400">DENY</span> the request.</li>
                            <li>If the timer expires without your intervention, the requester gains full access.</li>
                        </ul>
                        <div className="mt-8 p-4 bg-indigo-500/5 rounded-xl border border-indigo-500/10">
                            <p className="text-indigo-300 italic">
                                Note: Since the vault is locally encrypted, the requester MUST have physical access to this computer and the app to initiate and complete this process.
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default EmergencyAccess;
