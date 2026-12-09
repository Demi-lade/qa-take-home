# Section 4 — Playwright web tests (ParaBank)

## Run

```bash
cd 04-playwright
npm install
npx playwright install chromium
npx playwright test --project=chromium
npx playwright show-report        # opens the HTML report (playwright-report/index.html)
```

Latest run: **4 passed, 0 failed** (Chromium, 17.4 s) — see `html-report-screenshot.png`.

## Structure

```
04-playwright/
├── playwright.config.js     baseURL, Chromium project, HTML reporter
├── fixtures/fixtures.js     page objects as fixtures + `registeredUser` (fresh user per test)
├── pages/                   one page object per screen
│   ├── RegisterPage.js
│   ├── LoginPage.js
│   ├── MenuPage.js          left "Account Services" menu
│   ├── OpenAccountPage.js
│   ├── AccountsOverviewPage.js
│   └── TransferPage.js
├── tests/parabank.spec.js   the 4 tests
└── utils/testData.js        fake data, unique usernames, money parsing
```

## Tests

| # | Test | What it proves |
|---|---|---|
| 1 | Register a new user | Unique username each run; "Welcome <user>" and success text shown; user is logged in |
| 2 | Wrong password | Error heading + "could not be verified" message; user not logged in |
| 3 | Open Savings account | New account number appears as a link in Accounts Overview |
| 4 | Transfer between own accounts | "Transfer Complete!" message names the amount and both accounts; source −25, destination +25 |

## Design decisions

- **Independent tests:** every test that needs a user gets its own new user from the `registeredUser` fixture, so tests run in parallel and in any order.
- **No hard waits:** only web-first assertions (`expect(...).toBeVisible()`), `toBeAttached()` for AJAX-loaded dropdowns and `expect.poll` for balances.
- **Locators:** role and text locators wherever ParaBank gives an accessible name (buttons, links, headings, table rows). ParaBank's form fields have **no `<label>` elements**, so:
  - register fields are found by their row caption text (`getByRole('row').filter({ has: getByText('First Name:') })`),
  - login inputs, dropdowns and the amount field use their stable `id`/`name` attribute. This is documented in each page object.
- **Money** is compared in cents to avoid floating-point errors.
- `retries: 1` because the public demo site is shared and sometimes slow or resets.

## Notes

- If the demo site's data has been reset or registration fails with "This username already exists", rerun — usernames are random.
