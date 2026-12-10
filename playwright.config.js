/**
 * Single Playwright config for all TopTeam UI suites.
 * Each project runs one app's tests from its own folder.
 *
 * ChangeId : 2026-12-09-15-55-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation
 * Changes log : Added repository-explorer-setup + storageState for saved login reuse
 *  - Switch Repository Explorer from WebKit to Chrome
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
require('dotenv').config();

const { defineConfig, devices } = require('@playwright/test');
const {AUTH_STATE_PATH, } = require('./helpers/repository-explorer/authState');

const reUse = {
  ...devices['Desktop Chrome'],
  channel: 'chrome',
  baseURL: process.env.BASE_URL,
  viewport: { width: 1920, height: 1080 },
  actionTimeout: 15_000,
  trace: process.env.PW_TRACE || 'on',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  headless: process.env.PW_HEADLESS === '1',
};

module.exports = defineConfig({
  timeout: 180_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  projects: [
    {
      name: 'repository-explorer-setup',
      testDir: './tests/repository-explorer',
      testMatch: /auth\.setup\.js/,
      use: { ...reUse },
    },
    {
      name: 'repository-explorer',
      testDir: './tests/repository-explorer',
      testIgnore: /auth\.setup\.js/,
      dependencies: ['repository-explorer-setup'],
      use: {
        ...reUse,
        storageState: AUTH_STATE_PATH,
      },
    },
    {
      name: 'link-type',
      testDir: './tests/link-type',
      use: {
        // Playwright baseURL is origin only; the full editor URL stays in LINK_TYPE_URL
        baseURL: (process.env.LINK_TYPE_URL || '').split('#')[0],
        viewport: { width: 1600, height: 900 },
        actionTimeout: 12_000,
        trace: 'on',
      },
    },
  ],
});
