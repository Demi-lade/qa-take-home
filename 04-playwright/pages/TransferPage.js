const { expect } = require('@playwright/test');

class TransferPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    // These fields have no <label>; ids are the stable hook.
    this.amountInput = page.locator('input#amount');
    this.fromAccount = page.locator('select#fromAccountId');
    this.toAccount = page.locator('select#toAccountId');
    this.transferButton = page.getByRole('button', { name: 'Transfer' });
    this.completeHeading = page.getByRole('heading', { name: 'Transfer Complete!' });
  }

  async transfer(amount, fromId, toId) {
    // Both dropdowns are filled by AJAX; wait for the accounts we need to be there.
    await expect(this.fromAccount.locator(`option[value="${fromId}"]`)).toBeAttached();
    await expect(this.toAccount.locator(`option[value="${toId}"]`)).toBeAttached();
    await this.amountInput.fill(String(amount));
    await this.fromAccount.selectOption(String(fromId));
    await this.toAccount.selectOption(String(toId));
    await this.transferButton.click();
  }

  /** e.g. "$25.00 has been transferred from account #13344 to account #13455." */
  successMessage(amount, fromId, toId) {
    const text = `$${Number(amount).toFixed(2)} has been transferred from account #${fromId} to account #${toId}.`;
    return this.page.getByText(text);
  }
}

module.exports = { TransferPage };
