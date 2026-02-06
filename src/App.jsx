import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Vault from './components/Vault';
import Auth from './components/Auth';
import Generator from './components/Generator';

import ItemModal from './components/ItemModal';
import Settings from './components/Settings';
import SecurityDashboard from './components/SecurityDashboard';
import RecycleBin from './components/RecycleBin';
import EmergencyAccess from './components/EmergencyAccess';

import { AppProvider, useApp } from './context/AppProvider';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

const MainContent = () => {
    const { isAuthenticated, setIsAuthenticated, pendingLegacyRequest } = useApp();
    const [currentView, setCurrentView] = useState('vault');

    if (!isAuthenticated) {
        return <Auth onLogin={() => setIsAuthenticated(true)} />;
    }

    return (
        <div className="flex h-screen w-screen overflow-hidden selection:bg-indigo-500/30">
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute top-[20%] left-[10%] w-[500px] h-[500px] rounded-full bg-indigo-600/10 blur-[130px] animate-pulse-slow" />
                <div className="absolute bottom-[10%] right-[10%] w-[500px] h-[500px] rounded-full bg-sky-600/10 blur-[130px] animate-pulse-slow" style={{ animationDelay: '2s' }} />
            </div>

            <Sidebar currentView={currentView} setView={setCurrentView} />

            <main className="flex-1 h-full relative z-10 overflow-hidden flex flex-col bg-slate-950/50">
                {pendingLegacyRequest && (
                    <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        className="bg-red-500/10 border-b border-red-500/20 px-6 py-3 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3 text-red-400">
                            <AlertCircle size={18} />
                            <span className="text-sm font-medium">
                                Emergency Access Request Pending! (Expires {new Date(pendingLegacyRequest.expires_at).toLocaleDateString()})
                            </span>
                        </div>
                        <button
                            onClick={() => setCurrentView('legacy')}
                            className="text-xs font-bold text-red-400 underline hover:text-red-300"
                        >
                            Manage Request
                        </button>
                    </motion.div>
                )}

                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentView}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="h-full w-full"
                    >
                        {currentView === 'vault' && <Vault />}
                        {currentView === 'security' && <SecurityDashboard />}
                        {currentView === 'generator' && <Generator />}
                        {currentView === 'trash' && <RecycleBin />}
                        {currentView === 'legacy' && <EmergencyAccess />}
                        {currentView === 'settings' && <Settings />}
                        {currentView === 'notes' && (
                            <Vault
                                filterType="note"
                                title="Secure Notes"
                                description="Store your private information and sensitive data"
                            />
                        )}
                        {currentView === 'files' && (
                            <Vault
                                filterType="file"
                                title="Secure Files"
                                description="Manage your hardware-encrypted personal documents"
                            />
                        )}
                    </motion.div>
                </AnimatePresence>
            </main>

            <ItemModal />
        </div>
    );
};

import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';

function App() {
    return (
        <ErrorBoundary>
            <ToastProvider>
                <AppProvider>
                    <MainContent />
                </AppProvider>
            </ToastProvider>
        </ErrorBoundary>
    );
}

export default App;
