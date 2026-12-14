/**
 * Shared TopTeam Playwright building blocks used by every suite.
 *
 * ChangeId : 2026-12-14-17-30-00
 * Changed Dt : 14-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Export dismissIntroTourIfPresent (global introjs-floating dismiss)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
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
const {
  dismissIntroTourIfPresent,
} = require('./helpers/dismissIntroTour');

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
  dismissIntroTourIfPresent,
  ...extChrome,
  ...uniqueName,
  ...appScriptError,
};
