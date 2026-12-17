const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(__dirname));

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "bizlink_db",
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true
});

app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok", message: "BizLink is connected to MySQL." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Read the BizLink records from MySQL and shape them for the existing UI.
app.get("/api/state", async (req, res) => {
  try {
    const [products] = await db.query("SELECT * FROM products ORDER BY product_id");
    const [sales] = await db.query("SELECT * FROM sales ORDER BY sale_id");
    const [saleItems] = await db.query("SELECT * FROM sale_items ORDER BY sale_item_id");
    const [entries] = await db.query("SELECT * FROM accounting_entries ORDER BY entry_id");
    const [moves] = await db.query("SELECT * FROM stock_movements ORDER BY movement_id");
    const [logs] = await db.query("SELECT * FROM activity_logs ORDER BY log_id DESC LIMIT 60");

    const itemsBySale = {};
    for (const item of saleItems) {
      (itemsBySale[item.sale_id] ||= []).push({
        id: item.product_id,
        name: item.product_name,
        qty: item.quantity,
        price: Number(item.selling_price),
        cost: Number(item.unit_cost)
      });
    }
    res.json({
      products,
      sales: sales.map(s => ({ ...s, items: itemsBySale[s.sale_id] || [] })),
      entries, moves, logs: logs.map(l => ({ ...l, details: l.details ? (typeof l.details === "string" ? JSON.parse(l.details) : l.details) : null }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save the current BizLink application state to MySQL in one transaction.
// Intended for this local classroom prototype; production systems should use
// individual authenticated endpoints and append-only audit records.
app.put("/api/state", async (req, res) => {
  const data = req.body;
  if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales) ||
      !Array.isArray(data.entries) || !Array.isArray(data.moves) || !Array.isArray(data.logs)) {
    return res.status(400).json({ error: "Invalid BizLink data payload." });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of ["sale_items", "accounting_entries", "stock_movements", "activity_logs", "sales", "products"]) {
      await conn.query(`DELETE FROM ${table}`);
    }
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");

    for (const p of data.products) {
      await conn.query(
        `INSERT INTO products (product_id, sku, name, category, cost, price, quantity, reorder_level)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.sku, p.name, p.cat || "General", p.cost || 0, p.price || 0, p.qty || 0, p.reorder || 0]
      );
    }

    for (const s of data.sales) {
      const [result] = await conn.query(
        `INSERT INTO sales (sale_id, receipt_no, sale_date, sale_time, cashier_id, cashier_name,
          total, total_cost, payment_method, amount_paid, change_amount)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.rcpt, s.date, toMysqlTime(s.time), s.cashier || "Staff",
         s.total || 0, s.cost || 0, s.method || "cash", s.amountPaid || s.total || 0,
         s.changeAmount || 0]
      );
      for (const item of (s.items || [])) {
        await conn.query(
          `INSERT INTO sale_items (sale_id, product_id, product_name, quantity, selling_price, unit_cost)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [s.id, item.id || null, item.name, item.qty, item.price, item.cost || 0]
        );
      }
    }

    for (const e of data.entries) {
      await conn.query(
        `INSERT INTO accounting_entries (entry_id, entry_date, entry_type, amount, description, expense_category, sale_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [e.id, e.date, e.type, e.amount, e.desc || "", extractCategory(e.desc), e.ref || null]
      );
    }

    for (const m of data.moves) {
      const product = data.products.find(p => p.name === m.product);
      await conn.query(
        `INSERT INTO stock_movements (product_id, product_name, movement_type, quantity, reference_note)
         VALUES (?, ?, ?, ?, ?)`,
        [product ? product.id : null, m.product, m.type, m.qty, m.ref || null]
      );
    }

    for (const l of data.logs.slice(0, 60)) {
      await conn.query(
        `INSERT INTO activity_logs (user_id, user_name, action, details, log_time)
         VALUES (NULL, ?, ?, ?, ?)`,
        [l.by || "system", l.action, JSON.stringify(l.data || null), toMysqlDateTime(l.t)]
      );
    }

    await conn.commit();
    res.json({ message: "BizLink data saved to MySQL." });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

function toMysqlTime(value) {
  if (!value) return "00:00:00";
  const match = String(value).match(/(\\d{1,2}):(\\d{2})\\s*(AM|PM)?/i);
  if (!match) return "00:00:00";
  let h = Number(match[1]), m = match[2], ap = (match[3] || "").toUpperCase();
  if (ap === "PM" && h < 12) h += 12;
  if (ap === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2,"0")}:${m}:00`;
}
function toMysqlDateTime(value) {
  if (!value) return null;
  const s = String(value);
  const match = s.match(/^(\\d{4}-\\d{2}-\\d{2})\\s+(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$/i);
  if (!match) return null;
  const time = toMysqlTime(`${match[2]}:${match[3]} ${match[4] || ""}`);
  return `${match[1]} ${time}`;
}
function extractCategory(desc) {
  const match = String(desc || "").match(/\\((Supplies|Utilities|Rent|Salaries|Other)\\)$/);
  return match ? match[1] : null;
}

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`BizLink running at http://localhost:${port}`));
