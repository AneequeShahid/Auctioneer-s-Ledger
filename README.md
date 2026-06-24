# Auctioneer's Ledger 🏷️

> **A relational database system for live auction management** — items, bidding, user wallets, and financial audit ledgers, backed by MySQL with automated triggers and a Node.js REST API.

[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

---

## 📖 Description

**Auctioneer's Ledger** is a coordinated relational database project that models a real-world online auction platform. It was built to demonstrate advanced SQL concepts including normalized schema design, foreign-key constraints, composite indexes, and database-level business logic automation via triggers.

The system manages the full lifecycle of an auction: a user lists an item, other users place bids, and the database automatically tracks the current highest bid price, places a financial hold on the bidder's wallet, and logs every monetary event to an immutable audit ledger — all without any application-layer intervention, thanks to MySQL triggers.

**Who is it for?** Database engineering students, developers learning MySQL stored procedures and triggers, and anyone building auction or marketplace backend systems.

---

## 📑 Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Installation](#installation)
4. [Usage](#usage)
5. [Database Schema](#database-schema)
6. [Contributing](#contributing)
7. [License & Contact](#license--contact)

---

## ✨ Features

- 🗃️ **4-table normalized schema** — `users`, `items`, `bids`, `ledgers`
- 💰 **User wallet system** — `balance` with `CHECK (balance >= 0)` constraint
- 🔨 **Live bidding** — `bids` table with FK cascades to items and users
- 🤖 **MySQL Trigger** — `after_bid_insert` automatically updates `items.current_price` and writes a `purchase_hold` ledger entry on every new bid
- 📊 **Performance indexes** — composite indexes on `items(status, end_time)`, `bids(item_id, bid_amount DESC)`, and `ledgers(user_id, timestamp DESC)`
- 🧾 **Audit ledger** — every financial event (`deposit`, `withdrawal`, `purchase_hold`, `purchase_commit`, `sale_revenue`) is immutably recorded
- 🌐 **Node.js REST API** — Express server exposes CRUD endpoints for all entities
- 🖥️ **HTML Dashboard** — static frontend to browse items, view bids, and inspect ledger entries

---

## 🗂️ Project Structure

```
Auctioneer-s-Ledger/
├── schema.sql        # Full DDL: tables, indexes, and triggers
├── queries.sql       # Sample DML: inserts, selects, and reports
├── server.js         # Express REST API server
├── package.json
└── public/           # Static HTML/CSS frontend dashboard
```

---

## 🚀 Installation

### Prerequisites

| Tool | Version |
|------|---------|
| MySQL | ≥ 8.0 |
| Node.js | ≥ 18 |
| npm | ≥ 9 |

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/AneequeShahid/Auctioneer-s-Ledger.git
cd Auctioneer-s-Ledger

# 2. Create the database and run the schema
mysql -u root -p -e "CREATE DATABASE auctioneer_ledger;"
mysql -u root -p auctioneer_ledger < schema.sql

# 3. (Optional) Load sample data
mysql -u root -p auctioneer_ledger < queries.sql

# 4. Install Node.js dependencies
npm install

# 5. Start the API server
node server.js
```

Open [http://localhost:3000](http://localhost:3000) to view the dashboard.

---

## 💻 Usage

### REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/users` | Register a new user |
| `GET` | `/api/items` | List all active auction items |
| `POST` | `/api/items` | Create a new auction listing |
| `POST` | `/api/bids` | Place a bid (triggers auto price update + ledger entry) |
| `GET` | `/api/ledger/:userId` | Fetch a user's financial audit log |

### Example: Place a bid

```bash
curl -X POST http://localhost:3000/api/bids \
  -H "Content-Type: application/json" \
  -d '{"item_id": 1, "bidder_id": 2, "bid_amount": 150.00}'
```

This single call will:
1. Insert a row into `bids`
2. **Automatically** update `items.current_price = 150.00` (trigger)
3. **Automatically** insert a `purchase_hold` row in `ledgers` (trigger)

---

## 🗄️ Database Schema

```sql
users    → id, username, email, password_hash, balance
items    → id, seller_id (FK), title, description, starting_price, current_price, status, end_time
bids     → id, item_id (FK), bidder_id (FK), bid_amount, bid_time
ledgers  → id, user_id (FK), transaction_type, amount, reference_id, timestamp
```

**Trigger:** `after_bid_insert` — fires on every `INSERT INTO bids`, updates `items.current_price`, and inserts a `purchase_hold` record into `ledgers`.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit: `git commit -m "feat: add your feature"`
4. Push: `git push origin feat/your-feature`
5. Open a Pull Request

---

## 📄 License & Contact

MIT License — see [LICENSE](LICENSE) for details.

**Aneeque Shahid** · [@AneequeShahid](https://github.com/AneequeShahid) · aneequeshahid495@gmail.com
