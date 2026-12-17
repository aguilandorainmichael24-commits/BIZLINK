# BizLink

A small business system in a single HTML file. It covers point of sale, inventory, accounting and an activity log, with role-based access. Data is stored in a Supabase (PostgreSQL) database.

## Features

- **Login with roles:** each user only sees the screens their role allows. After 5 failed attempts, login is locked for 30 seconds.
- **Point of sale:** search products, build a cart, enter cash received, see the change, and print a receipt. A sale is rolled back if anything fails.
- **Inventory:** add products, receive stock, and track every stock movement (IN and OUT).
- **Accounting:** the ledger records income automatically when a sale completes. You can add expenses by category and export the ledger as CSV.
- **Activity log:** an audit trail of who did what and when (admin only).
- **Light and dark mode:** follows your device setting.
- **Currency:** Philippine peso (₱).

## Modules and roles

| Screen | Admin | Cashier | Inventory | Accountant |
|---|---|---|---|---|
| Dashboard | ✔ | | | ✔ |
| Point of sale | ✔ | ✔ | | |
| Inventory | ✔ | | ✔ | |
| Accounting | ✔ | | | ✔ |
| Activity log | ✔ | | | |

## Demo accounts

Password for all accounts: `bizlink123`

| Email | Name | Role |
|---|---|---|
| admin@bizlink.com | Ana Reyes | admin |
| cashier@bizlink.com | Maria Santos | cashier |
| inventory@bizlink.com | Jun Dela Cruz | inventory |
| accountant@bizlink.com | Liza Ramos | accountant |

## Database

BizLink uses 7 related tables:

| Module | Tables |
|---|---|
| Users & Activity log | `users`, `activity_log` |
| Point of sale | `sales`, `sale_items` |
| Accounting | `accounting_entries` |
| Inventory | `products`, `stock_movements` |

Main relationships:

- One user records many sales and many activity log entries.
- One sale has many sale items and can have accounting entries.
- One product appears in many sale items and has many stock movements.

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run the table and access-rule SQL for the 7 tables.
3. In `BizLink.html`, set your project values near the top of the script:
   ```js
   const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';
   const SUPABASE_KEY = 'YOUR-PUBLISHABLE-KEY';
   ```
4. Open `BizLink.html` in a browser. On the first run it uploads the starting sample data.

If the database cannot be reached, the app shows a red message and keeps working with the copy saved in the browser.

## Notes

- **Demo security only:** login is checked inside the page, and the database access rules are open for testing. Before real business use, add Supabase Auth and stricter row-level security policies.
- **One user at a time:** if two people use the system at the same time, the last save can overwrite the other.
- Only use the **publishable** key in the file. Never put a `secret` or `service_role` key in it.
- **Reset demo data** (Activity log screen) empties the tables and restores the sample data.

## Tech

HTML, CSS and JavaScript in one file, with [supabase-js](https://github.com/supabase/supabase-js) loaded from a CDN.
