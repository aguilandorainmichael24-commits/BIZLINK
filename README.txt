BIZLINK - MYSQL CONNECTED PROJECT
=================================

WHAT IS INCLUDED
- index.html: your original BizLink interface, updated to load/save through the API.
- server.js: Node.js + Express + MySQL backend.
- database/BizLink_Database.sql: creates all seven tables and loads the original sample products, demo users, six dashboard sales, six income entries and electricity expense.
- .env.example: MySQL connection settings.

REQUIREMENTS
- Node.js (LTS)
- MySQL Server running locally
- MySQL Workbench (for executing/managing the database)

SETUP
1. Extract this ZIP.
2. Open the BizLink_MySQL_Connected folder in VS Code.
3. In MySQL Workbench, connect to your local MySQL Server.
4. Open database/BizLink_Database.sql and execute the WHOLE script.
   WARNING: The script drops and recreates the BizLink tables. Back up any data you need first.
5. Copy .env.example and rename the copy to .env.
6. Edit .env and enter your actual MySQL password. Keep DB_NAME=bizlink_db.
7. Open a VS Code terminal in the folder containing package.json.
8. Run: npm install
9. Run: npm start
10. Open: http://localhost:3000
11. Check database connection: http://localhost:3000/api/health

DEMO LOGIN
Use any of the four accounts already displayed by the original app:
admin@bizlink.com
cashier@bizlink.com
inventory@bizlink.com
accountant@bizlink.com
Password: bizlink123

IMPORTANT NOTES
- Do not open index.html by double-clicking it. Open http://localhost:3000 so it can reach the Node.js API.
- MySQL Server must be running; Workbench is only the database management application.
- The original demo login remains in the frontend. The users table is seeded for the project data model, but password authentication has not been moved to the database.
- The API saves the current full application state to MySQL. This is intended for a local classroom demonstration and single-user testing, not a production multi-user system.
- Keep the terminal running while using BizLink.
