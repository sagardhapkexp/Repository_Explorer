/**
 * Shared Playwright fixtures for Configure Link Type Fields specs.
 * Login/open path stays in openEditor (env-centralized); fixture supplies page objects.
 *
 * ChangeId : 2026-12-11-11-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Link Type
 * Changes log : Thin LT fixture with fieldsPage + openEditor helper export
 *  - All LT specs should import test/expect/openEditor from this fixture
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const playwright = require('@playwright/test');
const { LinkTypeFieldsPage } = require('../../../pages/link-type/LinkTypeFieldsPage');
const { openEditor } = require('../openEditor');

const { expect } = playwright;

const test = playwright.test.extend({
  fieldsPage: async ({ page }, use) => {
    await use(new LinkTypeFieldsPage(page));
  },
});

module.exports = {
  test,
  expect,
  openEditor,
};
