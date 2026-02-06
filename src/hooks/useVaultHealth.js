import { useState, useCallback, useEffect } from 'react';
import { useApp } from '../context/AppProvider';
import { analyzeVault } from '../utils/analyzeVault';

export const useVaultHealth = () => {
    const { items, isAuthenticated } = useApp();
    const [health, setHealth] = useState(null);
    const [breachStatus, setBreachStatus] = useState({});
    const [isScanning, setIsScanning] = useState(false);

    useEffect(() => {
        setHealth(analyzeVault(items));
    }, [items]);

    const scanForBreaches = useCallback(async () => {
        if (!isAuthenticated) return;
        setIsScanning(true);
        const results = {};

        const loginItems = items.filter(i => i.type === 'login' && i.secure_data?.password);

        for (const item of loginItems) {
            try {
                const count = await window.api.auth.checkBreach(item.secure_data.password);
                if (count > 0) {
                    results[item.id] = count;
                }
            } catch (e) {
                console.error("Scan failed for item", item.id, e);
            }
        }

        setBreachStatus(results);
        setIsScanning(false);
        return results;
    }, [items, isAuthenticated]);

    return {
        health,
        breachStatus,
        scanForBreaches,
        isScanning
    };
};
