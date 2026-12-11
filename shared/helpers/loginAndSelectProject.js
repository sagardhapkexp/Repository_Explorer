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

  if (await loginPage.loginUsername.isVisible().catch(() => false)) {
    const user = opts.username || env.username;
    const pass = opts.password || env.password;
    if (!user || !pass) {
      throw new Error('TOPTEAM_USERNAME / TOPTEAM_PASSWORD missing - set them in .env');
    }
    await loginPage.login(user, pass);
  }

  // One transient product Script Error during Home settle — close and continue.
  await dismissScriptErrorIfPresent(page);

  const projectName = opts.projectName || env.projectName;
  const searchAppeared = await projectSelectPage.projectSelectSearch
    .waitFor({ state: 'visible', timeout: Timeouts.DIALOG })
    .then(() => true)
    .catch(() => false);
  const dialogAppeared =
    searchAppeared ||
    (await projectSelectPage.projectSelectDialog.isVisible().catch(() => false));

  if (dialogAppeared) {
    if (!projectName) {
      throw new Error('PROJECT_NAME missing - set it in .env');
    }
    await projectSelectPage.selectProject(projectName);
  }

  // If a late Script Error blocked the shell, dismiss once more and re-check dialog.
  if (await dismissScriptErrorIfPresent(page)) {
    if (await projectSelectPage.isOpen()) {
      if (!projectName) {
        throw new Error('PROJECT_NAME missing - set it in .env');
      }
      await projectSelectPage.selectProject(projectName);
    }
  }

  return { loginPage, projectSelectPage };
}

module.exports = { loginAndSelectProject };
