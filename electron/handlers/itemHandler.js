const { ipcMain } = require('electron');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const { getDb } = require('../db');
const { encrypt, decrypt } = require('../crypto');

let encryptionKey = null;

function setEncryptionKey(key) {
    encryptionKey = key;
}

function getEncryptionKey() {
    return encryptionKey;
}

function registerItemHandlers() {

    const db = getDb();

    ipcMain.handle('vault:save-item', async (_, item) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const id = item.id || uuidv4();
        const secureDataStr = JSON.stringify(item.secure_data);
        const encryptedData = encrypt(secureDataStr, encryptionKey);

        const transaction = db.transaction(() => {
            const existing = db.prepare("SELECT * FROM items WHERE id = ?").get(id);
            let nextVersion = 1;

            if (existing) {
                nextVersion = (existing.version || 1) + 1;


                try {
                    const metadata = JSON.stringify({
                        name: existing.name,
                        type: existing.type,
                        folder_id: existing.folder_id,
                        is_favorite: existing.is_favorite
                    });

                    db.prepare(`
                        INSERT INTO item_history (id, item_id, version, secure_data, updated_at, snapshot_metadata)
                        VALUES (?, ?, ?, ?, ?, ?)
                    `).run(uuidv4(), id, existing.version || 1, existing.secure_data, existing.updated_at, metadata);

                } catch (snapErr) {
                    if (snapErr.message.includes('snapshot_metadata')) {
                        db.prepare(`
                            INSERT INTO item_history (id, item_id, version, secure_data, updated_at)
                            VALUES (?, ?, ?, ?, ?)
                        `).run(uuidv4(), id, existing.version || 1, existing.secure_data, existing.updated_at);
                    } else {
                        console.error("[SAVE] Failed to create snapshot:", snapErr);
                    }
                }

                const stmt = db.prepare(`
                    UPDATE items 
                    SET type=@type, name=@name, folder_id=@folder_id, is_favorite=@is_favorite, secure_data=@secure_data, version=@version, updated_at=CURRENT_TIMESTAMP, is_compromised=@is_compromised, is_travel_mode_hidden=@is_travel_mode_hidden, deleted_at=NULL
                    WHERE id=@id
                `);

                stmt.run({
                    id,
                    type: item.type,
                    name: item.name,
                    folder_id: item.folder_id || null,
                    is_favorite: item.is_favorite ? 1 : 0,
                    secure_data: encryptedData,
                    version: nextVersion,
                    is_compromised: item.is_compromised ? 1 : 0,
                    is_travel_mode_hidden: item.is_travel_mode_hidden ? 1 : 0
                });

            } else {


                const stmt = db.prepare(`
                    INSERT INTO items (id, type, name, folder_id, is_favorite, secure_data, version, updated_at, deleted_at, is_compromised, is_travel_mode_hidden)
                    VALUES (@id, @type, @name, @folder_id, @is_favorite, @secure_data, @version, CURRENT_TIMESTAMP, NULL, @is_compromised, @is_travel_mode_hidden)
                `);

                stmt.run({
                    id,
                    type: item.type,
                    name: item.name,
                    folder_id: item.folder_id || null,
                    is_favorite: item.is_favorite ? 1 : 0,
                    secure_data: encryptedData,
                    version: nextVersion,
                    is_compromised: item.is_compromised ? 1 : 0,
                    is_travel_mode_hidden: item.is_travel_mode_hidden ? 1 : 0
                });
            }
        });

        transaction();
        return { id, success: true };
    });

    ipcMain.handle('vault:get-all', async (_) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        let query = "SELECT * FROM items ORDER BY updated_at DESC";

        const rows = db.prepare(query).all();

        const travelModeRow = db.prepare("SELECT value FROM settings WHERE key = ?").get('travel_mode');
        const isTravelMode = travelModeRow?.value === 'true';

        const itemTags = db.prepare(`
            SELECT it.item_id, t.id, t.name, t.color 
            FROM item_tags it
            JOIN tags t ON it.tag_id = t.id
        `).all();

        const tagsByItem = {};
        for (const tag of itemTags) {
            if (!tagsByItem[tag.item_id]) {
                tagsByItem[tag.item_id] = [];
            }
            tagsByItem[tag.item_id].push({ id: tag.id, name: tag.name, color: tag.color });
        }

        return rows
            .filter(row => {
                if (isTravelMode && row.is_travel_mode_hidden) return false;
                return true;
            })
            .map(row => {
                const decryptedStr = decrypt(row.secure_data, encryptionKey);
                let secure_data = {};
                try {
                    secure_data = JSON.parse(decryptedStr);
                } catch (e) {
                    console.error("Failed to parse secure_data for item:", row.id);
                }

                return {
                    id: row.id,
                    type: row.type,
                    name: row.name,
                    folder_id: row.folder_id,
                    is_favorite: !!row.is_favorite,
                    secure_data,
                    version: row.version,
                    is_compromised: !!row.is_compromised,
                    is_travel_mode_hidden: !!row.is_travel_mode_hidden,
                    created_at: row.created_at,
                    updated_at: row.updated_at,
                    deleted_at: row.deleted_at,
                    tags: tagsByItem[row.id] || []
                };
            });
    });

    ipcMain.handle('vault:delete-item', async (_, id) => {
        if (!encryptionKey) throw new Error("Not authenticated");
        db.prepare("UPDATE items SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('vault:restore-item', async (_, id) => {
        if (!encryptionKey) throw new Error("Not authenticated");
        db.prepare("UPDATE items SET deleted_at = NULL WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('vault:permanent-delete', async (_, id) => {
        if (!encryptionKey) throw new Error("Not authenticated");
        db.prepare("DELETE FROM items WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('vault:empty-trash', async () => {
        if (!encryptionKey) throw new Error("Not authenticated");
        db.prepare("DELETE FROM items WHERE deleted_at IS NOT NULL").run();
        return { success: true };
    });

    ipcMain.handle('folders:get-all', async () => {
        return db.prepare("SELECT * FROM folders").all();
    });

    ipcMain.handle('folders:save', async (_, folder) => {
        const id = folder.id || uuidv4();
        db.prepare("INSERT OR REPLACE INTO folders (id, name, parent_id) VALUES (?, ?, ?)")
            .run(id, folder.name, folder.parent_id || null);
        return { id, success: true };
    });

    ipcMain.handle('folders:delete', async (_, id) => {
        db.prepare("UPDATE items SET folder_id = NULL WHERE folder_id = ?").run(id);
        db.prepare("DELETE FROM folders WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('vault:get-history', async (_, itemId) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const rows = db.prepare("SELECT * FROM item_history WHERE item_id = ? ORDER BY version DESC").all(itemId);

        return rows.map(row => {
            const decryptedStr = decrypt(row.secure_data, encryptionKey);
            let secure_data = {};
            try {
                secure_data = JSON.parse(decryptedStr);
            } catch (e) {
                console.error("Failed to parse history secure_data:", row.id);
            }

            if (row.snapshot_metadata) {
                try {
                    const metadata = JSON.parse(row.snapshot_metadata);
                    secure_data = { ...secure_data, ...metadata };
                } catch (e) { console.error("Failed to parse snapshot_metadata", e); }
            }

            return {
                id: row.id,
                version: row.version,
                secure_data,
                updated_at: row.updated_at
            };
        });
    });

    ipcMain.handle('vault:save-attachment', async (_, { itemId, name, type, size, buffer }) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const id = uuidv4();
        const encryptedBlob = encrypt(Buffer.from(buffer), encryptionKey);

        db.prepare(`
            INSERT INTO attachments (id, item_id, name, mime_type, size, encrypted_blob)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, itemId, name, type, size, encryptedBlob);

        return { id, success: true };
    });

    ipcMain.handle('vault:get-attachments', async (_, itemId) => {
        if (!encryptionKey) throw new Error("Not authenticated");
        return db.prepare("SELECT id, item_id, name, mime_type, size, created_at FROM attachments WHERE item_id = ?").all(itemId);
    });

    ipcMain.handle('vault:get-attachment-content', async (_, id) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const row = db.prepare("SELECT encrypted_blob FROM attachments WHERE id = ?").get(id);
        if (!row) throw new Error("Attachment not found");

        const buffer = decrypt(row.encrypted_blob, encryptionKey, true);
        return buffer;
    });

    ipcMain.handle('vault:delete-attachment', async (_, id) => {
        if (!encryptionKey) throw new Error("Not authenticated");
        db.prepare("DELETE FROM attachments WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('vault:import', async (_, items) => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const insert = db.prepare(`
            INSERT INTO items (id, type, name, folder_id, is_favorite, secure_data, updated_at)
            VALUES (@id, @type, @name, @folder_id, @is_favorite, @secure_data, CURRENT_TIMESTAMP)
        `);

        const insertMany = db.transaction((data) => {

            for (const item of data) {
                const encryptedData = encrypt(JSON.stringify(item.secure_data || {}), encryptionKey);
                insert.run({
                    id: uuidv4(),
                    type: item.type || 'login',
                    name: item.name || 'Imported Item',
                    folder_id: null,
                    is_favorite: 0,
                    secure_data: encryptedData
                });
            }
        });

        insertMany(items);
        return { success: true, count: items.length };
    });

    ipcMain.handle('vault:export', async () => {
        if (!encryptionKey) throw new Error("Not authenticated");

        const rows = db.prepare("SELECT * FROM items WHERE deleted_at IS NULL").all();

        return rows.map(row => {
            const decryptedStr = decrypt(row.secure_data, encryptionKey);
            let secure_data = {};
            try {
                secure_data = JSON.parse(decryptedStr);
            } catch (e) { }

            return {
                id: row.id,
                type: row.type,
                name: row.name,
                url: secure_data.url || '',
                username: secure_data.username || secure_data.email || '',
                password: secure_data.password || '',
                notes: secure_data.notes || ''
            };
        });
    });
}

module.exports = { registerItemHandlers, setEncryptionKey, getEncryptionKey };
