/**
 * Headed + slowMo for watching the link-type automation.
 *
 * ChangeId : 2026-12-10-23-42-00
 * Changed Dt : 10-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Preserve --start-maximized when merging slowMo launchOptions
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
require('dotenv').config();
const base = require('./playwright.config');

module.exports = {
  ...base,
  projects: base.projects
    .filter((p) => p.name === 'link-type')
    .map((p) => ({
      ...p,
      use: {
        ...p.use,
        headless: false,
        launchOptions: {
          ...(p.use && p.use.launchOptions),
          slowMo: 700,
        },
      },
    })),
};
