# QA Engineer (Mid-Level) — Take-Home Submission

## Contents

| Section | Folder / file | Status |
|---|---|---|
| 1. Business logic & edge cases | `01-business-logic/Transfer_Feature_Test_Analysis.md` | Done |
| 2. API testing — Postman | `02-postman/` (collection, environment, negative results, runner screenshots) | Done |
| 3. Mobile automation — Appium | — | Not attempted (see below) |
| 4. Web automation — Playwright | `04-playwright/` (4/4 passed, `html-report-screenshot.png`) | Done |
| 5. Security & failure scenarios | `05-security/Security_and_Failure_Tests.md` | Done |
| 6. Bug reports | `06-bug-reports/Bug_Reports.xlsx` | Done |
| 7. Test cases | `07-test-cases/Transfer_Test_Cases.xlsx` | Done |
| 8. Database validation | `08-database/` (`validation_queries.sql`, `FINDINGS.md`) | Done |
| 9. Performance — k6 | — | Not attempted (see below) |
| Time report | `time-report.png` | Done |

## How to run each part

### Section 2 — Postman
1. Register two users on https://parabank.parasoft.com/parabank/register.htm with fake details (User A, User B).
2. Postman → Import `02-postman/ParaBank_QA.postman_collection.json` and `02-postman/ParaBank.postman_environment.json`.
3. In the environment, set `username`/`password` (User A) and `usernameB`/`passwordB` (User B). Leave the ID fields empty — the collection fills them.
4. Select the **ParaBank QA** environment → Collection → **Run** → keep the folder order → Run.
   - `01 - Happy path` (Part A): login → accounts → open destination account → balances before → transactions → transfer → balances after → transactions after.
   - `02 - Negative transfer tests` (Part B).
   - `05 - Security` (section 5 API checks).
5. Results: `02-postman/runner-results/` (screenshots), `02-postman/NEGATIVE_TEST_RESULTS.md`.

In the negative and security folders, the first test of each request is named `ACTUAL -> HTTP <code>: <body>` so the Runner shows the real behaviour. The other tests describe the **expected secure behaviour**, so a failing test there is a finding, not a broken script.

### Section 4 — Playwright
```bash
cd 04-playwright
npm install
npx playwright install chromium
npx playwright test --project=chromium
npx playwright show-report
```
Details in `04-playwright/README.md`.

### Section 8 — Database
SQLite:
```bash
cd 08-database
sqlite3 ledger.db < schema_and_data.sql
sqlite3 -header -column ledger.db < validation_queries.sql
```
The queries also run unchanged on PostgreSQL and MySQL.

## Use of AI assistance

I used an AI assistant (Claude) during this assessment, and I want to be clear about which parts came from it.

**Drafted by the AI, then reviewed by me:**
- Section 1: the edge cases, top risks and product-owner questions
- Section 2: the Postman collection, including the test scripts and request chaining, and the environment file
- Section 4: the Playwright project (page objects, fixtures, tests, config)
- Section 5: the test plan (steps and expected results) and the Postman security requests
- Section 6: the bug report wording, based on the results of my own test run
- Section 7: the 8 test cases
- Section 8: the SQL queries and the findings note
- This README

**Done by me:**
- Registered the test users on ParaBank and set up the Postman environment
- Ran the Postman collection with the Collection Runner and took the screenshots. All "Actual" results come from my runs.
- Reviewed the Postman test scripts and edited them in Postman while debugging failed requests (the login and account requests)
- Did the browser tests by hand: S5 (special characters), S7 (going offline) and S8 (double-clicking Transfer)
- Installed and ran Playwright. Test 4 failed on the first run because of a locator mistake; the AI corrected the locator, and I reran the tests until all 4 passed.
- Tracked my time in Toggl

The time in the table below is the time I tracked while doing this work. It does not include the time the AI spent writing drafts.

## Time spent

Tracked with Toggl Track (`time-report.png`): **1 h 47 min total**, under the 3-hour limit.

Approximate split (estimated from my session, not separate Toggl entries):

| Section | Time |
|---|---|
| 2. Postman: setup, environment, runs, debugging | ~50 min |
| 5. Security: Postman S3/S4/S6 + browser S5/S7/S8 | ~15 min |
| 4. Playwright: install, run, fix one locator, rerun | ~20 min |
| 1, 6, 7, 8: documents, bug reports, test cases, SQL: review | ~15 min |
| README / packaging | ~7 min |
| **Total** | **1 h 47 min** |

## Assumptions

- **Section 1/7:** the fee is not counted toward the daily limit or the ₦1,000,000 maximum. "Up to ₦5,000" includes ₦5,000 (fee ₦25). Daily limit = calendar day in WAT. PENDING transfers count toward the limit, FAILED ones do not. (These are listed as product-owner questions in section 1.)
- **Section 2:** the destination account is created by the collection (`POST /createAccount`, SAVINGS) on every run, so the run never depends on existing data. ParaBank moves a default opening deposit from the source account when this happens; balances are captured **after** that, so the transfer checks are not affected.
- **Section 5:** ParaBank's REST API has no tokens or sessions — "as User A" means using User A's login and account IDs. Whether other users' data is reachable without credentials is exactly what S1/S2 test.
- **Section 8:** check 6 counts SUCCESS (and would count PENDING) transfers; FAILED transfers are excluded because no money left the wallet.
- **Playwright:** ParaBank form fields have no `<label>` elements, so a few locators use stable `id`/`name` attributes; this is documented in the page objects.

## Not done / next steps

- **Section 3 (Appium) and section 9 (k6)** were not attempted within the time limit. Next I would: (3) build the Maven/TestNG POM project with `BaseTest`, `BasePage`, `LoginPage`, `CatalogPage`, `CartPage`, `CheckoutPage`, accessibility-id locators and a `config.properties`; (9) write the k6 script with `setup()` registration/login, the 0→10→0 ramp and the p95 < 800 ms / < 1 % error thresholds.
- Add the Postman collection to CI with Newman, and the Playwright tests to a GitHub Actions workflow.
- Turn the section 8 queries into a scheduled reconciliation job that alerts on any row returned.
