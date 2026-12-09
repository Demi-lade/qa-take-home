# Section 2 Part B — Negative tests on `POST /transfer`

Endpoint: `POST {{baseUrl}}/transfer?fromAccountId=&toAccountId=&amount=` with header `Accept: application/json`
Accounts used: source **#33546** → destination **#33657** (User A, captured by folder 01, not hardcoded).
How "Actual" was captured: Collection Runner (see the `runner-results/` folder). Each request's first test is named `ACTUAL -> HTTP <code>: <body>`. A failed `EXPECTED ->` test is a defect.

| # | Input | Expected | Actual (status + response) | Balance changed? | Result |
|---|---|---|---|---|---|
| N1 | `amount=0` | 400 "amount must be greater than 0"; no transaction | **200** `Successfully transferred $0 from account #33546 to account #33657` | No | **FAIL** — a zero transfer is accepted and reported as successful |
| N2 | `amount=-50` | 400, negative amount rejected; balances unchanged | **200** `Successfully transferred $-50 from account #33546 to account #33657` | **Yes** — source went **up** from 405.50 to 455.50 (money pulled from the destination) | **FAIL — Critical** |
| N3 | `amount=abc` | 400 "amount must be a number" | **404**, empty body | No | **Partial** — rejected, but wrong status (404 = "not found") and no error message |
| N4 | `toAccountId=999999999` | 400/404 "account not found"; source not debited | **400** `Could not find account number 33546 and/or 999999999` | No | **PASS** (minor: message doesn't say which account is missing) |
| N5 | `amount=99999999` (more than balance) | 400 "insufficient funds"; balance unchanged | **200** `Successfully transferred $99999999 from account #33546 to account #33657` | **Yes** — source went from 455.50 to **−99,999,543.50** | **FAIL — Critical** (unlimited overdraft) |
| N6 | `amount` missing | 400 "amount is required" | **500** with an HTML error page (`<!DOCTYPE html …`, 5.7 KB) | No | **FAIL** — server error instead of validation; returns an HTML page from a JSON API |

## Summary

- 4 of 6 negative inputs are handled wrongly. The API does **no server-side validation of the amount**: zero, negative and larger-than-balance amounts all return 200 and move money.
- N2 and N5 are the most serious because they change balances. N5 leaves the account at −₦99,999,543.50.
- Section 5's S4.4 also shows `amount=10.123456` is accepted with 6 decimal places.
- A transfer API should check that the amount is numeric, > 0, has at most 2 decimal places and is ≤ the available balance, and return 400 with a clear message otherwise. A missing parameter should be 400, not 500.
