/**
 * Open Configure Link Type Fields editor via shared env + common login pages.
 *
 * ChangeId : 2026-12-11-10-50-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Link Type
 * Changes log : Use shared env.linkType* instead of raw process.env; fail-fast on missing URL/creds
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/common/LoginPage');
const { ProjectSelectPage } = require('../../pages/common/ProjectSelectPage');
const { env } = require('../../shared');

async function openEditor(page, fieldsPage) {
  if (!env.linkTypeUrl) {
    throw new Error('LINK_TYPE_URL missing - set it in .env');
  }

  const loginPage = new LoginPage(page);
  const projectSelectPage = new ProjectSelectPage(page);
  await loginPage.open(env.linkTypeUrl);

  if (await loginPage.loginUsername.isVisible().catch(() => false)) {
    if (!env.linkTypeUsername || !env.linkTypePassword) {
      throw new Error(
        'LINK_TYPE_USERNAME / LINK_TYPE_PASSWORD missing - set them in .env',
      );
    }
    await loginPage.login(env.linkTypeUsername, env.linkTypePassword);
  }

  if (await projectSelectPage.projectSelectSearch.isVisible().catch(() => false)) {
    if (!env.linkTypeProjectName) {
      throw new Error('LINK_TYPE_PROJECT_NAME missing - set it in .env');
    }
    await projectSelectPage.selectProject(env.linkTypeProjectName);
  }

  await expect(fieldsPage.newFieldButton).toBeVisible({ timeout: 20_000 });
}

module.exports = { openEditor };
