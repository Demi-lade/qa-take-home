// The "Account Services" menu shown on the left of every page after login.
class MenuPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.openNewAccountLink = page.getByRole('link', { name: 'Open New Account' });
    this.accountsOverviewLink = page.getByRole('link', { name: 'Accounts Overview' });
    this.transferFundsLink = page.getByRole('link', { name: 'Transfer Funds' });
    this.logOutLink = page.getByRole('link', { name: 'Log Out' });
  }

  async openNewAccount() { await this.openNewAccountLink.click(); }
  async accountsOverview() { await this.accountsOverviewLink.click(); }
  async transferFunds() { await this.transferFundsLink.click(); }
  async logOut() { await this.logOutLink.click(); }
}

module.exports = { MenuPage };
