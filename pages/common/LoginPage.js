const { env } = require('../../shared/config/env');
const { Timeouts } = require('../../shared/config/timeouts');
const { clickRobust } = require('../../shared/helpers/clickRobust');

/**
 * TopTeam login screen.
 * Guest-login fields also exist in the DOM but are not visible.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Wait for login overlay to clear after submit so callers do not race the shell
 *  - open() accepts saved storageState sessions (shell) without requiring login form
 *  - Wait for "Initializing application" to clear before requiring login or rail
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
class LoginPage {
  constructor(page) {
    this.page = page;
    this.loginUsername = page
      .getByRole('textbox', { name: 'Username' })
      .filter({ visible: true });
    this.loginPassword = page
      .getByRole('textbox', { name: 'Password' })
      .filter({ visible: true });
    this.loginSubmit = page.getByRole('button', { name: 'Login', exact: true });
    // ExtJS busy dialog shown while credentials are validated.
    this.loginBusy = page.getByText('Logging in, please wait...');
    this.appShellRail = page.locator('.x-treelist-item-tool.x-fa.fa-cog');
  }

  /**
   * Open BASE_URL + APPLICATION_URL from env, or the given full url.
   * Waits for the login form OR an already-authenticated shell (storageState).
   */
  async open(url) {
    if (!env.baseUrl && !url) {
      throw new Error('BASE_URL missing - set it in .env');
    }
    const target = url || `${env.baseUrl}${env.applicationUrl || ''}`;
    await this.page.goto(target, { waitUntil: 'domcontentloaded' });

    // storageState / cold Ext bootstrap often shows this before login or shell.
    const initializing = this.page
      .getByText(/Initializing application/i)
      .filter({ visible: true })
      .first();
    if (await initializing.isVisible().catch(() => false)) {
      await initializing.waitFor({ state: 'hidden', timeout: 120000 });
    }

    const loginShown = await this.loginUsername
      .waitFor({ state: 'visible', timeout: Timeouts.LOGIN_FORM })
      .then(() => true)
      .catch(() => false);
    if (!loginShown) {
      await this.appShellRail.waitFor({
        state: 'visible',
        timeout: Timeouts.LOGIN_FORM * 4,
      });
    }
  }

  /**
   * Sign in with visible Username / Password, then wait until the busy
   * overlay is gone so the next step can see the project dialog or shell.
   */
  async login(username, password) {
    await this.loginUsername.fill(username);
    await this.loginPassword.fill(password);
    await clickRobust(this.loginSubmit, Timeouts.LOGIN_FORM);
    await this.waitUntilLoginSettled();
  }

  /** Wait until "Logging in, please wait..." is hidden (or never appeared). */
  async waitUntilLoginSettled() {
    const visible = await this.loginBusy
      .waitFor({ state: 'visible', timeout: Timeouts.ELEMENT_VISIBLE_SHORT })
      .then(() => true)
      .catch(() => false);
    if (visible) {
      await this.loginBusy.waitFor({
        state: 'hidden',
        timeout: Timeouts.PAGE_LOAD,
      });
    }
  }
}

module.exports = { LoginPage };
