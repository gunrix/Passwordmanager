const { app, BrowserWindow, ipcMain, shell, safeStorage, nativeImage } = require('electron');
const path = require('path');
const { getDb, initDatabase } = require('./db');
const { deriveKey, decrypt, zeroBuffer } = require('./crypto');
const { registerItemHandlers, setEncryptionKey } = require('./handlers/itemHandler');
const { registerTagHandlers } = require('./handlers/tagHandler');
const { registerLegacyHandlers } = require('./handlers/legacyHandler');
const crypto = require('crypto');
const { authenticator } = require('otplib');
const QRCode = require('qrcode');
const BreachScanner = require('./services/breachScanner');

if (app.isPackaged) {
    setInterval(() => {
        BrowserWindow.getAllWindows().forEach(w => {
            if (w.webContents.isDevToolsOpened()) app.quit();
        });
    }, 1000);
}

function getMachineSecret() {
    if (!safeStorage.isEncryptionAvailable()) return Buffer.alloc(0);

    let storedSecret = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('machine_secret_blob');

    if (!storedSecret) {
        const secret = crypto.randomBytes(32);
        const encrypted = safeStorage.encryptString(secret.toString('hex')).toString('hex');
        getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('machine_secret_blob', encrypted);
        return secret;
    }

    try {
        const decryptedHex = safeStorage.decryptString(Buffer.from(storedSecret.value, 'hex'));
        return Buffer.from(decryptedHex, 'hex');
    } catch (e) {
        console.error("Machine secret decryption failed. Portability issue?");
        return Buffer.alloc(0);
    }
}

authenticator.options = { window: 1 };

if (app.isPackaged) {
    app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService,Notifications');
    app.commandLine.appendSwitch('disable-background-networking');
    app.commandLine.appendSwitch('disable-domain-reliability');
}

const isDev = !app.isPackaged;

let mainWindow;
let memoryEncryptionKey = null;
let pendingEncryptionKey = null;

function registerAuthHandlers() {
    ipcMain.handle('auth:check-status', () => {
        try {
            const row = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('master_hash');
            const machineRow = getDb().prepare("SELECT 1 FROM auth WHERE key = ?").get('machine_secret_blob');
            return {
                isSetup: !!row,
                isAuthenticated: !!memoryEncryptionKey,
                isDeviceBound: !!machineRow
            };
        } catch (e) {
            console.error("Auth status check failed:", e);
            return { isSetup: false, isAuthenticated: false, isDeviceBound: false };
        }
    });

    ipcMain.handle('auth:setup', async (_, masterPassword) => {
        const salt = crypto.randomBytes(32).toString('hex');

        const hash = crypto.pbkdf2Sync(masterPassword, salt, 600000, 32, 'sha512').toString('hex');
        const encryptionSalt = crypto.randomBytes(32).toString('hex');

        const encHash = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(hash).toString('hex') : hash;
        const encSalt = safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(salt).toString('hex') : salt;

        getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('master_hash', encHash);
        getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('master_salt', encSalt);
        getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('encryption_salt', encryptionSalt);

        const machineSecret = getMachineSecret();
        const key = deriveKey(masterPassword + (machineSecret.length ? machineSecret.toString('hex') : ''), encryptionSalt);

        memoryEncryptionKey = key;
        setEncryptionKey(key);
        zeroBuffer(machineSecret);
        return true;
    });

    let failedAttempts = 0;
    ipcMain.handle('auth:login', async (_, masterPassword) => {
        if (failedAttempts > 0) {
            await new Promise(resolve => setTimeout(resolve, Math.min(failedAttempts * 1000, 5000)));
        }

        const saltRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('master_salt');
        const hashRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('master_hash');
        const encSaltRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('encryption_salt');

        if (!saltRow || !hashRow) return { success: false };

        let masterSalt = saltRow.value;
        let masterHash = hashRow.value;

        if (safeStorage.isEncryptionAvailable()) {
            try {
                masterSalt = safeStorage.decryptString(Buffer.from(saltRow.value, 'hex'));
                masterHash = safeStorage.decryptString(Buffer.from(hashRow.value, 'hex'));
            } catch (e) {
                masterSalt = saltRow.value;
                masterHash = hashRow.value;
            }
        }

        let isValid = false;

        const pbkdf2Hash = crypto.pbkdf2Sync(masterPassword, masterSalt, 600000, 32, 'sha512').toString('hex');
        if (pbkdf2Hash === masterHash) {
            isValid = true;
        } else {
            const legacyHash = crypto.createHash('sha256').update(masterPassword + masterSalt).digest('hex');
            if (legacyHash === masterHash) {
                isValid = true;
            }
        }

        if (isValid) {
            if (safeStorage.isEncryptionAvailable() && masterSalt === saltRow.value) {
                try {
                    const encHash = safeStorage.encryptString(masterHash).toString('hex');
                    const encSalt = safeStorage.encryptString(masterSalt).toString('hex');
                    getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('master_hash', encHash);
                    getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('master_salt', encSalt);

                } catch (e) {
                    console.error("Metadata migration failed:", e);
                }
            }

            const eSalt = encSaltRow ? encSaltRow.value : masterSalt;

            const hasMachineBlob = getDb().prepare("SELECT 1 FROM auth WHERE key = ?").get('machine_secret_blob');
            const machineSecret = hasMachineBlob ? getMachineSecret() : Buffer.alloc(0);

            const key = deriveKey(masterPassword + (machineSecret.length ? machineSecret.toString('hex') : ''), eSalt);
            zeroBuffer(machineSecret);

            const faSecret = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('2fa_secret');
            if (faSecret) {
                pendingEncryptionKey = key;
                return { success: true, requires2FA: true };
            }

            memoryEncryptionKey = key;
            setEncryptionKey(key);
            failedAttempts = 0;
            return { success: true, isMachineBound: !!hasMachineBlob };
        }
        failedAttempts++;

        if (failedAttempts >= 10) {
            console.warn("CRITICAL: 10 failed attempts reached. Initiating Self-Destruct protocol...");
            getDb().prepare("DELETE FROM items").run();
            getDb().prepare("DELETE FROM folders").run();
            getDb().prepare("DELETE FROM tags").run();
            getDb().prepare("DELETE FROM auth").run();

            zeroBuffer(memoryEncryptionKey);
            zeroBuffer(pendingEncryptionKey);

            memoryEncryptionKey = null;
            pendingEncryptionKey = null;
            failedAttempts = 0;
            return { success: false, error: "CRITICAL: Too many attempts. Vault has been wiped for security." };
        }

        return { success: false };
    });

    ipcMain.handle('auth:verify-password', async (_, password) => {

        try {
            const saltRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('master_salt');
            const hashRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('master_hash');

            if (!saltRow || !hashRow) {
                console.error("[AUTH] Missing salt/hash rows");
                return false;
            }

            let masterSalt = saltRow.value;
            let masterHash = hashRow.value;

            if (safeStorage.isEncryptionAvailable()) {
                try {
                    masterSalt = safeStorage.decryptString(Buffer.from(saltRow.value, 'hex'));
                    masterHash = safeStorage.decryptString(Buffer.from(hashRow.value, 'hex'));
                } catch (e) {
                    console.warn("[AUTH] Decryption failed (might be legacy/raw):", e.message);
                    masterSalt = saltRow.value;
                    masterHash = hashRow.value;
                }
            }

            const hash = crypto.pbkdf2Sync(password, masterSalt, 600000, 32, 'sha512').toString('hex');

            if (hash === masterHash) {
                return { success: true };
            }

            const legacyHash = crypto.createHash('sha256').update(password + masterSalt).digest('hex');
            if (legacyHash === masterHash) {
                return { success: true };
            }

            console.error("[AUTH] Hash mismatch");
            return {
                success: false,
                debug: `Hash mismatch.`
            };
        } catch (err) {
            console.error("[AUTH] Verification error:", err);
            return false;
        }
    });

    ipcMain.handle('auth:2fa-verify', async (_, token) => {
        if (!pendingEncryptionKey) return false;
        const secretRow = getDb().prepare("SELECT value FROM auth WHERE key = ?").get('2fa_secret');
        if (!secretRow) return false;

        try {
            const isValid = authenticator.check(token, secretRow.value);
            if (isValid) {
                memoryEncryptionKey = pendingEncryptionKey;
                setEncryptionKey(pendingEncryptionKey);
                pendingEncryptionKey = null;
                return true;
            }
        } catch (e) {
            console.error("2FA Check Error:", e);
        }
        return false;
    });

    ipcMain.handle('auth:2fa-setup', async () => {
        if (!memoryEncryptionKey) throw new Error("Not authenticated");
        const secret = authenticator.generateSecret();
        const otpauth = authenticator.keyuri('User', 'Password Manager', secret);
        const qr = await QRCode.toDataURL(otpauth);
        return { secret, qr };
    });

    ipcMain.handle('auth:2fa-enable', async (_, { token, secret }) => {
        if (!memoryEncryptionKey) throw new Error("Not authenticated");
        const isValid = authenticator.check(token, secret);
        if (isValid) {
            getDb().prepare("INSERT OR REPLACE INTO auth (key, value) VALUES (?, ?)").run('2fa_secret', secret);
            return true;
        }
        return false;
    });

    ipcMain.handle('auth:check-breach', async (_, password) => {
        if (!memoryEncryptionKey) throw new Error("Not authenticated");
        return BreachScanner.checkPassword(password);
    });

    ipcMain.handle('auth:check-email-breach', async (_, email) => {
        if (!memoryEncryptionKey) throw new Error("Not authenticated");
        const apiKey = getDb().prepare("SELECT value FROM settings WHERE key = 'hibp_api_key'").get()?.value;
        if (!apiKey) return { success: false, error: "API Key required for email scan" };

        return { success: false, error: "In Development: Needs valid HIBP API Key" };
    });

    ipcMain.handle('utils:get-totp', (_, secret) => {
        if (!secret) return null;
        try {
            const token = authenticator.generate(secret);
            const remaining = authenticator.timeRemaining();
            return { token, remaining };
        } catch (e) {
            return null;
        }
    });

    ipcMain.handle('utils:get-favicon', async (_, domain) => {
        if (!domain) return null;
        try {
            const url = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
            const response = await fetch(url);
            if (response.ok) {
                const arrayBuffer = await response.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                return `data:image/png;base64,${buffer.toString('base64')}`;
            }
        } catch (e) {
        }
        return null;
    });

    ipcMain.handle('auth:logout', () => {
        zeroBuffer(memoryEncryptionKey);
        zeroBuffer(pendingEncryptionKey);

        memoryEncryptionKey = null;
        pendingEncryptionKey = null;
        setEncryptionKey(null);
        return true;
    });

    ipcMain.handle('settings:get', (_, key) => {
        const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key);
        return row ? row.value : null;
    });

    ipcMain.handle('settings:set', (_, { key, value }) => {
        getDb().prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
        return true;
    });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 860,
        minWidth: 1000,
        minHeight: 700,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            nodeIntegrationInWorker: false,
            nodeIntegrationInSubFrames: false,
            webSecurity: true,
            allowRunningInsecureContent: false,
            devTools: isDev,
            safeDialogs: true,
        },
        backgroundColor: '#0f172a',
        show: false,
        icon: nativeImage.createFromPath(path.join(__dirname, '..', 'public', 'favicon.png')),
    });

    if (!isDev) {
        mainWindow.setContentProtection(true);
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
        const scriptSrc = isDev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self'";
        const connectSrc = isDev ? "'self' ws://localhost:* http://localhost:*" : "'self'";

        callback({
            responseHeaders: {
                ...details.responseHeaders,
                'Content-Security-Policy': [
                    `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src ${connectSrc};`
                ]
            }
        });
    });

    const startUrl = process.env.VITE_DEV_SERVER_URL ||
        (app.isPackaged ? `file://${path.join(__dirname, '../dist/index.html')}` : 'http://localhost:5173');

    mainWindow.loadURL(startUrl);

    if (isDev) {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });
}

app.whenReady().then(() => {
    try {
        initDatabase();


        registerAuthHandlers();


        registerItemHandlers();


        if (typeof registerTagHandlers === 'function') {
            registerTagHandlers();

        } else {
            console.error("❌ registerTagHandlers is not a function");
        }

        if (typeof registerLegacyHandlers === 'function') {
            registerLegacyHandlers();

        } else {
            console.error("❌ registerLegacyHandlers is not a function");
        }

        createWindow();

    } catch (err) {
        console.error("CRITICAL: Backend failed to start:", err);
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
