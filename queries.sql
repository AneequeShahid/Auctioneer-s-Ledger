-- =======================================================
-- Auctioneer's Ledger — High-Performance SQL Queries
-- =======================================================

-- 1. Fetch Active Sells with Highest Bid and Bidder Username
-- Demonstrates multi-table joins and subquery filters
SELECT 
    i.id AS item_id,
    i.title AS item_title,
    i.starting_price,
    b.bid_amount AS highest_bid,
    u.username AS highest_bidder,
    i.end_time
FROM items i
LEFT JOIN bids b ON i.id = b.item_id 
    AND b.bid_amount = (
        SELECT MAX(bid_amount) 
        FROM bids 
        WHERE item_id = i.id
    )
LEFT JOIN users u ON b.bidder_id = u.id
WHERE i.status = 'active'
ORDER BY i.end_time ASC;

-- 2. Audit Trial: Query Balance Flow per User
-- Aggregates financial ledgers by transaction category
SELECT 
    l.user_id,
    u.username,
    SUM(CASE WHEN l.transaction_type = 'deposit' THEN l.amount ELSE 0 END) AS total_deposited,
    SUM(CASE WHEN l.transaction_type = 'withdrawal' THEN l.amount ELSE 0 END) AS total_withdrawn,
    SUM(CASE WHEN l.transaction_type = 'purchase_commit' THEN l.amount ELSE 0 END) AS total_spent,
    SUM(CASE WHEN l.transaction_type = 'sale_revenue' THEN l.amount ELSE 0 END) AS total_earned
FROM ledgers l
JOIN users u ON l.user_id = u.id
GROUP BY l.user_id, u.username;

-- 3. Verify Active Bid Coverage Check
-- Ensures a bidder's wallet has enough balance to cover active high bids
SELECT 
    u.id AS user_id,
    u.username,
    u.balance AS current_wallet,
    COALESCE(SUM(b.bid_amount), 0) AS total_committed_in_active_bids,
    (u.balance - COALESCE(SUM(b.bid_amount), 0)) AS net_disposable_balance
FROM users u
LEFT JOIN bids b ON u.id = b.bidder_id
    AND b.bid_amount = (
        SELECT MAX(bid_amount) 
        FROM bids 
        WHERE item_id = b.item_id
    )
LEFT JOIN items i ON b.item_id = i.id
WHERE i.status = 'active'
GROUP BY u.id, u.username;
