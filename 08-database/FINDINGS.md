# Section 8 — Database validation findings

Database: SQLite (queries are standard SQL and also run on PostgreSQL / MySQL).
Files: `schema_and_data.sql` (the given script), `validation_queries.sql` (one query per check, plus one extra).

## Results

| Check | Rows found | Result |
|---|---|---|
| 1. Stored vs calculated balance | 2 | Account 1002: stored 52,900, calculated 50,875, diff **+2,025**. Account 1003: stored 101,950, calculated 100,950, diff **+1,000** |
| 2. SUCCESS transfer without exactly 1 debit + 1 credit | 2 | TRF-0003: 1 debit, **0 credits**. TRF-0004: **2 debits**, 1 credit |
| 3. Reference debited more than once on same account | 1 | TRF-0004 on account 1002, debited twice (2 × 2,025 = 4,050) |
| 4. Transaction reference not in transfers (excl. FND-) | 1 | txn 15, TRF-0099, DEBIT 1,000 on account 1003 |
| 5. FAILED transfer with a SUCCESS debit | 1 | TRF-0005: account 1001 debited 8,050 although the transfer failed |
| 6. Customer over daily KYC limit | 1 | Tunde Bello (Tier 1, limit 50,000) sent 60,000 on 2026-10-07 (TRF-0006) |
| Extra: ledger amount ≠ amount (+ fee) | 0 | All ledger amounts match their transfer |

## What is wrong and what I would do next

1. **TRF-0004 double debit (checks 1, 2, 3):** Tunde's account 1002 was debited 2,025 twice, one second apart, which looks like a retry that the idempotency check did not stop. Next: raise a Critical bug against the idempotency/retry logic, reverse txn 10, and add a unique constraint on (reference, account_id, txn_type).
2. **TRF-0003 has no credit (check 2):** Chioma (1003) was debited 15,050 but Ada (1001) never received the 15,000, so money left one wallet and landed nowhere. Next: raise a Critical bug, credit 1001 with 15,000 after confirming with finance, and find why the credit leg was not written (the debit and credit should be one database transaction).
3. **TRF-0099 orphan debit (checks 1, 4):** account 1003 has a 1,000 debit whose reference has no transfer record, so there is no audit trail for it. Next: trace where TRF-0099 came from in the application logs, and add a foreign key from transactions.reference to transfers (with an exception for FND- funding).
4. **TRF-0005 failed but debited (check 5):** Ada was charged 8,050 for a transfer that failed and was never refunded, which breaks the rule "if it fails, the money is returned". Next: raise a Critical bug against the failure/reversal flow and refund 8,050 to account 1001.
5. **Tier 1 limit exceeded (check 6):** a Tier 1 customer sent 60,000 in one transfer against a 50,000 daily limit, so the KYC limit is not enforced (a compliance issue, not only a bug). Next: raise a High bug, check whether limits are checked per transfer only, and add boundary tests at 50,000 and 50,001.

## Important observation: check 1 does not catch everything

Account 1001 **passes** check 1 (stored 71,900 = calculated 71,900), but it is still wrong. Two errors cancel each other in the ledger:

- it is missing the 15,000 credit from TRF-0003, and
- it has the wrong 8,050 debit from the failed TRF-0005.

Ada's correct balance should be 100,000 − 20,050 + 15,000 = **94,950**, so she is short by **23,050**. The stored balance appears to have been updated from the same broken ledger rows. This is why reconciliation needs to check the ledger against the transfers table (checks 2 and 5), not only the balance against the ledger.

Account 1002's stored balance (52,900) equals the correct value: 100,000 + 20,000 − 5,025 − 2,025 − 60,050 = 52,900. So for 1002 the stored balance is right and the **ledger** is wrong (the extra debit row). For 1003, the stored balance is correct by the same logic (117,000 credits − 15,050 = 101,950), and the TRF-0099 ledger row is the problem.
