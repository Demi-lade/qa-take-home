const { test, expect } = require('../fixtures/fixtures');
const { newUser, TRANSFER_AMOUNT } = require('../utils/testData');

test.describe('ParaBank web', () => {

  test('1. register a new user and confirm the account is created', async ({ registerPage, menu }) => {
    const user = newUser(); // unique username on every run

    await registerPage.goto();
    await registerPage.register(user);

    await expect(registerPage.welcomeHeading(user.username),
      'Welcome heading with the new username should be shown after registering').toBeVisible();
    await expect(registerPage.successMessage(),
      'Registration success message should be shown').toBeVisible();
    await expect(menu.logOutLink, 'New user should be logged in (Log Out link visible)').toBeVisible();
  });

  test('2. login with a wrong password shows an error', async ({ registeredUser, menu, loginPage }) => {
    await menu.logOut();
    await loginPage.login(registeredUser.username, 'WrongPassword123');

    await expect(loginPage.errorHeading, 'Error heading should be shown').toBeVisible();
    await expect(loginPage.errorMessage, 'Credentials error message should be shown').toBeVisible();
    await expect(menu.logOutLink, 'User must NOT be logged in').toBeHidden();
  });

  test('3. open a new Savings account and see it in Accounts Overview', async ({ registeredUser, menu, openAccountPage, overviewPage }) => {
    await menu.openNewAccount();
    const newAccountId = await openAccountPage.open('SAVINGS');
    await expect(openAccountPage.congratsText).toBeVisible();

    await menu.accountsOverview();
    await expect(overviewPage.accountLink(newAccountId),
      `New account ${newAccountId} should be listed in Accounts Overview`).toBeVisible();
  });

  test('4. transfer funds between two own accounts and check balances', async ({ registeredUser, menu, openAccountPage, overviewPage, transferPage }) => {
    // Arrange: a second account so the user has two accounts to transfer between.
    await menu.openNewAccount();
    const toId = await openAccountPage.open('SAVINGS');

    await menu.accountsOverview();
    const ids = await overviewPage.accountIds();
    const fromId = ids.find(id => id !== toId);
    const fromBefore = await overviewPage.balanceOf(fromId);
    const toBefore = await overviewPage.balanceOf(toId);

    // Act
    await menu.transferFunds();
    await transferPage.transfer(TRANSFER_AMOUNT, fromId, toId);

    // Assert: success message
    await expect(transferPage.completeHeading, 'Transfer Complete! heading should be shown').toBeVisible();
    await expect(transferPage.successMessage(TRANSFER_AMOUNT, fromId, toId),
      'Success message should name the amount and both accounts').toBeVisible();

    // Assert: balances (compared in cents to avoid floating point errors)
    await menu.accountsOverview();
    const cents = n => Math.round(n * 100);
    // expect.poll re-reads the page until the value matches (the table loads by AJAX).
    await expect.poll(async () => cents(await overviewPage.balanceOf(fromId)),
      { message: `Source ${fromId} should decrease by ${TRANSFER_AMOUNT}` })
      .toBe(cents(fromBefore) - cents(TRANSFER_AMOUNT));
    await expect.poll(async () => cents(await overviewPage.balanceOf(toId)),
      { message: `Destination ${toId} should increase by ${TRANSFER_AMOUNT}` })
      .toBe(cents(toBefore) + cents(TRANSFER_AMOUNT));
  });
});
