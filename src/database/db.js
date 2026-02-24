const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

// Use userData path for persistent storage
const dbPath = path.join(app.getPath('userData'), 'pdv_pro.db');
const db = new Database(dbPath);

// Initialize schema
db.exec(`
  -- Users and Permissions
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'operator', -- admin, supervisor, operator
    permissions TEXT, -- JSON string of permissions
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Cash Sessions (Abertura/Fechamento)
  CREATE TABLE IF NOT EXISTS cash_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    opening_time TIMESTAMP NOT NULL,
    closing_time TIMESTAMP,
    initial_value REAL NOT NULL,
    final_value_reported REAL, -- Value counted by operator
    final_value_calculated REAL, -- Value calculated by system
    status TEXT DEFAULT 'OPEN', -- OPEN, CLOSED
    difference REAL,
    justification TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- Cash Movements (Suprimento/Sangria)
  CREATE TABLE IF NOT EXISTS cash_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    type TEXT NOT NULL, -- SUPRIMENTO, SANGRIA
    value REAL NOT NULL,
    reason TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES cash_sessions(id)
  );

  -- Products
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    barcode TEXT,
    description TEXT NOT NULL,
    price REAL NOT NULL,
    unit TEXT DEFAULT 'UN',
    stock REAL DEFAULT 0,
    ncm TEXT,
    cfop TEXT,
    tax_rate REAL DEFAULT 0
  );

  -- Sales
  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    total REAL NOT NULL,
    payment_method TEXT, -- DINHEIRO, CARTAO_DEBITO, CARTAO_CREDITO, PIX
    fiscal_protocol TEXT, -- NFC-e protocol
    status TEXT DEFAULT 'COMPLETED', -- COMPLETED, CANCELLED
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES cash_sessions(id)
  );

  -- Sale Items
  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    unit_price REAL NOT NULL,
    total REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  -- System Configuration
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  -- Logs for audit
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`);

// Insert default admin if not exists
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  db.prepare('INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)').run(
    'admin',
    'admin123', // In a real app, hash this
    'Administrador',
    'admin'
  );
}

module.exports = db;
