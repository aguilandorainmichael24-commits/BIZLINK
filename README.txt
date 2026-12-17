# BizLink + MySQL Workbench

## Before starting
This project uses the existing BizLink interface and connects its products, sales, accounting entries, stock movements, and activity logs to MySQL through a local Node.js API.

## 1. Create the database
1. Open MySQL Workbench and connect to your local MySQL server.
2. Open the SQL script you previously downloaded: `BizLink_Database_Based_on_Your_Code.sql`.
3. Execute the script (lightning icon).
4. Confirm that the `bizlink_db` schema and its tables appear in the SCHEMAS panel.

## 2. Configure the project
1. Install Node.js if it is not installed.
2. Open this project folder in VS Code.
3. Rename `.env.example` to `.env`.
4. Edit `.env` and enter your own MySQL password after `DB_PASSWORD=`.
5. Save the file.

## 3. Install and run
Open the VS Code terminal in this folder and run:

```bash
npm install
npm start
```

Keep this terminal open while using BizLink.

## 4. Open BizLink
Visit `http://localhost:3000` in your browser.
The page loads records from MySQL through `/api/state`. Changes made through the app are sent to the backend and stored in MySQL.

Test the database connection at `http://localhost:3000/api/health`.

## Important limitations of this classroom prototype
- The current demo login is still handled by the original front-end demo account list. It is NOT secure authentication and must not be used for real business data.
- This starter saves the whole current app state in one transaction for simplicity. It is suitable only for a local demonstration with one user at a time. A production system should use separate authenticated API endpoints, server-side role checks, password hashing, and per-operation database transactions.
- The Reset demo data button clears and repopulates the app's current data tables. Do not use it if you need to preserve records.
- Back up your database before testing.
