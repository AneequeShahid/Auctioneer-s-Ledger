const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DB_PATH = path.join(__dirname, "auctioneer.db");
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error("Database connection error: ", err);
    } else {
        console.log("Connected to SQLite for Auctioneer's Ledger");
        initDb();
    }
});

// Initialize database schema, indexes, and triggers
function initDb() {
    db.serialize(() => {
        // 1. Users Table
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                email TEXT NOT NULL UNIQUE,
                balance REAL DEFAULT 0.00 CHECK (balance >= 0.00),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // 2. Items Table
        db.run(`
            CREATE TABLE IF NOT EXISTS items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                seller_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                starting_price REAL NOT NULL CHECK (starting_price > 0.00),
                current_price REAL DEFAULT NULL,
                status TEXT DEFAULT 'active',
                end_time DATETIME NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 3. Bids Table
        db.run(`
            CREATE TABLE IF NOT EXISTS bids (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_id INTEGER NOT NULL,
                bidder_id INTEGER NOT NULL,
                bid_amount REAL NOT NULL,
                bid_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
                FOREIGN KEY (bidder_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 4. Financial Ledgers Table
        db.run(`
            CREATE TABLE IF NOT EXISTS ledgers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                transaction_type TEXT NOT NULL,
                amount REAL NOT NULL CHECK (amount > 0.00),
                reference_id INTEGER DEFAULT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 5. Create Performance Indexes
        db.run("CREATE INDEX IF NOT EXISTS idx_items_status_end ON items(status, end_time)");
        db.run("CREATE INDEX IF NOT EXISTS idx_bids_item_amount ON bids(item_id, bid_amount DESC)");
        db.run("CREATE INDEX IF NOT EXISTS idx_ledgers_user_time ON ledgers(user_id, timestamp DESC)");

        // 6. Create SQLite Automated Trigger (mimics MySQL trigger)
        db.run(`
            CREATE TRIGGER IF NOT EXISTS after_bid_insert
            AFTER INSERT ON bids
            FOR EACH ROW
            BEGIN
                UPDATE items SET current_price = NEW.bid_amount WHERE id = NEW.item_id;
                INSERT INTO ledgers (user_id, transaction_type, amount, reference_id)
                VALUES (NEW.bidder_id, 'purchase_hold', NEW.bid_amount, NEW.id);
            END;
        `);
    });
}

// ==========================================
// REST API Endpoints
// ==========================================

// Create a User
app.post('/api/users', (req, finalRes) => {
    const { username, email, balance } = req.body;
    db.run(
        "INSERT INTO users (username, email, balance) VALUES (?, ?, ?)",
        [username, email, balance || 0.0],
        function (err) {
            if (err) return finalRes.status(400).json({ error: err.message });
            
            // Insert initial deposit transaction log
            const userId = this.lastID;
            if (balance > 0) {
                db.run("INSERT INTO ledgers (user_id, transaction_type, amount) VALUES (?, 'deposit', ?)", [userId, balance]);
            }
            finalRes.status(201).json({ id: userId, username, email, balance: balance || 0.0 });
        }
    );
});

// Fetch all users
app.get('/api/users', (req, res) => {
    db.all("SELECT * FROM users", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Create an Item listing
app.post('/api/items', (req, res) => {
    const { seller_id, title, description, starting_price, end_time } = req.body;
    db.run(
        "INSERT INTO items (seller_id, title, description, starting_price, current_price, end_time) VALUES (?, ?, ?, ?, ?, ?)",
        [seller_id, title, description, starting_price, starting_price, end_time],
        function (err) {
            if (err) return res.status(400).json({ error: err.message });
            res.status(201).json({ id: this.lastID, seller_id, title, starting_price, current_price: starting_price, status: 'active' });
        }
    );
});

// Fetch items
app.get('/api/items', (req, res) => {
    db.all("SELECT i.*, u.username AS seller_name FROM items i JOIN users u ON i.seller_id = u.id", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Place a Bid (Validates wallet balances and checks constraints)
app.post('/api/bids', (req, finalRes) => {
    const { item_id, bidder_id, bid_amount } = req.body;
    
    db.serialize(() => {
        // 1. Get user balance
        db.get("SELECT balance FROM users WHERE id = ?", [bidder_id], (err, userRow) => {
            if (err || !userRow) return finalRes.status(400).json({ error: "User not found." });
            
            // 2. Get highest bid on item
            db.get("SELECT current_price, starting_price FROM items WHERE id = ?", [item_id], (err, itemRow) => {
                if (err || !itemRow) return finalRes.status(400).json({ error: "Item not found." });
                
                const minimumBid = itemRow.current_price || itemRow.starting_price;
                if (bid_amount <= minimumBid) {
                    return finalRes.status(400).json({ error: `Bid must be higher than current price: $${minimumBid}` });
                }
                
                if (userRow.balance < bid_amount) {
                    return finalRes.status(400).json({ error: `Insufficient funds. Balance: $${userRow.balance}` });
                }

                // 3. Deduct balance from user and execute bid placement
                db.run("UPDATE users SET balance = balance - ? WHERE id = ?", [bid_amount, bidder_id], (err) => {
                    if (err) return finalRes.status(500).json({ error: "Balance deduction failed." });
                    
                    db.run(
                        "INSERT INTO bids (item_id, bidder_id, bid_amount) VALUES (?, ?, ?)",
                        [item_id, bidder_id, bid_amount],
                        function (err) {
                            if (err) return finalRes.status(400).json({ error: err.message });
                            
                            finalRes.status(201).json({ id: this.lastID, item_id, bidder_id, bid_amount });
                        }
                    );
                });
            });
        });
    });
});

// Query user ledger logs
app.get('/api/ledgers', (req, res) => {
    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: "user_id is required." });
    
    db.all("SELECT * FROM ledgers WHERE user_id = ? ORDER BY timestamp DESC", [user_id], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Serve frontend static folder
app.use(express.static('public'));

const PORT = 5002;
app.listen(PORT, () => {
    console.log(`Auctioneer's Ledger server running on port ${PORT}`);
});
