const { env } = require('../config/env');
const { Timeouts } = require('../config/timeouts');
const { LoginPage } = require('../../pages/common/LoginPage');
const { ProjectSelectPage } = require('../../pages/common/ProjectSelectPage');
const { dismissScriptErrorIfPresent } = require('./appScriptError');

/**
 * Open the app, log in if the form is shown, and select the project if the
 * "Select a Project" dialog appears. Does NOT wait for any feature screen.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Settle after login, dismiss one transient Script Error, ensure project dialog is closed
 *  - Works with saved storageState (skips credential entry when login form is absent)
 *  - Fail-fast when BASE_URL/APPLICATION_URL missing before open
 *  - Detect project dialog with isOpen/visible instead of waitFor(DIALOG)
 *  - After credential login: wait for dialog or login form gone; fail if still on login
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ username?: string, password?: string, projectName?: string, url?: string }} [opts]
 */
async function loginAndSelectProject(page, opts = {}) {
  const loginPage = new LoginPage(page);
  const projectSelectPage = new ProjectSelectPage(page);

  if (!opts.url && !env.applicationUrl && !env.baseUrl) {
    throw new Error(
      'BASE_URL or APPLICATION_URL missing - set them in .env (or pass opts.url)',
    );
  }

  await loginPage.open(opts.url);

  // Dismiss a leftover info dialog (e.g. a previous bad-login alert)
  const infoOk = page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'OK', exact: true });
  if (await infoOk.isVisible().catch(() => false)) {
    await infoOk.click();
  }

  let didLogin = false;
  if (await loginPage.loginUsername.isVisible().catch(() => false)) {
    const user = opts.username || env.username;
    const pass = opts.password || env.password;
    if (!user || !pass) {
      throw new Error(
        'TOPTEAM_USERNAME / TOPTEAM_PASSWORD missing - set them in .env',
      );
    }
    await loginPage.login(user, pass);
    didLogin = true;
  }

  // One transient product Script Error during Home settle — close and continue.
  await dismissScriptErrorIfPresent(page);

  const projectName = opts.projectName || env.projectName;

  if (didLogin) {
    // After real login, wait for project dialog or login form to clear.
    const settled = await Promise.race([
      projectSelectPage.projectSelectDialog
        .waitFor({ state: 'visible', timeout: Timeouts.DIALOG })
        .then(() => 'dialog')
        .catch(() => null),
      loginPage.loginUsername
        .waitFor({ state: 'hidden', timeout: Timeouts.DIALOG })
        .then(() => 'shell')
        .catch(() => null),
    ]);
    if (!settled && (await loginPage.loginUsername.isVisible().catch(() => false))) {
      throw new Error(
        'Login did not leave the login form — check TOPTEAM_USERNAME / TOPTEAM_PASSWORD in .env',
      );
    }
  }

  // Quick check when already authenticated (no DIALOG timeout burn).
  if (await projectSelectPage.isOpen()) {
    if (!projectName) {
      throw new Error('PROJECT_NAME missing - set it in .env');
    }
    await projectSelectPage.selectProject(projectName);
  }

  if (await dismissScriptErrorIfPresent(page)) {
    if (await projectSelectPage.isOpen()) {
      if (!projectName) {
        throw new Error('PROJECT_NAME missing - set it in .env');
      }
      await projectSelectPage.selectProject(projectName);
    }
  }

  if (await loginPage.loginUsername.isVisible().catch(() => false)) {
    throw new Error(
      'Still on login form after loginAndSelectProject — check TOPTEAM_USERNAME / TOPTEAM_PASSWORD in .env',
    );
  }

  return { loginPage, projectSelectPage };
}

module.exports = { loginAndSelectProject };
