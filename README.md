# SahayHub Backend

REST API for SahayHub, a hyperlocal community platform that connects people
with surplus resources to people and NGOs in need, and tracks civic issues.

## Tech stack
- Node.js (JavaScript, CommonJS) and Express
- MySQL 8.4 LTS
- Sequelize 6 (ORM) and sequelize-cli (migrations)

## Prerequisites
- Node.js LTS
- MySQL 8.4 running locally
- Git

## Setup
1. Clone the repo and install packages:
   ```
   npm install
   ```
2. Create the database and a limited user (run in MySQL Workbench as root):
   ```sql
   CREATE DATABASE IF NOT EXISTS sahayhub_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'sahayhub_app'@'localhost' IDENTIFIED BY 'your_password';
   GRANT ALL PRIVILEGES ON sahayhub_dev.* TO 'sahayhub_app'@'localhost';
   FLUSH PRIVILEGES;
   ```
3. Copy `.env.example` to `.env` and fill in your real values. Never commit `.env`.
4. Create the tables:
   ```
   npm run db:migrate
   ```
5. Start the server:
   ```
   npm run dev
   ```
6. Check it: open http://localhost:5000/health. Expected response:
   `{"status":"ok","service":"sahayhub-api","db":"up"}`

## Environment variables
| Variable | Purpose |
|---|---|
| PORT | Server port (default 5000) |
| NODE_ENV | development, test or production |
| DB_HOST, DB_PORT | MySQL location |
| DB_NAME, DB_USER, DB_PASSWORD | MySQL database and credentials |

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Start the server with auto-restart (nodemon) |
| `npm start` | Start the server |
| `npm run db:migrate` | Run pending migrations |
| `npm run db:status` | Show which migrations have run |
| `npm run db:undo` | Undo the last migration (development only) |

## Project structure
```
src/
  config/       database and environment config
  models/       Sequelize models (single entry point: models/index.js)
  migrations/   database change history
  common/       shared middleware and utilities
  modules/      feature modules (added over time)
  app.js        Express app
  server.js     server start
```

## Health endpoint
`GET /health` returns 200 with `db: "up"`, or 503 with `db: "down"` when MySQL is unreachable.

## Database rules
- Every table change is a new migration. Never edit a migration that has already run.
- Never change tables by hand in Workbench.
- Never use `sequelize.sync()`.
- Import models from `src/models`. Never create a second Sequelize instance.

## Git workflow
`feature/*` branches are created from `stage-dev`, merged back through a Pull Request, and `stage-dev` is merged into `main` for releases.