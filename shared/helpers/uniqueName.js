/**
 * Unique captions / names for automation rows (PW_ prefix + run stamp).
 *
 * ChangeId : 2026-12-13-13-50-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Remove unused uniqueOfLength export; keep runStamp internal
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */

function runStamp() {
  return Date.now();
}

/** Unique field or list caption: `prefix` plus a timestamp. */
function uniqueCaption(prefix) {
  return `${prefix}_${runStamp()}`;
}

module.exports = { uniqueCaption };
