/**
 * Shared path for Repository Explorer saved Playwright storageState.
 *
 * ChangeId : 2026-12-09-15-55-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added AUTH_STATE_PATH for setup project + RE specs reuse
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const path = require('path');

const AUTH_STATE_PATH = path.join(
  process.cwd(),
  '.auth',
  'repository-explorer.json',
);

module.exports = { AUTH_STATE_PATH };
