/**
 * Shared dotenv load and env accessors for TopTeam UI suites.
 * Feature projects add their own keys in a local wrapper if needed.
 *
 * ChangeId : 2026-12-10-22-50-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added TOPTEAM_DISPLAY_NAME → env.displayName for Project Admin / team member
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
require('dotenv').config();

const env = {
  baseUrl: String(process.env.BASE_URL || '').replace(/\/+$/, ''),
  applicationUrl: String(process.env.APPLICATION_URL || ''),
  restBasePath: String(process.env.REST_BASE_PATH || 'rest/ttmRESTSrv.dll/1').replace(/^\/+|\/+$/g, ''),
  username: process.env.TOPTEAM_USERNAME,
  password: process.env.TOPTEAM_PASSWORD,
  /** TopTeam UI display name (Project Administrator / team member). */
  displayName: String(process.env.TOPTEAM_DISPLAY_NAME || '').trim(),
  nonAdminUsername: process.env.NON_ADMIN_USERNAME,
  nonAdminPassword: process.env.NON_ADMIN_PASSWORD,
  projectName: process.env.PROJECT_NAME,
};

module.exports = { env };
