import Database from 'better-sqlite3';
import 'dotenv/config';

const db = new Database(process.env.DB_PATH || './data/wiwin.db');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    phone TEXT PRIMARY KEY,
    name TEXT,
    default_address TEXT,
    first_order_date TEXT,
    last_order_date TEXT,
    total_orders INTEGER DEFAULT 0,
    total_spent INTEGER DEFAULT 0,
    favorite_level INTEGER,
    favorite_topping TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_phone TEXT,
    order_date TEXT,
    items_json TEXT,
    total INTEGER,
    status TEXT,
    address TEXT,
    notes TEXT,
    FOREIGN KEY (customer_phone) REFERENCES customers(phone)
  );

  CREATE TABLE IF NOT EXISTS conversations (
    phone TEXT PRIMARY KEY,
    state TEXT,
    draft_order_json TEXT,
    history_json TEXT,
    updated_at TEXT
  );
`);

export function getOrCreateCustomer(phone) {
  let customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
  if (!customer) {
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO customers (phone, first_order_date) VALUES (?, ?)'
    ).run(phone, now);
    customer = db.prepare('SELECT * FROM customers WHERE phone = ?').get(phone);
  }
  return customer;
}

export function updateCustomer(phone, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return;
  const set = keys.map(k => `${k} = ?`).join(', ');
  const values = keys.map(k => fields[k]);
  db.prepare(`UPDATE customers SET ${set} WHERE phone = ?`).run(...values, phone);
}

export function saveOrder({ phone, items, total, address, notes }) {
  const orderDate = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO orders (customer_phone, order_date, items_json, total, status, address, notes)
    VALUES (?, ?, ?, ?, 'pending', ?, ?)
  `).run(phone, orderDate, JSON.stringify(items), total, address, notes || null);

  db.prepare(`
    UPDATE customers
    SET last_order_date = ?,
        total_orders = total_orders + 1,
        total_spent = total_spent + ?,
        default_address = COALESCE(?, default_address)
    WHERE phone = ?
  `).run(orderDate, total, address, phone);

  return result.lastInsertRowid;
}

export function updateOrderStatus(orderId, status) {
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, orderId);
}

export function getConversation(phone) {
  const row = db.prepare('SELECT * FROM conversations WHERE phone = ?').get(phone);
  if (!row) return { state: 'INIT', draft: null, history: [] };
  return {
    state: row.state,
    draft: row.draft_order_json ? JSON.parse(row.draft_order_json) : null,
    history: row.history_json ? JSON.parse(row.history_json) : [],
  };
}

export function saveConversation(phone, { state, draft, history }) {
  const now = new Date().toISOString();
  const trimmedHistory = history.slice(-20);
  db.prepare(`
    INSERT INTO conversations (phone, state, draft_order_json, history_json, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(phone) DO UPDATE SET
      state = excluded.state,
      draft_order_json = excluded.draft_order_json,
      history_json = excluded.history_json,
      updated_at = excluded.updated_at
  `).run(
    phone,
    state,
    draft ? JSON.stringify(draft) : null,
    JSON.stringify(trimmedHistory),
    now
  );
}

export function clearConversation(phone) {
  db.prepare('DELETE FROM conversations WHERE phone = ?').run(phone);
}

export default db;
