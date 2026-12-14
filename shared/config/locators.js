/**
 * Shared ExtJS / TopTeam locators used across feature suites.
 *
 * ChangeId : 2026-12-13-13-50-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Drop unused CLASS_X_MASK / MASK_MSG / TREE_VIEW / GRID_ROW / TREE_NODE_TEXT exports
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const INTRO_SKIP_BUTTON = '.introjs-skipbutton.tsIntroSkipButtonCls';
const CLASS_X_TREE_SCROLLER = '.x-tree-view.x-scroller';
const CLASS_X_GRID_VIEW = '.x-grid-view';
const CLOSE_BUTTONS_CSS =
  "a.x-tool-close, a.x-btn:has-text('Exit'), a.x-btn:has-text('Cancel')";

module.exports = {
  INTRO_SKIP_BUTTON,
  CLASS_X_TREE_SCROLLER,
  CLASS_X_GRID_VIEW,
  CLOSE_BUTTONS_CSS,
};
