/**
 * Login once for Repository Explorer and save Playwright storageState.
 * All RE specs load this file via project storageState — no UI re-login.
 *
 * ChangeId : 2026-12-09-15-55-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Auth setup writes .auth/repository-explorer.json after login + project select
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */

const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { loginAndSelectProject, env } = require('../../shared');
const { loadTestData } = require('../../config/testData');
const { AUTH_STATE_PATH } = require('../../helpers/repository-explorer/authState');
const {
  ensureRepositoryExplorerReady,
} = require('../../helpers/repository-explorer/repositoryExplorerReady');

test('authenticate repository explorer', async ({ page }) => {
  const testData = loadTestData();
  const projectName =
    testData.project_to_select || env.projectName || 'Kitchen-Sink';
  const username = testData.sysadmin_username || env.username;
  const password = testData.sysadmin_password || env.password;

  await loginAndSelectProject(page, {
    username,
    password,
    projectName,
    url: env.applicationUrl
      ? undefined
      : `${env.baseUrl}#ReposExplorer`,
  });

  await ensureRepositoryExplorerReady(page, testData);

  await expect(page.locator('.x-treelist-item-tool.x-fa.fa-cog')).toBeVisible({
    timeout: 20000,
  });

  fs.mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });
  await page.context().storageState({ path: AUTH_STATE_PATH });
});
