/**
 * Right-click Delete / Refresh Child Records (uses shared selectNode).
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : selectNode + performAction for 3-layer right-click rewrite
 *  - Drop catalog hop; deleteNode / refreshChildRecords call RepositoryExpPage directly
 *  - selectNode moved to helpers/repository-explorer/selectNode.js (re-exported here)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { selectNode } = require('../selectNode');

/**
 * Right-click Delete on a node (confirm Yes when confirm !== false).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ confirm?: boolean, allowSearch?: boolean }} [opts]
 */
async function deleteNode(repo, nodeName, opts = {}) {
  await selectNode(repo, nodeName, { allowSearch: opts.allowSearch === true });
  await repo.runRightClickAction(nodeName, 'Delete');
  await repo.confirmVisibleDialog({ accept: opts.confirm !== false });
  await repo.waitForMaskToDisappear().catch(() => {});
}

/**
 * Right-click Refresh Child Records.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ allowSearch?: boolean }} [opts]
 */
async function refreshChildRecords(repo, nodeName, opts = {}) {
  await selectNode(repo, nodeName, { allowSearch: opts.allowSearch === true });
  await repo.runRightClickAction(nodeName, 'Refresh Child Records');
  await repo.waitForMaskToDisappear().catch(() => {});
}

module.exports = {
  selectNode,
  deleteNode,
  refreshChildRecords,
};
