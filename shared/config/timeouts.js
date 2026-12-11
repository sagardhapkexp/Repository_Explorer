/**
 * Shared timeout values (milliseconds) for TopTeam UI automation.
 *
 * ChangeId : 2026-12-10-12-10-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation
 * Changes log : AFTER_CREATE_MS for post-create auto-select pause before locate
 *  - POLL_MS for short Ext menu/tool poll loops
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const Timeouts = {
  PAGE_LOAD: 30000,
  ELEMENT_VISIBLE: 5000,
  ELEMENT_VISIBLE_SHORT: 2000,
  DIALOG: 15000,
  MASK: 15000,
  SHORT_WAIT_MS: 500,
  MEDIUM_WAIT_MS: 800,
  POLL_MS: 150,
  AFTER_NAV_MS: 2000,
  AFTER_ACTION_MS: 1500,
  AFTER_CREATE_MS: 1000,
  LOGIN_FORM: 15000,
  PROJECT_SELECT: 15000,
};

module.exports = { Timeouts };
