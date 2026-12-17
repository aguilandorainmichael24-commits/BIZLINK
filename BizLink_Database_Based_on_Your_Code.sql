-- BizLink Database for MySQL Workbench
-- Based on BizLink (2)(1).html
-- Creates the database tables and inserts the 8 sample products.
-- User accounts should be created by the backend with securely hashed passwords.

CREATE DATABASE IF NOT EXISTS bizlink_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bizlink_db;

-- USERS: corresponds to the four roles in the code.
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'cashier', 'inventory', 'accountant') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- PRODUCTS: matches sku, name, cat, cost, price, qty, reorder.
CREATE TABLE IF NOT EXISTS products (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'General',
    cost DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    quantity INT NOT NULL DEFAULT 0,
    reorder_level INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- SALES: one record for each completed checkout.
CREATE TABLE IF NOT EXISTS sales (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    receipt_no VARCHAR(60) NOT NULL UNIQUE,
    sale_date DATE NOT NULL,
    sale_time TIME NOT NULL,
    cashier_id INT NULL,
    cashier_name VARCHAR(100) NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    total_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(30) NOT NULL DEFAULT 'cash',
    amount_paid DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    change_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_cashier
      FOREIGN KEY (cashier_id) REFERENCES users(user_id)
      ON DELETE SET NULL
);

-- SALE ITEMS: stores the items array in each sale.
CREATE TABLE IF NOT EXISTS sale_items (
    sale_item_id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NULL,
    product_name VARCHAR(150) NOT NULL,
    quantity INT NOT NULL,
    selling_price DECIMAL(10,2) NOT NULL,
    unit_cost DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_sale_items_sale
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id)
      ON DELETE CASCADE,
    CONSTRAINT fk_sale_items_product
      FOREIGN KEY (product_id) REFERENCES products(product_id)
      ON DELETE SET NULL
);

-- ACCOUNTING ENTRIES: stores income created by checkout and manual expenses.
CREATE TABLE IF NOT EXISTS accounting_entries (
    entry_id INT AUTO_INCREMENT PRIMARY KEY,
    entry_date DATE NOT NULL,
    entry_type ENUM('INCOME', 'EXPENSE') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    expense_category ENUM('Supplies', 'Utilities', 'Rent', 'Salaries', 'Other') NULL,
    sale_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_accounting_sale
      FOREIGN KEY (sale_id) REFERENCES sales(sale_id)
      ON DELETE SET NULL
);

-- STOCK MOVEMENTS: records stock received (IN) and stock sold (OUT).
CREATE TABLE IF NOT EXISTS stock_movements (
    movement_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NULL,
    product_name VARCHAR(150) NOT NULL,
    movement_type ENUM('IN', 'OUT') NOT NULL,
    quantity INT NOT NULL,
    reference_note VARCHAR(255) NULL,
    movement_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_stock_product
      FOREIGN KEY (product_id) REFERENCES products(product_id)
      ON DELETE SET NULL
);

-- ACTIVITY LOG: stores actions such as login, sale, product, stock, and expense events.
CREATE TABLE IF NOT EXISTS activity_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    user_name VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    details JSON NULL,
    log_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_activity_user
      FOREIGN KEY (user_id) REFERENCES users(user_id)
      ON DELETE SET NULL
);

-- Sample products copied from the product seed data in the HTML code.
INSERT INTO products
    (sku, name, category, cost, price, quantity, reorder_level)
VALUES
    ('P-001', 'Rice 1kg', 'Grocery', 48.00, 55.00, 48, 20),
    ('P-002', 'Sugar 1kg', 'Grocery', 58.00, 70.00, 12, 15),
    ('P-003', 'Cooking oil 1L', 'Grocery', 28.00, 35.00, 30, 10),
    ('P-004', 'Instant noodles', 'Grocery', 9.00, 12.00, 120, 40),
    ('P-005', 'Canned sardines', 'Grocery', 17.00, 22.00, 60, 20),
    ('P-006', 'Bottled water 500ml', 'Drinks', 8.00, 15.00, 72, 24),
    ('P-007', 'Soft drink 1.5L', 'Drinks', 55.00, 68.00, 18, 12),
    ('P-008', 'Notebook', 'School', 14.00, 25.00, 40, 15)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    category = VALUES(category),
    cost = VALUES(cost),
    price = VALUES(price),
    quantity = VALUES(quantity),
    reorder_level = VALUES(reorder_level);

-- Check the created database and tables.
SHOW TABLES;
SELECT * FROM products;
