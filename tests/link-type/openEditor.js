require('dotenv').config();
const { expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/common/LoginPage');
const { ProjectSelectPage } = require('../../pages/common/ProjectSelectPage');

async function openEditor(page, fieldsPage) {
  const loginPage = new LoginPage(page);
  const projectSelectPage = new ProjectSelectPage(page);
  await loginPage.open(process.env.LINK_TYPE_URL);
  if (await loginPage.loginUsername.isVisible().catch(() => false)) {
    await loginPage.login(process.env.LINK_TYPE_USERNAME, process.env.LINK_TYPE_PASSWORD);
  }
  if (await projectSelectPage.projectSelectSearch.isVisible().catch(() => false)) {
    await projectSelectPage.selectProject(process.env.LINK_TYPE_PROJECT_NAME);
  }
  await expect(fieldsPage.newFieldButton).toBeVisible({ timeout: 20_000 });
}

module.exports = { openEditor };
