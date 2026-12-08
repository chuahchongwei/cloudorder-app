// Storage layer.
// - No DATABASE_URL  -> saves orders to data/orders.json on the server's own disk.
// - DATABASE_URL set -> saves orders to a PostgreSQL database (e.g. a managed cloud database).
//
// Think about it: on many cloud platforms the server's disk is wiped on every
// restart or redeploy. Which storage option keeps your data safe?

const fs = require("fs");
const path = require("path");

const DATABASE_URL = process.env.DATABASE_URL;
let pool = null;

// ---------- JSON file storage ----------
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "orders.json");

function readFile() {
  if (!fs.existsSync(DATA_FILE)) return { nextId: 1, orders: [] };
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeFile(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ---------- Public functions ----------
function type() {
  return DATABASE_URL ? "postgresql" : "json-file";
}

async function init() {
  if (!DATABASE_URL) return;
  const { Pool } = require("pg"); // only needed when using PostgreSQL
  const useSsl = process.env.DB_SSL !== "false";
  pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  });
  await pool.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
}

async function listOrders() {
  if (pool) {
    const r = await pool.query("SELECT * FROM orders ORDER BY id DESC");
    return r.rows;
  }
  return readFile().orders.slice().reverse();
}

async function createOrder({ customer, item, quantity }) {
  if (pool) {
    const r = await pool.query(
      "INSERT INTO orders (customer, item, quantity) VALUES ($1, $2, $3) RETURNING *",
      [customer, item, quantity]
    );
    return r.rows[0];
  }
  const data = readFile();
  const order = {
    id: data.nextId++,
    customer,
    item,
    quantity,
    status: "New",
    created_at: new Date().toISOString(),
  };
  data.orders.push(order);
  writeFile(data);
  return order;
}

async function updateStatus(id, status) {
  if (pool) {
    const r = await pool.query("UPDATE orders SET status = $1 WHERE id = $2 RETURNING *", [status, id]);
    return r.rows[0] || null;
  }
  const data = readFile();
  const order = data.orders.find((o) => o.id === id);
  if (!order) return null;
  order.status = status;
  writeFile(data);
  return order;
}

async function deleteOrder(id) {
  if (pool) {
    const r = await pool.query("DELETE FROM orders WHERE id = $1", [id]);
    return r.rowCount > 0;
  }
  const data = readFile();
  const before = data.orders.length;
  data.orders = data.orders.filter((o) => o.id !== id);
  writeFile(data);
  return data.orders.length < before;
}

module.exports = { type, init, listOrders, createOrder, updateStatus, deleteOrder };
