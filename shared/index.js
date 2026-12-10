/**
 * Shared TopTeam Playwright building blocks used by every suite.
 */
const { env } = require('./config/env');
const { Timeouts } = require('./config/timeouts');
const locators = require('./config/locators');
const { LoginPage } = require('../pages/common/LoginPage');
const { ProjectSelectPage } = require('../pages/common/ProjectSelectPage');
const { SidePanelPage } = require('../pages/common/SidePanelPage');
const { MyAccountPage } = require('../pages/common/MyAccountPage');
const { loginAndSelectProject } = require('./helpers/loginAndSelectProject');
const extChrome = require('./helpers/extChrome');
const uniqueName = require('./helpers/uniqueName');
const appScriptError = require('./helpers/appScriptError');
const { clickRobust } = require('./helpers/clickRobust');

module.exports = {
  env,
  Timeouts,
  locators,
  LoginPage,
  ProjectSelectPage,
  SidePanelPage,
  MyAccountPage,
  loginAndSelectProject,
  clickRobust,
  ...extChrome,
  ...uniqueName,
  ...appScriptError,
};
