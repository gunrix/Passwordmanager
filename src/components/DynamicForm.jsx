import React, { useState } from 'react';
import { Plus, Trash2, Key, User, Globe, CreditCard, Hash, Calendar, ShieldCheck, MapPin, Phone, Mail, Cpu, Eye, EyeOff, Palette, Clock, FileText, Paperclip } from 'lucide-react';
import { getCardNetwork } from '../utils/cardUtils';

const DynamicForm = ({ type, data, onChange, onCustomFieldChange, onAddCustomField, onRemoveCustomField, onAttach, isNewItem }) => {

    const handleFieldChange = (field, value) => {
        onChange({ ...data, [field]: value });
    };

    const toggleSeedVisibility = () => {
        onChange({ ...data, showSeed: !data.showSeed });
    };

    const renderLoginFields = () => (
        <div className="space-y-4">
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <User size={14} /> Username / Email
                </label>
                <input
                    type="text"
                    value={data.username || ''}
                    onChange={(e) => handleFieldChange('username', e.target.value)}
                    className="glass-input w-full"
                    placeholder="e.g. jdoe@example.com"
                />
            </div>
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <Globe size={14} /> Website URL
                </label>
                <input
                    type="text"
                    value={data.url || ''}
                    onChange={(e) => handleFieldChange('url', e.target.value)}
                    className="glass-input w-full"
                    placeholder="https://example.com"
                />
            </div>
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <ShieldCheck size={14} /> TOTP Secret (Optional)
                </label>
                <input
                    type="password"
                    value={data.totp_secret || ''}
                    onChange={(e) => handleFieldChange('totp_secret', e.target.value)}
                    className="glass-input w-full"
                    placeholder="Base32 secret"
                />
            </div>
        </div>
    );

    const renderCardFields = () => (
        <div className="space-y-4">
            <div
                className={`w-full aspect-video rounded-2xl p-6 relative overflow-hidden shadow-lg transition-colors duration-500`}
                style={{ background: data.color || 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)' }}
            >
                <div className="absolute top-0 right-0 p-6 flex flex-col items-end gap-1">
                    <CreditCard size={32} className="text-white opacity-20" />
                    <span className="text-white font-black tracking-tighter text-xl italic opacity-80">
                        {getCardNetwork(data.number)}
                    </span>
                </div>
                <div className="h-full flex flex-col justify-between relative z-10">
                    <div className="text-white/80 font-mono tracking-widest text-lg md:text-xl pt-8">
                        {data.number || '•••• •••• •••• ••••'}
                    </div>
                    <div className="flex justify-between items-end text-white">
                        <div>
                            <div className="text-[10px] uppercase opacity-70 mb-1">Card Holder</div>
                            <div className="font-medium tracking-wide uppercase">{data.holder || 'YOUR NAME'}</div>
                        </div>
                        <div className="text-right">
                            <div className="text-[10px] uppercase opacity-70 mb-1">Expires</div>
                            <div className="font-mono">{data.expiry || 'MM/YY'}</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 mb-4">
                {['linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', 'linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%)', 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)', 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)', '#1e293b'].map((bg, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={() => handleFieldChange('color', bg)}
                        className={`w-8 h-8 rounded-full border-2 ${data.color === bg ? 'border-white' : 'border-transparent'}`}
                        style={{ background: bg }}
                    />
                ))}
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <CreditCard size={14} /> Card Number
                </label>
                <input
                    type="text"
                    value={data.number || ''}
                    onChange={(e) => handleFieldChange('number', e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim())}
                    className="glass-input w-full font-mono"
                    placeholder="0000 0000 0000 0000"
                    maxLength={19}
                />
            </div>
            <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                        <Calendar size={14} /> Expiry
                    </label>
                    <input
                        type="text"
                        value={data.expiry || ''}
                        onChange={(e) => handleFieldChange('expiry', e.target.value)}
                        className="glass-input w-full text-center"
                        placeholder="MM/YY"
                        maxLength={5}
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                        <Hash size={14} /> CVV
                    </label>
                    <input
                        type="password"
                        value={data.cvv || ''}
                        onChange={(e) => handleFieldChange('cvv', e.target.value)}
                        className="glass-input w-full text-center"
                        placeholder="123"
                        maxLength={4}
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                        <Hash size={14} /> PIN
                    </label>
                    <input
                        type="password"
                        value={data.pin || ''}
                        onChange={(e) => handleFieldChange('pin', e.target.value)}
                        className="glass-input w-full text-center"
                        placeholder="****"
                        maxLength={6}
                    />
                </div>
            </div>
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <User size={14} /> Cardholder Name
                </label>
                <input
                    type="text"
                    value={data.holder || ''}
                    onChange={(e) => handleFieldChange('holder', e.target.value.toUpperCase())}
                    className="glass-input w-full uppercase"
                    placeholder="JOHN DOE"
                />
            </div>
        </div>
    );

    const renderIdentityFields = () => {
        const subtype = data.identity_type || 'id_card';

        const renderSubtypeFields = () => {
            switch (subtype) {
                case 'passport':
                    return (
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2 col-span-2">
                                <label className="text-sm font-medium text-slate-400">Passport Number</label>
                                <input
                                    type="text"
                                    value={data.number || ''}
                                    onChange={(e) => handleFieldChange('number', e.target.value)}
                                    className="glass-input w-full"
                                    placeholder="Enter passport number"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-400">Issuing Country</label>
                                <input
                                    type="text"
                                    value={data.issuing_country || ''}
                                    onChange={(e) => handleFieldChange('issuing_country', e.target.value)}
                                    className="glass-input w-full"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-400">Place of Birth</label>
                                <input
                                    type="text"
                                    value={data.birth_place || ''}
                                    onChange={(e) => handleFieldChange('birth_place', e.target.value)}
                                    className="glass-input w-full"
                                />
                            </div>
                        </div>
                    );
                case 'drivers_license':
                    return (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-400">License Number</label>
                                <input
                                    type="text"
                                    value={data.license_number || ''}
                                    onChange={(e) => handleFieldChange('license_number', e.target.value)}
                                    className="glass-input w-full"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-400">Issuing State</label>
                                    <input
                                        type="text"
                                        value={data.state || ''}
                                        onChange={(e) => handleFieldChange('state', e.target.value)}
                                        className="glass-input w-full"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-400">Class</label>
                                    <input
                                        type="text"
                                        value={data.license_class || ''}
                                        onChange={(e) => handleFieldChange('license_class', e.target.value)}
                                        className="glass-input w-full"
                                        placeholder="e.g. C, AM"
                                    />
                                </div>
                            </div>
                        </div>
                    );
                case 'ssn':
                    return (
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-400">Social Security Number</label>
                            <input
                                type="password"
                                value={data.ssn || ''}
                                onChange={(e) => handleFieldChange('ssn', e.target.value)}
                                className="glass-input w-full text-center tracking-[0.5em]"
                                placeholder="000-00-0000"
                            />
                        </div>
                    );
                default:
                    return (
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-400">Identification Number</label>
                            <input
                                type="text"
                                value={data.id_number || ''}
                                onChange={(e) => handleFieldChange('id_number', e.target.value)}
                                className="glass-input w-full"
                                placeholder="Enter ID number"
                            />
                        </div>
                    );
            }
        };

        return (
            <div className="space-y-6">
                <div className="flex gap-2 p-1 bg-slate-900/50 rounded-xl border border-white/5">
                    {[
                        { id: 'id_card', label: 'ID Card', icon: User },
                        { id: 'passport', label: 'Passport', icon: Globe },
                        { id: 'drivers_license', label: 'License', icon: ShieldCheck },
                        { id: 'ssn', label: 'SSN', icon: FileText }
                    ].map(t => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => handleFieldChange('identity_type', t.id)}
                            className={`flex-1 flex flex-col items-center gap-1 py-3 px-1 rounded-lg transition-all ${subtype === t.id
                                ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                                : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                        >
                            <t.icon size={18} />
                            <span className="text-[10px] font-bold uppercase tracking-wider">{t.label}</span>
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-400">Title</label>
                        <select
                            value={data.title || 'Mr.'}
                            onChange={(e) => handleFieldChange('title', e.target.value)}
                            className="glass-input w-full"
                        >
                            <option>Mr.</option>
                            <option>Mrs.</option>
                            <option>Ms.</option>
                            <option>Dr.</option>
                        </select>
                    </div>
                    <div className="col-span-2 space-y-2">
                        <label className="text-sm font-medium text-slate-400">Full Name</label>
                        <input
                            type="text"
                            value={data.full_name || ''}
                            onChange={(e) => handleFieldChange('full_name', e.target.value)}
                            className="glass-input w-full"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                            <Mail size={14} /> Email
                        </label>
                        <input
                            type="email"
                            value={data.email || ''}
                            onChange={(e) => handleFieldChange('email', e.target.value)}
                            className="glass-input w-full"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                            <Phone size={14} /> Phone
                        </label>
                        <input
                            type="text"
                            value={data.phone || ''}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            className="glass-input w-full"
                        />
                    </div>
                </div>

                <div className="pt-4 border-t border-white/5">
                    {renderSubtypeFields()}
                </div>

                <div className="p-4 bg-slate-900/30 rounded-2xl border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                                <Clock size={20} />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-200">Set Reminder</h4>
                                <p className="text-[10px] text-slate-500">Get notified before expiration</p>
                            </div>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-400">Expiry Date</label>
                            <input
                                type="date"
                                value={data.expiry_date || ''}
                                onChange={(e) => handleFieldChange('expiry_date', e.target.value)}
                                className="glass-input w-full"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-400">Remind Me</label>
                            <select
                                value={data.reminder || 'none'}
                                onChange={(e) => handleFieldChange('reminder', e.target.value)}
                                className="glass-input w-full"
                            >
                                <option value="none">No reminder</option>
                                <option value="30_days">30 days before</option>
                                <option value="15_days">15 days before</option>
                                <option value="7_days">7 days before</option>
                                <option value="1_day">1 day before</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                        <MapPin size={14} /> Address
                    </label>
                    <textarea
                        value={data.address || ''}
                        onChange={(e) => handleFieldChange('address', e.target.value)}
                        className="glass-input w-full min-h-[80px]"
                        placeholder="Full address for autofill..."
                    />
                </div>
            </div>
        );
    };

    const renderCryptoFields = () => (
        <div className="space-y-4">
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <Cpu size={14} /> Wallet Type
                </label>
                <select
                    value={data.wallet_type || 'Bitcoin'}
                    onChange={(e) => handleFieldChange('wallet_type', e.target.value)}
                    className="glass-input w-full"
                >
                    <option value="Bitcoin">Bitcoin (BTC)</option>
                    <option value="Ethereum">Ethereum (ETH)</option>
                    <option value="Solana">Solana (SOL)</option>
                    <option value="USDT">Tether (USDT)</option>
                    <option value="Other">Other</option>
                </select>
            </div>
            <div className="space-y-2">
                <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                    <Hash size={14} /> Public Address
                </label>
                <input
                    type="text"
                    value={data.address || ''}
                    onChange={(e) => handleFieldChange('address', e.target.value)}
                    className="glass-input w-full font-mono text-xs"
                    placeholder="0x..."
                />
            </div>
            <div className="space-y-2">
                <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-slate-400 flex items-center gap-2">
                        <Key size={14} /> Recovery Phrase (Seed)
                    </label>
                    <button
                        type="button"
                        onClick={toggleSeedVisibility}
                        className="text-xs text-indigo-400 hover:text-white flex items-center gap-1"
                    >
                        {data.showSeed ? <EyeOff size={12} /> : <Eye size={12} />}
                        {data.showSeed ? 'Hide' : 'Show'}
                    </button>
                </div>
                <textarea
                    value={data.seed || ''}
                    onChange={(e) => handleFieldChange('seed', e.target.value)}
                    className={`glass-input w-full min-h-[100px] font-mono transition-all ${!data.showSeed ? 'text-transparent bg-slate-800/80 select-none' : ''}`}
                    placeholder="word1 word2 word3..."
                    spellCheck="false"
                    style={{ textShadow: !data.showSeed ? '0 0 10px rgba(255,255,255,0.5)' : 'none' }}
                />
            </div>
        </div>
    );

    const renderFileFields = () => (
        <div className="space-y-6">
            <div
                onClick={() => onAttach && onAttach()}
                className="p-8 border-2 border-dashed border-white/10 rounded-3xl text-center transition-all group relative hover:border-indigo-500/50 hover:bg-indigo-500/5 cursor-pointer"
            >
                <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-400 group-hover:scale-110 transition-transform">
                    <Paperclip size={32} />
                </div>
                <h3 className="text-white font-bold mb-2">Secure File Storage</h3>
                <p className="text-slate-500 text-sm mb-6 max-w-[240px] mx-auto leading-relaxed">
                    Upload any sensitive document. It will be encrypted before storage.
                </p>
                <div className="text-xs text-slate-400 italic bg-white/5 py-2 px-4 rounded-full inline-block">
                    Universal format support (Any type)
                </div>

                <p className="mt-8 text-xs text-slate-500 font-mono">
                    {isNewItem ? 'Files will be encrypted and saved automatically.' : 'Click here to upload or use the "Files" tab.'}
                </p>
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            {type === 'login' && renderLoginFields()}
            {type === 'card' && renderCardFields()}
            {type === 'identity' && renderIdentityFields()}
            {type === 'crypto' && renderCryptoFields()}
            {type === 'file' && renderFileFields()}
            {type === 'note' && (
                <div className="text-slate-500 italic text-sm">
                    Enter your secure note below.
                </div>
            )}

            <div className="pt-4 border-t border-white/5">
                <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Custom Fields</h4>
                    <button
                        type="button"
                        onClick={onAddCustomField}
                        className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center gap-1 transition-colors"
                    >
                        <Plus size={14} /> Add Field
                    </button>
                </div>

                <div className="space-y-3">
                    {(data.custom_fields || []).map((field, idx) => (
                        <div key={idx} className="flex gap-2 items-start">
                            <input
                                type="text"
                                placeholder="Label"
                                value={field.label}
                                onChange={(e) => onCustomFieldChange(idx, 'label', e.target.value)}
                                className="glass-input flex-1 py-1.5 text-xs"
                            />
                            <input
                                type="text"
                                placeholder="Value"
                                value={field.value}
                                onChange={(e) => onCustomFieldChange(idx, 'value', e.target.value)}
                                className="glass-input flex-[1.5] py-1.5 text-xs"
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveCustomField(idx)}
                                className="p-2 text-slate-600 hover:text-red-400 transition-colors"
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                    {(!data.custom_fields || data.custom_fields.length === 0) && (
                        <p className="text-xs text-slate-600 italic">No custom fields added yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default DynamicForm;
