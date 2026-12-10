/** Headed + slowMo for watching the link-type automation. */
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
        launchOptions: { slowMo: 700 },
      },
    })),
};
