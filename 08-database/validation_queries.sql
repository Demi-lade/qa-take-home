-- Section 8: ledger validation queries
-- Written in standard SQL and tested on SQLite. Also valid on PostgreSQL and MySQL
-- (DATE(created_at) works on all three).
-- Run order: load schema_and_data.sql first, then this file.

-- -------------------------------------------------------------------
-- Check 1: stored balance vs balance calculated from SUCCESS transactions
-- calculated = SUM(SUCCESS credits) - SUM(SUCCESS debits)
-- LEFT JOIN so accounts with no transactions (e.g. 1004) are still checked.
-- -------------------------------------------------------------------
SELECT
    a.account_id,
    a.balance AS stored_balance,
    COALESCE(SUM(CASE WHEN t.txn_type = 'CREDIT' THEN t.amount
                      WHEN t.txn_type = 'DEBIT'  THEN -t.amount END), 0) AS calculated_balance,
    a.balance - COALESCE(SUM(CASE WHEN t.txn_type = 'CREDIT' THEN t.amount
                                  WHEN t.txn_type = 'DEBIT'  THEN -t.amount END), 0) AS difference
FROM accounts a
LEFT JOIN transactions t
       ON t.account_id = a.account_id
      AND t.status = 'SUCCESS'
GROUP BY a.account_id, a.balance
HAVING a.balance <> COALESCE(SUM(CASE WHEN t.txn_type = 'CREDIT' THEN t.amount
                                      WHEN t.txn_type = 'DEBIT'  THEN -t.amount END), 0)
ORDER BY a.account_id;

-- -------------------------------------------------------------------
-- Check 2: SUCCESS transfers without exactly one DEBIT (on the sender)
-- and exactly one CREDIT (on the receiver)
-- Counting only SUCCESS ledger rows on the correct account for each side.
-- -------------------------------------------------------------------
SELECT
    tr.transfer_id,
    tr.reference,
    SUM(CASE WHEN tx.txn_type = 'DEBIT'  AND tx.account_id = tr.from_account_id THEN 1 ELSE 0 END) AS debit_count,
    SUM(CASE WHEN tx.txn_type = 'CREDIT' AND tx.account_id = tr.to_account_id   THEN 1 ELSE 0 END) AS credit_count
FROM transfers tr
LEFT JOIN transactions tx
       ON tx.reference = tr.reference
      AND tx.status = 'SUCCESS'
WHERE tr.status = 'SUCCESS'
GROUP BY tr.transfer_id, tr.reference
HAVING SUM(CASE WHEN tx.txn_type = 'DEBIT'  AND tx.account_id = tr.from_account_id THEN 1 ELSE 0 END) <> 1
    OR SUM(CASE WHEN tx.txn_type = 'CREDIT' AND tx.account_id = tr.to_account_id   THEN 1 ELSE 0 END) <> 1
ORDER BY tr.transfer_id;

-- -------------------------------------------------------------------
-- Check 3: references debited more than once on the same account
-- -------------------------------------------------------------------
SELECT
    reference,
    account_id,
    COUNT(*)    AS debit_count,
    SUM(amount) AS total_debited
FROM transactions
WHERE txn_type = 'DEBIT'
GROUP BY reference, account_id
HAVING COUNT(*) > 1
ORDER BY reference;

-- -------------------------------------------------------------------
-- Check 4: transactions whose reference is not in transfers (FND- excluded)
-- -------------------------------------------------------------------
SELECT tx.*
FROM transactions tx
LEFT JOIN transfers tr ON tr.reference = tx.reference
WHERE tr.reference IS NULL
  AND tx.reference NOT LIKE 'FND-%'
ORDER BY tx.txn_id;

-- -------------------------------------------------------------------
-- Check 5: FAILED transfers that still have a SUCCESS debit on the sender
-- -------------------------------------------------------------------
SELECT
    tr.transfer_id,
    tr.reference,
    tr.from_account_id,
    tx.txn_id,
    tx.amount AS debited_amount
FROM transfers tr
JOIN transactions tx
  ON tx.reference  = tr.reference
 AND tx.account_id = tr.from_account_id
 AND tx.txn_type   = 'DEBIT'
 AND tx.status     = 'SUCCESS'
WHERE tr.status = 'FAILED'
ORDER BY tr.transfer_id;

-- -------------------------------------------------------------------
-- Check 6: customers who sent more than their KYC daily limit in one day
-- Limits (section 1): Tier 1 = 50,000 | Tier 2 = 200,000 | Tier 3 = 5,000,000
-- Amount only (fee excluded). FAILED transfers are excluded because no money
-- left the wallet. SUCCESS and PENDING both count toward the limit.
-- -------------------------------------------------------------------
SELECT
    c.customer_id,
    c.full_name,
    c.kyc_tier,
    DATE(tr.created_at) AS transfer_day,
    SUM(tr.amount)      AS total_sent,
    CASE c.kyc_tier WHEN 1 THEN 50000 WHEN 2 THEN 200000 WHEN 3 THEN 5000000 END AS daily_limit
FROM transfers tr
JOIN accounts  a ON a.account_id  = tr.from_account_id
JOIN customers c ON c.customer_id = a.customer_id
WHERE tr.status <> 'FAILED'
GROUP BY c.customer_id, c.full_name, c.kyc_tier, DATE(tr.created_at)
HAVING SUM(tr.amount) > CASE c.kyc_tier WHEN 1 THEN 50000 WHEN 2 THEN 200000 WHEN 3 THEN 5000000 END
ORDER BY c.customer_id, transfer_day;

-- -------------------------------------------------------------------
-- Extra check (not required): debit amount must equal amount + fee,
-- credit amount must equal amount.
-- -------------------------------------------------------------------
SELECT tr.reference, tx.txn_id, tx.txn_type, tx.amount AS ledger_amount,
       CASE WHEN tx.txn_type = 'DEBIT' THEN tr.amount + tr.fee ELSE tr.amount END AS expected_amount
FROM transfers tr
JOIN transactions tx ON tx.reference = tr.reference
WHERE tx.amount <> CASE WHEN tx.txn_type = 'DEBIT' THEN tr.amount + tr.fee ELSE tr.amount END;
