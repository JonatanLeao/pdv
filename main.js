const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 1024,
        minHeight: 720,
        frame: false, // Custom title bar
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextBridge: true,
        },
        backgroundColor: '#111827',
    });

    win.loadFile(path.join(__dirname, 'src/index.html'));

    // Shortcuts for window controls
    ipcMain.on('window-all-closed', () => {
        app.quit();
    });

    ipcMain.on('minimize', () => {
        win.minimize();
    });

    ipcMain.on('close', () => {
        win.close();
    });

    // --- ADMINISTRATIVE MODULES ---
    const db = require('./src/database/db');

    // 1. Operacional de Caixa
    ipcMain.handle('cash:open', async (event, data) => {
        const stmt = db.prepare('INSERT INTO cash_sessions (user_id, opening_time, initial_value, status) VALUES (?, CURRENT_TIMESTAMP, ?, ?)');
        return stmt.run(data.userId, data.initialValue, 'OPEN');
    });

    ipcMain.handle('cash:getStatus', async () => {
        return db.prepare('SELECT * FROM cash_sessions WHERE status = "OPEN" ORDER BY opening_time DESC LIMIT 1').get();
    });

    ipcMain.handle('cash:movement', async (event, data) => {
        const stmt = db.prepare('INSERT INTO cash_movements (session_id, type, value, reason) VALUES (?, ?, ?, ?)');
        return stmt.run(data.sessionId, data.type, data.value, data.reason);
    });

    ipcMain.handle('cash:close', async (event, data) => {
        const stmt = db.prepare(`
            UPDATE cash_sessions 
            SET closing_time = CURRENT_TIMESTAMP, 
                final_value_reported = ?, 
                final_value_calculated = ?, 
                difference = ?, 
                justification = ?, 
                status = "CLOSED" 
            WHERE id = ?
        `);
        return stmt.run(data.finalValueReported, data.finalValueCalculated, data.difference, data.justification, data.sessionId);
    });

    // 2. Fiscal & Sales
    ipcMain.handle('sales:list', async (event, filters) => {
        let query = 'SELECT * FROM sales WHERE 1=1';
        const params = [];
        if (filters && filters.startDate) {
            query += ' AND timestamp >= ?';
            params.push(filters.startDate);
        }
        if (filters && filters.endDate) {
            query += ' AND timestamp <= ?';
            params.push(filters.endDate);
        }
        query += ' ORDER BY timestamp DESC';
        return db.prepare(query).all(...params);
    });

    // 3. Configuration
    ipcMain.handle('settings:get', async (event, key) => {
        return db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    });

    ipcMain.handle('settings:set', async (event, { key, value }) => {
        const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
        return stmt.run(key, typeof value === 'object' ? JSON.stringify(value) : value);
    });

    // Audit Logs
    ipcMain.handle('logs:add', async (event, { userId, action, details }) => {
        const stmt = db.prepare('INSERT INTO logs (user_id, action, details) VALUES (?, ?, ?)');
        return stmt.run(userId, action, details);
    });
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
