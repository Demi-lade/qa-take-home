# Section 1 — Transfer feature: business logic and edge cases

Feature: send Naira (₦) from a wallet to a bank account.

Key numbers used below:

| Rule | Value |
|---|---|
| Min / max per transfer | ₦100 / ₦1,000,000 |
| Daily limit | Tier 1 ₦50,000 · Tier 2 ₦200,000 · Tier 3 ₦5,000,000 |
| Fee | ₦25 if amount ≤ ₦5,000 · ₦50 if amount > ₦5,000 |
| Wallet must cover | amount + fee, balance never below ₦0 |
| PIN | 4 digits, 3 wrong attempts = transfers locked 24 h |

---

## 1. Edge cases and test scenarios (32, grouped)

### A. Amount
| # | Scenario | Expected |
|---|---|---|
| A1 | Send ₦99.99 and ₦99 (just below minimum) | Rejected with "minimum is ₦100" |
| A2 | Send exactly ₦100 | Accepted, fee ₦25, debit ₦125 |
| A3 | Send exactly ₦1,000,000 (Tier 3 user) | Accepted, fee ₦50 |
| A4 | Send ₦1,000,000.01 / ₦1,000,001 | Rejected with "maximum is ₦1,000,000" |
| A5 | Amount ₦0, negative (−₦500), empty | Rejected; Send button disabled or clear error |
| A6 | Amount with 3+ decimals (₦100.555), letters, symbols, spaces, pasted "1,000" | Rejected or normalised consistently; no rounding that changes what is debited |
| A7 | Amount entered in kobo precision (₦150.50) | Either supported end to end or blocked; ledger and bank amount must match |

### B. Fees
| # | Scenario | Expected |
|---|---|---|
| B1 | Send ₦5,000 exactly | Fee ₦25 (boundary is "up to ₦5,000") |
| B2 | Send ₦5,000.01 and ₦5,001 | Fee ₦50 |
| B3 | Fee shown on confirmation screen equals fee actually debited | Same values in UI, receipt and ledger |
| B4 | Fee is excluded from the daily limit count (confirm with PO, see Q2) | Limit counts amount only |

### C. Balance
| # | Scenario | Expected |
|---|---|---|
| C1 | Balance = amount + fee exactly (₦1,025 balance, send ₦1,000) | Accepted, balance becomes ₦0.00 |
| C2 | Balance covers amount but not the fee (₦1,000 balance, send ₦1,000) | Rejected "insufficient balance"; nothing debited |
| C3 | Two transfers sent at the same time from two devices, each alone affordable, together not | Only one succeeds; balance never negative (race condition) |
| C4 | Incoming credit arrives while a transfer is being processed | Final balance correct, no lost update |

### D. Daily limits (KYC tier)
| # | Scenario | Expected |
|---|---|---|
| D1 | Tier 1: total today ₦49,900, send ₦100 (reaches exactly ₦50,000) | Accepted |
| D2 | Tier 1: total today ₦50,000, send ₦100 | Rejected "daily limit reached" |
| D3 | Tier 2 at ₦199,999 then ₦100 / Tier 3 at ₦5,000,000 | Limit enforced per tier |
| D4 | A FAILED transfer earlier today | Does not use up the daily limit |
| D5 | A PENDING transfer earlier today | Counts toward the limit (to stop people bypassing it while bank is slow) |
| D6 | Transfers at 23:59:59 and 00:00:01 | Limit resets at the agreed time and timezone (WAT) |
| D7 | User upgrades from Tier 1 to Tier 2 mid-day | New limit applies straight away and counts today's total |

### E. Beneficiary and own account
| # | Scenario | Expected |
|---|---|---|
| E1 | Invalid account number (9 or 11 digits, letters) | Rejected before name lookup |
| E2 | Valid account, name lookup fails or times out | User cannot continue without a confirmed name |
| E3 | User's own bank account (same BVN / same name linked to profile) | Rejected "cannot send to your own account" |
| E4 | User changes the account number after the name was shown | Name is looked up again; old name not reused |

### F. PIN and lockout
| # | Scenario | Expected |
|---|---|---|
| F1 | Correct PIN on first try | Transfer proceeds |
| F2 | 3-digit, 5-digit, letters, empty PIN | Rejected as invalid format (should not count as an attempt — confirm, see Q5) |
| F3 | Wrong PIN twice, then correct | Succeeds; counter resets |
| F4 | Wrong PIN 3 times | Transfers locked for 24 hours with a clear message and unlock time |
| F5 | Try to transfer during lock (app, web, after reinstall, from another device) | Still locked everywhere (lock is server side) |
| F6 | Lock at 10:00, try at 09:59 and 10:00 next day | Locked, then unlocked |
| F7 | PIN not visible in logs, screenshots or API responses | PIN masked / never returned |

### G. Network, timeout and Pending
| # | Scenario | Expected |
|---|---|---|
| G1 | Bank does not respond in time | Transfer shows Pending, money held (not lost), user sees status |
| G2 | Pending then bank confirms success | Status becomes Successful, no second debit |
| G3 | Pending then bank confirms failure | Status Failed, amount **and fee** returned to wallet exactly once |
| G4 | User loses internet after tapping Send | App shows correct status when back online; no duplicate transfer |
| G5 | App killed / phone restarted during transfer | Same as G4 |
| G6 | Pending forever (bank never answers) | Defined maximum time, then auto-reversal or manual review |

### H. Duplicates and idempotency
| # | Scenario | Expected |
|---|---|---|
| H1 | Double-tap Send | One transfer only |
| H2 | Client retries the same request (same idempotency key) after a timeout | Second request returns the first result; debited once |
| H3 | User sends the same amount to the same person twice on purpose | Allowed (different requests), maybe with a "possible duplicate" warning |
| H4 | Same request replayed later (e.g. captured and resent) | Rejected or returns original result; no new debit |

### I. Security and other
| # | Scenario | Expected |
|---|---|---|
| I1 | Change the sender wallet ID in the API request to another user's wallet | 403, no transfer |
| I2 | Tamper with the amount or fee in the request after confirmation | Server recalculates fee; tampered request rejected |
| I3 | Frozen / closed wallet or account | Transfer blocked |
| I4 | Receipt, notification and transaction history | Show the same amount, fee, reference and status |

---

## 2. Top 3 riskiest scenarios

**1. Duplicate debit on retry or double tap (H1, H2, G2).**
If it fails, the customer loses money for one transfer (or the beneficiary gets paid twice and the company has to chase the money back). This hurts trust fast, creates support tickets and chargebacks, and on a large amount it is direct financial loss. In section 8, TRF-0004 shows exactly this defect in the data.

**2. Pending or failed transfer does not return the money (G3, G6).**
If the bank fails the transfer but the wallet is not refunded, the customer's money disappears from their point of view. The company ends up holding customer funds it should not, which is a regulatory issue (CBN complaints, audit findings) as well as a reputation one. Section 8's TRF-0005 is this defect.

**3. Balance or limit checks can be bypassed (C2, C3, D1–D5).**
If two concurrent transfers both pass the balance check, the wallet goes negative and the company has effectively lent money with no agreement to collect it. If daily KYC limits are not enforced, low-KYC accounts can move large sums, which is the pattern fraudsters and money launderers use, and it breaks the company's KYC/AML obligations. Section 8's TRF-0006 (Tier 1 sending ₦60,000) shows the limit gap.

---

## 3. Questions for the product owner (gaps in the rules)

1. **Fee and limits:** is the fee counted towards the daily limit, and is the ₦1,000,000 maximum the amount alone or amount + fee?
2. **Daily limit window:** is a "day" calendar day (midnight to midnight, WAT) or a rolling 24 hours? Do PENDING transfers count toward the limit? Do failed ones?
3. **Max vs Tier 1/2 limits:** a Tier 1 user can never reach ₦1,000,000. Should they see a "daily limit" error or an "upgrade your KYC" message?
4. **Fee on failure:** when a transfer fails, is the fee refunded too, or only the amount?
5. **PIN counting:** does an incorrectly formatted PIN (3 digits) count as a wrong attempt? Is the 3-attempt counter per day, per session, or until a correct PIN? Does the 24-hour lock also block other actions (airtime, bills), and can support unlock it early?
6. **"Own account" definition:** how do we know a bank account belongs to the user — BVN match, name match, or a saved list of linked accounts? What about a joint account or a business account the user owns?
7. **Pending timeout:** how long before a transfer becomes Pending, how often is it re-checked, and what is the maximum time before it is reversed? What does the user see and are they notified?
8. **Duplicates:** what counts as "the same request" — the same idempotency key, or the same amount + beneficiary within N minutes? Should a deliberate second identical transfer be allowed?
9. **Decimals:** are kobo amounts (₦150.50) allowed? How is rounding handled?
10. **Beneficiary name mismatch:** what happens if the name returned by the bank does not match what the user expected — can they continue?
11. **Time zone and limit reset:** WAT for everyone, including users abroad?
