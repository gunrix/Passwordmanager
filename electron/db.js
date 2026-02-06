const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

let db = null;

function getDb() {
    if (!db) {
        throw new Error("Database not initialized. Call initDatabase first.");
    }
    return db;
}

function initDatabase() {
    if (db) return db;

    const dbPath = path.join(app.getPath('userData'), 'vault.db');
    db = new Database(dbPath);

    db.pragma('journal_mode = WAL');

    db.prepare(`
        CREATE TABLE IF NOT EXISTS items (
            id TEXT PRIMARY KEY,
            type TEXT NOT NULL,
            name TEXT NOT NULL,
            folder_id TEXT,
            is_favorite INTEGER DEFAULT 0,
            secure_data TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `).run();

    try {
        const columns = db.pragma('table_info(items)').map(c => c.name);
        if (!columns.includes('version')) db.prepare("ALTER TABLE items ADD COLUMN version INTEGER DEFAULT 1").run();
        if (!columns.includes('deleted_at')) db.prepare("ALTER TABLE items ADD COLUMN deleted_at DATETIME").run();
        if (!columns.includes('is_compromised')) db.prepare("ALTER TABLE items ADD COLUMN is_compromised INTEGER DEFAULT 0").run();
        if (!columns.includes('is_travel_mode_hidden')) db.prepare("ALTER TABLE items ADD COLUMN is_travel_mode_hidden INTEGER DEFAULT 0").run();
        db.prepare(`
        CREATE TABLE IF NOT EXISTS legacy_access_requests (
            id TEXT PRIMARY KEY,
            requester_info TEXT,
            requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            expires_at DATETIME,
            status TEXT DEFAULT 'pending'
        )
    `).run();
    } catch (e) {
        console.error("Migration failed:", e);
    }

    db.prepare(`
        CREATE TABLE IF NOT EXISTS item_history (
            id TEXT PRIMARY KEY,
            item_id TEXT NOT NULL,
            version INTEGER NOT NULL,
            secure_data TEXT NOT NULL,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
        )
    `).run();

    try {
        const hCols = db.pragma('table_info(item_history)').map(c => c.name);
        if (!hCols.includes('snapshot_metadata')) {
            db.prepare("ALTER TABLE item_history ADD COLUMN snapshot_metadata TEXT").run();
        }
    } catch (e) { console.error("History migration failed", e); }

    db.prepare(`
        CREATE TABLE IF NOT EXISTS attachments (
            id TEXT PRIMARY KEY,
            item_id TEXT NOT NULL,
            name TEXT NOT NULL,
            mime_type TEXT,
            size INTEGER,
            encrypted_blob BLOB NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS folders (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            parent_id TEXT
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS tags (
            id TEXT PRIMARY KEY,
            name TEXT UNIQUE NOT NULL,
            color TEXT
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS item_tags (
            item_id TEXT,
            tag_id TEXT,
            PRIMARY KEY(item_id, tag_id),
            FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE,
            FOREIGN KEY(tag_id) REFERENCES tags(id) ON DELETE CASCADE
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
        )
    `).run();

    db.prepare(`
        CREATE TABLE IF NOT EXISTS auth (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    `).run();

    return db;
}

module.exports = { initDatabase, getDb };
