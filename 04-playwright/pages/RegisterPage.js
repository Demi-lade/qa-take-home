class RegisterPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.form = page.locator('#customerForm');
    this.registerButton = page.getByRole('button', { name: 'Register' });
  }

  // ParaBank's register form has no <label> elements: each field sits in a table row
  // next to its caption text ("First Name:"). So we find the row by its visible text
  // and take the input inside it (text locator + role).
  field(caption) {
    return this.form
      .getByRole('row')
      .filter({ has: this.page.getByText(caption, { exact: true }) })
      .locator('input');
  }

  async goto() {
    await this.page.goto('register.htm');
  }

  async register(user) {
    await this.field('First Name:').fill(user.firstName);
    await this.field('Last Name:').fill(user.lastName);
    await this.field('Address:').fill(user.street);
    await this.field('City:').fill(user.city);
    await this.field('State:').fill(user.state);
    await this.field('Zip Code:').fill(user.zipCode);
    await this.field('Phone #:').fill(user.phone);
    await this.field('SSN:').fill(user.ssn);
    await this.field('Username:').fill(user.username);
    await this.field('Password:').fill(user.password);
    await this.field('Confirm:').fill(user.password);
    await this.registerButton.click();
  }

  welcomeHeading(username) {
    return this.page.getByRole('heading', { name: `Welcome ${username}` });
  }

  successMessage() {
    return this.page.getByText('Your account was created successfully. You are now logged in.');
  }
}

module.exports = { RegisterPage };
