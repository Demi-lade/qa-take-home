// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,              // tests are independent, so order does not matter
  workers: 2,                       // keep load on the shared public demo site low
  retries: 1,                       // the public demo site is sometimes slow or resets its data
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    // Trailing slash matters: page.goto('register.htm') resolves to .../parabank/register.htm
    baseURL: 'https://parabank.parasoft.com/parabank/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
