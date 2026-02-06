const { ipcMain } = require('electron');
const { getDb } = require('../db');
const crypto = require('crypto');

function registerLegacyHandlers() {
    const db = getDb();

    ipcMain.handle('legacy:get-status', async () => {
        const request = db.prepare("SELECT * FROM legacy_access_requests WHERE status = 'pending' ORDER BY requested_at DESC LIMIT 1").get();
        const settings = {
            contact: db.prepare("SELECT value FROM settings WHERE key = 'emergency_contact'").get()?.value,
            delay: parseInt(db.prepare("SELECT value FROM settings WHERE key = 'emergency_delay'").get()?.value || '7')
        };
        return { request, settings };
    });

    ipcMain.handle('legacy:start-request', async (_, requesterInfo) => {
        const delayDays = parseInt(db.prepare("SELECT value FROM settings WHERE key = 'emergency_delay'").get()?.value || '7');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + delayDays);

        const id = crypto.randomUUID();
        db.prepare("INSERT INTO legacy_access_requests (id, requester_info, expires_at, status) VALUES (?, ?, ?, 'pending')")
            .run(id, requesterInfo, expiresAt.toISOString());

        return { success: true, id };
    });

    ipcMain.handle('legacy:deny-request', async (_, id) => {
        db.prepare("UPDATE legacy_access_requests SET status = 'denied' WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('legacy:setup', async (_, { contact, delay }) => {
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('emergency_contact', ?)").run(contact);
        db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('emergency_delay', ?)").run(String(delay));
        return { success: true };
    });
}

module.exports = { registerLegacyHandlers };
