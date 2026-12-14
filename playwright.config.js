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
 *  - Use machine screen size: viewport null + Chrome --start-maximized (no fixed 1920x1080)
 *  - Drop deviceScaleFactor when viewport is null (Playwright rejects the combo)
 *  - Default trace retain-on-failure for RE and Link Type (override RE via PW_TRACE)
 *  - Headless (PW_HEADLESS=1): fixed 1920x1080 — maximize is unreliable and clips Ext wizard footers
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
require('dotenv').config();

const { defineConfig, devices } = require('@playwright/test');
const {AUTH_STATE_PATH, } = require('./helpers/repository-explorer/authState');

const isHeadless = process.env.PW_HEADLESS === '1';

// Headed: fill the OS window. Headless: fixed size so Ext wizard Next/Exit stay in view.
const windowUse = isHeadless
  ? {
      viewport: { width: 1920, height: 1080 },
      launchOptions: {
        args: ['--window-size=1920,1080'],
      },
    }
  : {
      viewport: null,
      launchOptions: {
        args: ['--start-maximized'],
      },
    };

const { deviceScaleFactor: _ignoredScale, ...desktopChrome } =
  devices['Desktop Chrome'];

const reUse = {
  ...desktopChrome,
  channel: 'chrome',
  baseURL: process.env.BASE_URL,
  ...windowUse,
  actionTimeout: 15_000,
  trace: process.env.PW_TRACE || 'retain-on-failure',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  headless: isHeadless,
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
        ...windowUse,
        actionTimeout: 12_000,
        trace: process.env.PW_TRACE || 'retain-on-failure',
      },
    },
  ],
});
