/**
 * Shared dotenv load and env accessors for TopTeam UI suites.
 * Feature projects add their own keys in a local wrapper if needed.
 */
require('dotenv').config();

const env = {
  baseUrl: String(process.env.BASE_URL || '').replace(/\/+$/, ''),
  applicationUrl: String(process.env.APPLICATION_URL || ''),
  restBasePath: String(process.env.REST_BASE_PATH || 'rest/ttmRESTSrv.dll/1').replace(/^\/+|\/+$/g, ''),
  username: process.env.TOPTEAM_USERNAME,
  password: process.env.TOPTEAM_PASSWORD,
  nonAdminUsername: process.env.NON_ADMIN_USERNAME,
  nonAdminPassword: process.env.NON_ADMIN_PASSWORD,
  projectName: process.env.PROJECT_NAME,
};

module.exports = { env };
