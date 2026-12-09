const { expect } = require('@playwright/test');

class OpenAccountPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    // The two dropdowns have no <label>; their ids are the stable hook.
    this.accountType = page.locator('select#type');
    this.fromAccount = page.locator('select#fromAccountId');
    this.openButton = page.getByRole('button', { name: 'Open New Account' });
    this.openedHeading = page.getByRole('heading', { name: 'Account Opened!' });
    this.congratsText = page.getByText('Congratulations, your account is now open.');
    this.newAccountLink = page.locator('#newAccountId');
  }

  /**
   * Opens a new account and returns its account number.
   * @param {'CHECKING'|'SAVINGS'} type
   */
  async open(type) {
    await this.accountType.selectOption({ label: type });
    // The "from account" list is filled by an AJAX call; wait until it has an option.
    await expect(this.fromAccount.locator('option').first()).toBeAttached();
    await this.openButton.click();
    await expect(this.openedHeading).toBeVisible();
    await expect(this.newAccountLink).toHaveText(/^\d+$/);
    return (await this.newAccountLink.textContent()).trim();
  }
}

module.exports = { OpenAccountPage };
