class LoginPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    // Exception to the role/label rule: the ParaBank login inputs have no label,
    // placeholder or accessible name, so the stable `name` attribute is the only
    // reliable hook. The button uses a role locator.
    this.usernameInput = page.locator('#loginPanel input[name="username"]');
    this.passwordInput = page.locator('#loginPanel input[name="password"]');
    this.loginButton = page.getByRole('button', { name: 'Log In' });
    this.errorHeading = page.getByRole('heading', { name: 'Error!' });
    this.errorMessage = page.getByText('The username and password could not be verified.');
  }

  async goto() {
    await this.page.goto('index.htm');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

module.exports = { LoginPage };
