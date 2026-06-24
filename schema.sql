-- ==========================================
-- Auctioneer's Ledger — Relational DB Schema
-- Coordinated Relational Database System
-- ==========================================

-- 1. Users & Accounts Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    balance DECIMAL(15, 2) DEFAULT 0.00 CHECK (balance >= 0.00),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Auction Items Table
CREATE TABLE items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    seller_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    starting_price DECIMAL(15, 2) NOT NULL CHECK (starting_price > 0.00),
    current_price DECIMAL(15, 2) DEFAULT NULL,
    status ENUM('draft', 'active', 'completed', 'canceled') DEFAULT 'active',
    end_time TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Live Bids Table
CREATE TABLE bids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL,
    bidder_id INT NOT NULL,
    bid_amount DECIMAL(15, 2) NOT NULL,
    bid_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    FOREIGN KEY (bidder_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Financial Ledgers & Audits Table
CREATE TABLE ledgers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    transaction_type ENUM('deposit', 'withdrawal', 'purchase_hold', 'purchase_commit', 'sale_revenue') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0.00),
    reference_id INT DEFAULT NULL, -- Links to bids(id) or items(id)
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==========================================
-- Performance Indexes & Optimizations
-- ==========================================

-- Optimize active item list searches by status and closing time
CREATE INDEX idx_items_status_end ON items(status, end_time);

-- Optimize bid lookup (finding the highest bid for an item quickly)
CREATE INDEX idx_bids_item_amount ON bids(item_id, bid_amount DESC);

-- Optimize ledger lookup by user and timestamp for audit logs
CREATE INDEX idx_ledgers_user_time ON ledgers(user_id, timestamp DESC);

-- ==========================================
-- Database Triggers (Business Logic Automation)
-- ==========================================

DELIMITER //

-- Automatically update item's current price and check bidding validity
CREATE TRIGGER after_bid_insert
AFTER INSERT ON bids
FOR EACH ROW
BEGIN
    -- Update item's current price to the new bid amount
    UPDATE items 
    SET current_price = NEW.bid_amount 
    WHERE id = NEW.item_id;
    
    -- Insert purchase_hold transaction to user's ledger
    INSERT INTO ledgers (user_id, transaction_type, amount, reference_id)
    VALUES (NEW.bidder_id, 'purchase_hold', NEW.bid_amount, NEW.id);
END//

DELIMITER ;
