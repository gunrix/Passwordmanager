const { ipcMain } = require('electron');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const { getDb } = require('../db');
const { getEncryptionKey } = require('./itemHandler');

function registerTagHandlers() {
    const db = getDb();


    ipcMain.handle('tags:get-all', async () => {
        if (!getEncryptionKey()) throw new Error("Not authenticated");
        return db.prepare("SELECT * FROM tags ORDER BY name ASC").all();
    });

    ipcMain.handle('tags:create', async (_, { name, color }) => {
        if (!getEncryptionKey()) throw new Error("Not authenticated");
        const id = uuidv4();
        try {
            db.prepare("INSERT INTO tags (id, name, color) VALUES (?, ?, ?)").run(id, name, color);
            return { id, success: true };
        } catch (e) {
            if (e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
                throw new Error("Tag already exists");
            }
            throw e;
        }
    });

    ipcMain.handle('tags:delete', async (_, id) => {
        if (!getEncryptionKey()) throw new Error("Not authenticated");
        db.prepare("DELETE FROM tags WHERE id = ?").run(id);
        return { success: true };
    });

    ipcMain.handle('tags:set-item-tags', async (_, { itemId, tagIds }) => {
        if (!getEncryptionKey()) throw new Error("Not authenticated");

        const deleteStmt = db.prepare("DELETE FROM item_tags WHERE item_id = ?");
        const insertStmt = db.prepare("INSERT INTO item_tags (item_id, tag_id) VALUES (?, ?)");

        const transaction = db.transaction(() => {
            deleteStmt.run(itemId);
            for (const tagId of tagIds) {
                insertStmt.run(itemId, tagId);
            }
        });

        transaction();
        return { success: true };
    });
}

module.exports = { registerTagHandlers };
