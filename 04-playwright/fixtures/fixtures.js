const base = require('@playwright/test');
const { RegisterPage } = require('../pages/RegisterPage');
const { LoginPage } = require('../pages/LoginPage');
const { MenuPage } = require('../pages/MenuPage');
const { OpenAccountPage } = require('../pages/OpenAccountPage');
const { AccountsOverviewPage } = require('../pages/AccountsOverviewPage');
const { TransferPage } = require('../pages/TransferPage');
const { newUser } = require('../utils/testData');

/**
 * Page objects are injected as fixtures.
 * `registeredUser` gives each test its OWN brand-new user (logged in),
 * so no test depends on another test or on run order.
 */
const test = base.test.extend({
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  menu: async ({ page }, use) => use(new MenuPage(page)),
  openAccountPage: async ({ page }, use) => use(new OpenAccountPage(page)),
  overviewPage: async ({ page }, use) => use(new AccountsOverviewPage(page)),
  transferPage: async ({ page }, use) => use(new TransferPage(page)),

  registeredUser: async ({ registerPage }, use) => {
    const user = newUser();
    await registerPage.goto();
    await registerPage.register(user);
    await base.expect(registerPage.welcomeHeading(user.username)).toBeVisible();
    await use(user);
  },
});

module.exports = { test, expect: base.expect };
