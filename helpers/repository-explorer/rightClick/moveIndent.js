/**
 * Move Up/Down and Indent Left/Right — page horizontal tools directly.
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Thin move/indent helpers for 3-layer rewrite
 *  - moveToThenCancel requires Move/Quick Explorer dialog visible before cancel
 *  - dragOnto: scroll source+target into view (avoid select that scrolls target away)
 *  - Call runRightClickHorizontalTool directly (no action catalog)
 *  - indentRight: refresh + re-expand upper before returning (tree lag)
 *  - moveDown/Up: allowSearch + re-expand parent after tool (QA sibling order)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { selectNode } = require('../selectNode');

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {string[]} labels
 */
async function clickHorizontalTool(repo, nodeName, labels) {
  let lastErr;
  for (const label of labels) {
    try {
      await repo.runRightClickHorizontalTool(nodeName, label);
      return;
    } catch (e) {
      lastErr = e;
      await repo.closeOpenMenus().catch(() => {});
    }
  }
  throw lastErr || new Error(`Horizontal tool not found: ${labels.join('/')}`);
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName: string }} opts
 * @returns {Promise<{ before: object }>}
 */
async function moveDown(repo, nodeName, opts) {
  const parentName = opts.parentName;
  const allowSearch = opts.allowSearch === true;
  await repo.expandTreeNode(parentName).catch(() => {});
  await selectNode(repo, nodeName, { parentName, allowSearch });
  const before = await repo.getSiblingTriplet(parentName, nodeName);
  if (!before.lower) {
    throw new Error(
      `Move Down not applicable on "${nodeName}" under "${parentName}" (no lower sibling). ` +
        `order=${JSON.stringify(before.order)}`,
    );
  }
  await clickHorizontalTool(repo, nodeName, ['Move Down']);
  await repo.waitForMaskToDisappear().catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  await selectNode(repo, parentName, { allowSearch }).catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  return { before };
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName: string }} opts
 */
async function moveUp(repo, nodeName, opts) {
  const parentName = opts.parentName;
  const allowSearch = opts.allowSearch === true;
  await repo.expandTreeNode(parentName).catch(() => {});
  await selectNode(repo, nodeName, { parentName, allowSearch });
  const before = await repo.getSiblingTriplet(parentName, nodeName);
  if (!before.upper) {
    throw new Error(
      `Move Up not applicable on "${nodeName}" under "${parentName}" (no upper sibling). ` +
        `order=${JSON.stringify(before.order)}`,
    );
  }
  await clickHorizontalTool(repo, nodeName, ['Move up', 'Move Up']);
  await repo.waitForMaskToDisappear().catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  await selectNode(repo, parentName, { allowSearch }).catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  return { before };
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName: string, allowSearch?: boolean }} opts
 * @returns {Promise<{ before: object, newParent: string }>}
 */
async function indentRight(repo, nodeName, opts) {
  const parentName = opts.parentName;
  const allowSearch = opts.allowSearch === true;
  await repo.expandTreeNode(parentName).catch(() => {});
  await selectNode(repo, nodeName, { parentName, allowSearch });
  const before = await repo.getSiblingTriplet(parentName, nodeName);
  if (!before.upper) {
    throw new Error(
      `Indent Right not applicable on "${nodeName}" (no upper sibling)`,
    );
  }
  const upper = before.upper;
  if (
    await repo.isTreeNodeUnderParent(nodeName, upper, { expandParent: true })
  ) {
    throw new Error(
      `Indent Right pre-condition: "${nodeName}" already under "${upper}"`,
    );
  }
  await clickHorizontalTool(repo, nodeName, [
    'Indent Right',
    'Right Indent',
    'Indent right',
  ]);
  await repo.waitForMaskToDisappear().catch(() => {});
  // Ext tree can lag / re-virtualize after Indent — refresh then expand new parent.
  await repo.refreshExplorer().catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  await repo.expandTreeNode(upper).catch(() => {});
  return { before, newParent: upper };
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName: string, allowSearch?: boolean }} opts
 */
async function indentLeft(repo, nodeName, opts) {
  const parentName = opts.parentName;
  const allowSearch = opts.allowSearch === true;
  await repo.expandTreeNode(parentName).catch(() => {});
  const wasChild = await repo.isTreeNodeUnderParent(nodeName, parentName, {
    expandParent: true,
  });
  if (!wasChild) {
    throw new Error(
      `Indent Left not applicable: "${nodeName}" not under "${parentName}"`,
    );
  }
  await selectNode(repo, nodeName, { parentName, allowSearch });
  await clickHorizontalTool(repo, nodeName, [
    'Indent Left',
    'Left Indent',
    'Indent left',
  ]);
  await repo.expandTreeNode(parentName).catch(() => {});
  return { leftParent: parentName };
}

/**
 * Open Move To (Quick Explorer), require dialog, then cancel.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName?: string }} [opts]
 * @returns {Promise<{ dialog: import('@playwright/test').Locator }>}
 */
async function moveToThenCancel(repo, nodeName, opts = {}) {
  await selectNode(repo, nodeName, {
    parentName: opts.parentName,
    allowSearch: true,
  });
  await repo.closeOpenMenus().catch(() => {});
  try {
    await repo.openContextMenuOnNode(nodeName);
    await repo.clickContextMenuHorizontalTool('Move To');
  } catch {
    await repo.closeOpenMenus().catch(() => {});
    try {
      await clickHorizontalTool(repo, nodeName, ['Move To']);
    } catch {
      await repo.runRightClickAction(nodeName, 'Move').catch(() => {});
    }
  }

  const dialog = repo.visibleDialog(/Move|Quick Explorer/i);
  const shown = await dialog
    .waitFor({ state: 'visible', timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  if (!shown) {
    throw new Error(
      `Move To dialog not visible after opening on "${nodeName}"`,
    );
  }
  await repo.confirmVisibleDialog({ accept: false });
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.waitForMaskToDisappear().catch(() => {});
  await repo.closeOpenMenus().catch(() => {});
  return { dialog };
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {string} targetName
 */
async function dragOnto(repo, nodeName, targetName) {
  await repo.scrollTreeUntilCaption(targetName, 15000);
  await repo.scrollTreeUntilCaption(nodeName, 15000);
  if (!(await repo.isTreeCaptionInDom(targetName))) {
    await repo.scrollTreeUntilCaption(targetName, 15000);
  }
  await repo.dragTreeNodeOntoNode(nodeName, targetName);
}

module.exports = {
  moveDown,
  moveUp,
  indentRight,
  indentLeft,
  moveToThenCancel,
  dragOnto,
};
