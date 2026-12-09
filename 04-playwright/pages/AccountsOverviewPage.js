const { expect } = require('@playwright/test');
const { parseMoney } = require('../utils/testData');

class AccountsOverviewPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Accounts Overview' });
    this.table = page.locator('#accountTable');
  }

  accountLink(accountId) {
    return this.table.getByRole('link', { name: String(accountId), exact: true });
  }

  accountRow(accountId) {
    // The `has` locator is searched INSIDE each row, so it must not start from #accountTable again.
    return this.table.getByRole('row').filter({
      has: this.page.getByRole('link', { name: String(accountId), exact: true }),
    });
  }

  /** All account numbers listed, in table order. */
  async accountIds() {
    await expect(this.table.getByRole('link').first()).toBeVisible();
    return (await this.table.getByRole('link').allTextContents()).map(t => t.trim());
  }

  /** Balance column (2nd cell) of the given account, as a number. */
  async balanceOf(accountId) {
    const row = this.accountRow(accountId);
    await expect(row).toBeVisible();
    const balanceText = await row.getByRole('cell').nth(1).textContent();
    return parseMoney(balanceText);
  }
}

module.exports = { AccountsOverviewPage };
