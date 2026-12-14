/**
 * Expand To / Collapse All — call RepositoryExpPage context menu directly.
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Thin expandTo / collapseAll helpers
 *  - Scroll + dismiss menus/tour before Expand/Collapse right-click
 *  - Slim resetPackageCollapsed (single project expand + select)
 *  - Inline expand flyout logic; no repositoryActions catalog hop
 *  - resetPackageCollapsed: Collapse All menu then expander (unload deep DOM)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { settleBusy } = require('../../../shared');
const { selectNode } = require('../selectNode');

/**
 * Open Expand To / Expand flyout and return its item captions.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} parentLabel
 * @returns {Promise<string[]>}
 */
async function openExpandFlyout(repo, parentLabel) {
  const want = repo.normalizeMenuLabel(parentLabel);
  const items = repo.page.locator('.x-menu-item').filter({ visible: true });
  const count = await items.count();
  let item = null;
  for (let i = 0; i < count; i++) {
    const candidate = items.nth(i);
    const raw = await candidate
      .locator('.x-menu-item-text')
      .first()
      .innerText()
      .catch(() => '');
    if (repo.normalizeMenuLabel(raw) === want) {
      item = candidate;
      break;
    }
  }
  if (!item) {
    throw new Error(`Menu item "${parentLabel}" is not visible`);
  }

  const menusBefore = await repo.page
    .locator('.x-menu')
    .filter({ visible: true })
    .count();

  const arrow = item.locator('.x-menu-item-arrow').first();
  if (await arrow.isVisible().catch(() => false)) {
    await arrow.hover({ force: true }).catch(() => {});
  } else {
    await item.hover({ force: true }).catch(() => {});
  }

  let opened = await repo.page
    .locator('.x-menu')
    .filter({ visible: true })
    .nth(menusBefore)
    .waitFor({ state: 'visible', timeout: 1500 })
    .then(() => true)
    .catch(() => false);

  if (!opened) {
    await item.click({ timeout: 2000 }).catch(() => {});
    opened = await repo.page
      .locator('.x-menu')
      .filter({ visible: true })
      .nth(menusBefore)
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);
  }

  if (!opened) {
    return [];
  }
  return repo.getVisibleMenuItemNames({ topMostOnly: true });
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {string[]} aliases
 */
async function expandLevel(repo, nodeName, aliases) {
  const norm = (t) => repo.normalizeMenuLabel(t);
  const aliasSet = new Set(aliases.map(norm));

  await selectNode(repo, nodeName, { allowSearch: false });
  await repo.openContextMenuOnNode(nodeName);
  const top = await repo.getVisibleMenuItemNames();
  const parentLabels = ['Expand To', 'Expand'].filter((p) => {
    const want = norm(p);
    return top.some((t) => {
      const g = norm(t);
      return g === want || g.startsWith(`${want} `);
    });
  });
  if (!parentLabels.length) {
    await repo.closeOpenMenus().catch(() => {});
    throw new Error(
      `Expand To/Expand not in context menu on "${nodeName}". Found: ${
        top.join(', ') || '(none)'
      }`,
    );
  }

  let lastChildren = [];
  for (let pi = 0; pi < parentLabels.length; pi++) {
    const parent = parentLabels[pi];
    if (pi > 0) {
      await repo.closeOpenMenus().catch(() => {});
      await repo.openContextMenuOnNode(nodeName);
    }
    lastChildren = await openExpandFlyout(repo, parent);
    const hit = lastChildren.find((t) => aliasSet.has(norm(t)));
    if (hit) {
      await repo.clickVisibleMenuItemByLabel(hit, { withinLastMenu: true });
      await repo.confirmVisibleDialog({ accept: true });
      await settleBusy(repo.page, 8000);
      return;
    }
  }

  await repo.closeOpenMenus().catch(() => {});
  throw new Error(
    `Expand level ${aliases.join('/')} missing under ${parentLabels.join(
      '/',
    )} on "${nodeName}". Submenu: ${lastChildren.join(', ') || '(none)'}. Top: ${
      top.join(', ') || '(none)'
    }`,
  );
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {string[]} labels
 */
async function expandOrCollapseNamed(repo, nodeName, labels) {
  const norm = (t) => repo.normalizeMenuLabel(t);
  const labelSet = new Set(labels.map(norm));

  await selectNode(repo, nodeName, { allowSearch: false });
  await repo.openContextMenuOnNode(nodeName);
  const top = await repo.getVisibleMenuItemNames();
  const topHit = top.find((t) => labelSet.has(norm(t)));
  if (topHit) {
    await repo.clickVisibleMenuItemByLabel(topHit);
    await repo.confirmVisibleDialog({ accept: true });
    await settleBusy(repo.page, 8000);
    return;
  }

  const parentLabels = ['Expand To', 'Expand'].filter((p) => {
    const want = norm(p);
    return top.some((t) => {
      const g = norm(t);
      return g === want || g.startsWith(`${want} `);
    });
  });

  let lastChildren = [];
  for (let pi = 0; pi < parentLabels.length; pi++) {
    const parent = parentLabels[pi];
    if (pi > 0) {
      await repo.closeOpenMenus().catch(() => {});
      await repo.openContextMenuOnNode(nodeName);
    }
    lastChildren = await openExpandFlyout(repo, parent);
    const hit = lastChildren.find((t) => labelSet.has(norm(t)));
    if (hit) {
      await repo.clickVisibleMenuItemByLabel(hit, { withinLastMenu: true });
      await repo.confirmVisibleDialog({ accept: true });
      await settleBusy(repo.page, 8000);
      return;
    }
  }

  await repo.closeOpenMenus().catch(() => {});
  throw new Error(
    `Menu ${labels.join('/')} missing on "${nodeName}". Submenu: ${
      lastChildren.join(', ') || '(none)'
    }. Top: ${top.join(', ') || '(none)'}`,
  );
}

const LEVEL_ALIASES = {
  '1X': ['1x', '1X', '1'],
  '1': ['1x', '1X', '1'],
  '2X': ['2x', '2X', '2'],
  '2': ['2x', '2X', '2'],
  '3X': ['3x', '3X', '3'],
  '3': ['3x', '3X', '3'],
  'Expand All': ['Expand All', '+ Expand All'],
  ExpandAll: ['Expand All', '+ Expand All'],
};

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {'1X'|'2X'|'3X'|'Expand All'|string} [level]
 */
async function expandTo(repo, nodeName, level = '1X') {
  await repo.closeOpenMenus().catch(() => {});
  await repo.waitForMaskToDisappear().catch(() => {});
  await repo.dismissIntroTourIfPresent().catch(() => {});
  await repo.scrollTreeUntilCaption(nodeName, 15000).catch(() => {});
  if (level === 'Expand All' || level === 'ExpandAll') {
    await expandOrCollapseNamed(repo, nodeName, LEVEL_ALIASES.ExpandAll);
    return;
  }
  const aliases = LEVEL_ALIASES[level] || LEVEL_ALIASES['1X'];
  await expandLevel(repo, nodeName, aliases);
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function collapseAll(repo, nodeName) {
  await repo.closeOpenMenus().catch(() => {});
  await repo.waitForMaskToDisappear().catch(() => {});
  await repo.scrollTreeUntilCaption(nodeName, 15000).catch(() => {});
  await expandOrCollapseNamed(repo, nodeName, [
    'Collapse All',
    '- Collapse All',
  ]);
}

/**
 * Collapse via tree expander (no context menu).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 */
async function collapseViaExpander(repo, packageName) {
  const expanded = await repo.getTreeNodeExpandedState(packageName);
  if (expanded !== 'true') return;
  const {
    TreeNavigator,
  } = require('../../../pages/repository-explorer/TreeNavigator');
  const tree = new TreeNavigator(repo.page);
  const { byCell, bySpan } = tree.nodeByName(packageName);
  const label = (await byCell.isVisible().catch(() => false)) ? byCell : bySpan;
  const row = label.locator('xpath=ancestor::*[@role="row"][1]');
  const expander = row
    .locator(
      '.x-tree-expander, .x-tree-elbow-plus, .x-tree-elbow-end-plus, img.x-tree-ec-icon',
    )
    .first();
  if (await expander.isVisible().catch(() => false)) {
    await expander.click({ force: true });
    await repo.waitForMaskToDisappear().catch(() => {});
  }
}

/**
 * Baseline: Collapse All (or expander), then select package ready for Expand To.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 * @param {string} projectName
 */
async function resetPackageCollapsed(repo, packageName, projectName) {
  await repo.closeOpenMenus().catch(() => {});
  await repo.dismissIntroTourIfPresent().catch(() => {});
  await repo.expandTreeNode(projectName).catch(() => {});
  await selectNode(repo, packageName, { allowSearch: false });
  // Context Collapse All unloads deep rows better than expander alone.
  await collapseAll(repo, packageName).catch(() => {});
  await collapseViaExpander(repo, packageName);
  if ((await repo.getTreeNodeExpandedState(packageName)) === 'true') {
    await collapseViaExpander(repo, packageName);
  }
  await selectNode(repo, packageName, { allowSearch: false });
}

module.exports = {
  expandTo,
  collapseAll,
  collapseViaExpander,
  resetPackageCollapsed,
};
