# 🔨 Auctioneer's Ledger — Relational Database System

Auctioneer's Ledger is a robust relational database schema and transaction tracking ledger engineered to manage online auctions. The system handles live bids, updates current prices dynamically via database triggers, tracks item listings, and keeps an immutable auditing ledger of user financial deposits, bid holdings, and final sale transfers.

---

## 🚀 Key Features

* **Relational Database Design**: Tailored schema containing 4 core tables: `users`, `items`, `bids`, and `ledgers` with strict primary and foreign key constraints.
* **Audit-Log Ledger System**: Implements an auditing table (`ledgers`) that tracks deposits, withdrawals, bid allocations, and sale commissions, ensuring high-fidelity billing histories.
* **Automated Current Price Triggers**: Database-side triggers update the active listing price of an item (`current_price` inside `items`) immediately upon insertion of a valid, higher bid.
* **Optimized Query Indexing**: Added composite index keys to speed up active items retrieval and query bidding histories, yielding fast search response times.

---

## 🛠️ Technology Stack

* **Database**: MySQL / MariaDB (Relational Database)
* **SQL Language**: ANSI SQL (Composite Index keys, Triggers, Foregin Keys)

---

## 📂 Entity-Relationship Diagram (ERD)

The database schema forms a star-like structure centered around users and items:
* `users` has a $1:\text{N}$ relationship with `items` (as seller).
* `users` has a $1:\text{N}$ relationship with `bids` (as bidder).
* `items` has a $1:\text{N}$ relationship with `bids` (items receiving bids).
* `users` has a $1:\text{N}$ relationship with `ledgers` (financial audits).

---

## 📂 Repository Contents

* `schema.sql` — Schema definition file including table constraints, index keys, and triggers.
* `queries.sql` — Optimized SQL queries demonstrating active bids lookups, financial audits, and user balance validation.

---

## 🔍 Database Optimization Highlights

### Dynamic Trigger (`after_bid_insert`)
To prevent race conditions, the transaction updates the current price of the item and locks the bid amount in the user's ledger as a `purchase_hold`:
```sql
CREATE TRIGGER after_bid_insert
AFTER INSERT ON bids
FOR EACH ROW
BEGIN
    UPDATE items SET current_price = NEW.bid_amount WHERE id = NEW.item_id;
    INSERT INTO ledgers (user_id, transaction_type, amount, reference_id)
    VALUES (NEW.bidder_id, 'purchase_hold', NEW.bid_amount, NEW.id);
END;
```

### Composite Indexes
* `idx_items_status_end`: Indexing `(status, end_time)` speeds up active auction search lists sorted by closing times.
* `idx_bids_item_amount`: Indexing `(item_id, bid_amount DESC)` speeds up finding the highest bid for any given item.

---

## ⚙️ Running the Database Setup

1. **Install MySQL / MariaDB**: Ensure a relational database engine is running locally.
2. **Build Database Schema**:
   Connect to your database terminal and run:
   ```sql
   CREATE DATABASE auctioneer_db;
   USE auctioneer_db;
   SOURCE schema.sql;
   ```
3. **Execute Audit Queries**:
   ```sql
   SOURCE queries.sql;
   ```

---

## 🎓 Academic Credit
Developed as a project for the Database Management Systems (DBMS) course at **Beaconhouse National University (BNU)**.
