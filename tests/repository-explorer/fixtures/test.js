/**
 * Shared Playwright fixtures for Repository Explorer specs.
 * Auth comes from project storageState (auth.setup.js) — no UI login here.
 *
 * ChangeId : 2026-12-09-15-55-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : repositoryExplorerReady uses ensureRepositoryExplorerReady (saved auth only)
 *  - Stop re-exporting ensureRepositoryExplorerReady (import helper directly if needed)
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const playwright = require('@playwright/test');

const {
  failIfScriptErrorPresent,
  SidePanelPage,
  MyAccountPage,
  LoginPage,
} = require('../../../shared');

const { loadTestData } = require('../../../config/testData');

const {
  ensureRepositoryExplorerReady,
} = require('../../../helpers/repository-explorer/repositoryExplorerReady');

const { RepositoryExpPage } = require('../../../pages/repository-explorer/RepositoryExpPage');

const { expect } = playwright;

const test = playwright.test.extend({
  testData: async ({}, use) => {
    await use(loadTestData());
  },

  repositoryExplorerReady: async ({ page, testData }, use, testInfo) => {
    const repo = await ensureRepositoryExplorerReady(page, testData);
    await use(repo);
    await failIfScriptErrorPresent(page, testInfo);
  },

  repoPage: async ({ page }, use) => {
    await use(new RepositoryExpPage(page));
  },

  sidePanel: async ({ page }, use) => {
    await use(new SidePanelPage(page));
  },

  myAccount: async ({ page }, use) => {
    await use(new MyAccountPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});

module.exports = {
  test,
  expect,
};
