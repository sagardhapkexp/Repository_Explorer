/**
 * Repository Explorer Display Options — Show Record Disp.Id.
 *
 * ChangeId : 2026-12-13-10-15-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Explorer Preferences open/toggle Disp.Id; read + navigate by Disp.Id
 *  - setQueryMode Cached/On Demand; always refreshExplorer after Apply
 *  - treeSearchFinds for Cached miss vs On Demand hit proofs
 *  - Moved from rightClick/ to helpers/repository-explorer/ (prefs/search, not context menu)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');

const DISP_ID_LABEL = 'Show Record Disp.Id';
const QUERY_MODE_CACHED = 'Query All Records at Once (Cached)';
const QUERY_MODE_ON_DEMAND = 'Query Records on Expand (On Demand)';

/**
 * @param {string} caption
 * @returns {string|null} e.g. PKG-10131
 */
function parseDispIdFromCaption(caption) {
  const m = String(caption || '')
    .replace(/\s+/g, ' ')
    .trim()
    .match(/\[([^\]]+)\]\s*$/);
  return m ? m[1].trim() : null;
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function openExplorerPreferences(repo) {
  const page = repo.page;
  await repo.closeOpenMenus().catch(() => {});
  const gear = page
    .locator('.tsIntroDiffOpts, [data-qtip*="Diff and Explorer Preferences" i]')
    .filter({ visible: true })
    .first();
  await gear.waitFor({ state: 'visible', timeout: 15000 });
  await gear.click({ force: true });
  const item = page
    .locator('.x-menu-item-text')
    .filter({ visible: true })
    .getByText('Explorer Preferences', { exact: true })
    .first();
  await item.waitFor({ state: 'visible', timeout: 10000 });
  await item.click();
  await page
    .getByText(DISP_ID_LABEL, { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
}

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{ found: boolean, checked: boolean }>}
 */
async function readShowDispIdChecked(page) {
  return page.evaluate((labelText) => {
    const label = [...document.querySelectorAll('label, .x-form-cb-label')].find(
      (el) =>
        (el.innerText || '').replace(/\s+/g, ' ').trim() === labelText &&
        el.offsetWidth > 0,
    );
    if (!label) return { found: false, checked: false };
    const field =
      label.closest('.x-field, .x-form-item, .x-form-type-checkbox') ||
      label.parentElement;
    const input = field?.querySelector('input[type="checkbox"]');
    const checked =
      (input && input.checked) ||
      !!field?.classList.contains('x-form-cb-checked') ||
      !!field?.querySelector('.x-form-cb-checked');
    return { found: true, checked: !!checked };
  }, DISP_ID_LABEL);
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function applyExplorerPreferences(repo) {
  const page = repo.page;
  const field = page
    .locator('.x-field, .x-form-item')
    .filter({ hasText: DISP_ID_LABEL })
    .filter({ visible: true })
    .first();
  const dialog = field
    .locator(
      'xpath=ancestor::*[contains(@class,"x-window") or contains(@class,"x-panel-body")][1]',
    )
    .first();
  const apply = dialog
    .getByRole('button', { name: /^Apply$/i })
    .filter({ visible: true })
    .first()
    .or(
      page
        .locator('.x-window, .x-panel')
        .filter({ visible: true })
        .filter({ hasText: DISP_ID_LABEL })
        .getByRole('button', { name: /^Apply$/i })
        .filter({ visible: true })
        .first(),
    )
    .or(
      page
        .locator('.x-btn')
        .filter({ visible: true })
        .filter({ hasText: /^Apply$/i })
        .first(),
    );
  await apply.waitFor({ state: 'visible', timeout: 10000 });
  await apply.click({ force: true });
  await repo.waitForMaskToDisappear().catch(() => {});
  // Wait until Display Options UI is gone.
  await page
    .getByText(DISP_ID_LABEL, { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'hidden', timeout: 15000 })
    .catch(async () => {
      await page.keyboard.press('Escape').catch(() => {});
    });
  await repo.waitForMaskToDisappear().catch(() => {});
}

/**
 * Toggle Show Record Disp.Id and Apply. Leaves dialog closed.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {boolean} enabled
 */
async function setShowDispId(repo, enabled) {
  await openExplorerPreferences(repo);
  let state = await readShowDispIdChecked(repo.page);
  if (!state.found) {
    throw new Error(`Explorer Preferences: "${DISP_ID_LABEL}" checkbox not found`);
  }
  if (state.checked !== enabled) {
    const label = repo.page
      .locator('label.x-form-cb-label, .x-form-cb-label')
      .filter({ hasText: new RegExp(`^${DISP_ID_LABEL.replace(/\./g, '\\.')}$`) })
      .filter({ visible: true })
      .first();
    await label.click({ force: true });
    state = await readShowDispIdChecked(repo.page);
    if (state.checked !== enabled) {
      // Fallback: click the checkbox input / wrap.
      const field = repo.page
        .locator('.x-field.x-form-type-checkbox')
        .filter({ hasText: DISP_ID_LABEL })
        .filter({ visible: true })
        .first();
      await field.locator('input[type="checkbox"], .x-form-checkbox').first().click({
        force: true,
      });
      state = await readShowDispIdChecked(repo.page);
    }
    if (state.checked !== enabled) {
      throw new Error(
        `Could not set "${DISP_ID_LABEL}" to ${enabled} (checked=${state.checked})`,
      );
    }
  }
  await applyExplorerPreferences(repo);
  // Cached mode especially needs Refresh before captions/search cache update.
  if (typeof repo.refreshExplorer === 'function') {
    await repo.refreshExplorer();
  }
}

/**
 * Set Explorer Query Behavior radio and Apply + Refresh Explorer.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {'cached'|'onDemand'} mode
 */
async function setQueryMode(repo, mode) {
  const label =
    mode === 'onDemand' ? QUERY_MODE_ON_DEMAND : QUERY_MODE_CACHED;
  await openExplorerPreferences(repo);
  const radioLabel = repo.page
    .getByText(label, { exact: true })
    .filter({ visible: true })
    .first();
  await radioLabel.waitFor({ state: 'visible', timeout: 15000 });
  const field = radioLabel
    .locator(
      'xpath=ancestor::*[contains(@class,"x-form-item") or contains(@class,"x-field") or self::label][1]',
    )
    .first();
  const input = field
    .locator('input[type="radio"]')
    .first()
    .or(radioLabel);
  await input.click({ force: true }).catch(async () => {
    await radioLabel.click({ force: true });
  });
  await applyExplorerPreferences(repo);
  if (typeof repo.refreshExplorer === 'function') {
    await repo.refreshExplorer();
  }
}

/**
 * Ensure Show Record Disp.Id is on (open prefs only when needed).
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function ensureDispIdEnabled(repo) {
  // Fast path: any visible Disp.Id suffix on tree cell captions.
  const already = await repo.page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '.x-tree-view .x-grid-cell-inner, span.x-tree-node-text',
      ),
    ]
      .filter((el) => el.offsetWidth > 0)
      .some((el) => /\[[^\]]+\]\s*$/.test((el.innerText || '').trim())),
  );
  if (already) return;
  await setShowDispId(repo, true);
}

/**
 * True when RE tree Search Name/Title, Id picker lists a hit for query.
 * Does not select the node. Clears/uses the search box via _runTreeSearch.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} query
 */
async function treeSearchFinds(repo, query) {
  return repo._runTreeSearch(String(query), { requireHit: false });
}

/**
 * Full tree caption including optional Disp.Id (Disp.Id is often on the cell, not only the span).
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName bare caption (no Disp.Id required)
 */
async function readTreeCaptionForNode(repo, nodeName) {
  const caption = await repo.page.evaluate((name) => {
    const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = /\[[^\]]+\]\s*$/.test(String(name))
      ? new RegExp(`^${escaped}$`)
      : new RegExp(`^${escaped}(?:\\s*\\[[^\\]]+\\])?$`);
    const cells = [
      ...document.querySelectorAll(
        '.x-tree-view .x-grid-cell-inner, .tsIntroExplorerTree .x-grid-cell-inner, span.x-tree-node-text',
      ),
    ];
    for (const el of cells) {
      if (el.offsetWidth <= 0) continue;
      const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
      if (re.test(t)) return t;
    }
    return null;
  }, nodeName);
  if (!caption) {
    throw new Error(`Tree caption for "${nodeName}" not found in RE tree`);
  }
  return caption;
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function assertDispIdVisibleOnTree(repo, nodeName) {
  let lastCaption = '';
  await expect
    .poll(
      async () => {
        lastCaption = await readTreeCaptionForNode(repo, nodeName);
        return parseDispIdFromCaption(lastCaption);
      },
      {
        timeout: 20000,
        message: `Expected Disp.Id visible on "${nodeName}" (last caption "${lastCaption}")`,
      },
    )
    .toBeTruthy();
  return parseDispIdFromCaption(lastCaption);
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function assertDispIdHiddenOnTree(repo, nodeName) {
  let lastCaption = '';
  await expect
    .poll(
      async () => {
        lastCaption = await readTreeCaptionForNode(repo, nodeName);
        return parseDispIdFromCaption(lastCaption);
      },
      {
        timeout: 20000,
        message: `Expected Disp.Id hidden on "${nodeName}" (last caption "${lastCaption}")`,
      },
    )
    .toBeNull();
}

/**
 * Read unique Disp.Id (e.g. PKG-10131) from tree caption. Requires Show Record Disp.Id on.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function readNodeDispId(repo, nodeName) {
  if (!(await repo.isTreeNodeVisible(nodeName))) {
    await repo.scrollTreeUntilCaption(nodeName, 20000).catch(() => {});
  }
  if (!(await repo.isTreeNodeVisible(nodeName))) {
    await repo.selectNodeViaSearch(nodeName, { waitForEditor: false });
  }
  const caption = await readTreeCaptionForNode(repo, nodeName);
  const dispId = parseDispIdFromCaption(caption);
  if (!dispId) {
    throw new Error(
      `No Disp.Id on "${nodeName}" (caption "${caption}"). Enable Show Record Disp.Id first.`,
    );
  }
  return dispId;
}

/**
 * Click the tree row whose caption ends with [dispId].
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} dispId
 */
async function clickTreeNodeByDispId(repo, dispId) {
  const escaped = String(dispId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const byDisp = repo.page
    .locator('.x-tree-view .x-grid-cell-inner, span.x-tree-node-text')
    .filter({ visible: true })
    .filter({ hasText: new RegExp(`\\[${escaped}\\]`) })
    .first();
  await byDisp.waitFor({ state: 'visible', timeout: 15000 });
  await byDisp.scrollIntoViewIfNeeded().catch(() => {});
  await byDisp.click({ force: true });
  await repo.waitForMaskToDisappear().catch(() => {});
}

/**
 * Locate and select a record by unique Disp.Id (e.g. PKG-10131).
 * Tries Search Name/Title, Id with full then numeric id; falls back to scrolling the tree.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} dispId
 * @param {{ waitForEditor?: boolean }} [opts]
 */
async function selectNodeViaDispId(repo, dispId, opts = {}) {
  const id = String(dispId || '').trim();
  if (!id) throw new Error('selectNodeViaDispId requires a Disp.Id');
  const numeric = id.includes('-') ? id.split('-').pop() : id;
  const queries = [...new Set([id, numeric].filter(Boolean))];

  let searched = false;
  for (const q of queries) {
    try {
      await repo._runTreeSearch(q, { requireHit: true });
      searched = true;
      break;
    } catch {
      // try next query shape
    }
  }

  if (!searched) {
    // Scroll virtualized tree until [Disp.Id] caption is in DOM.
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const found = await repo.page
      .locator('.x-tree-view .x-grid-cell-inner, span.x-tree-node-text')
      .filter({ hasText: new RegExp(`\\[${escaped}\\]`) })
      .count()
      .catch(() => 0);
    if (!found && typeof repo.scrollTreeUntilCaption === 'function') {
      // scrollTreeUntilCaption expects bare name; poll scroll for Disp.Id text.
      const tree = new (require('../../pages/repository-explorer/TreeNavigator').TreeNavigator)(
        repo.page,
      );
      await tree.scrollToTop().catch(() => {});
      const scroller = tree.treeScroller;
      const deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        const hit = await repo.page
          .locator('.x-tree-view .x-grid-cell-inner')
          .filter({ hasText: new RegExp(`\\[${escaped}\\]`) })
          .filter({ visible: true })
          .first()
          .isVisible()
          .catch(() => false);
        if (hit) break;
        await scroller
          .evaluate((el) => {
            el.scrollTop = Math.min(el.scrollTop + 280, el.scrollHeight);
          })
          .catch(() => {});
      }
    }
  }

  await clickTreeNodeByDispId(repo, id);
  if (opts.waitForEditor !== false) {
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
  }
}

module.exports = {
  DISP_ID_LABEL,
  QUERY_MODE_CACHED,
  QUERY_MODE_ON_DEMAND,
  parseDispIdFromCaption,
  openExplorerPreferences,
  setShowDispId,
  setQueryMode,
  ensureDispIdEnabled,
  assertDispIdVisibleOnTree,
  assertDispIdHiddenOnTree,
  readNodeDispId,
  selectNodeViaDispId,
  readTreeCaptionForNode,
  treeSearchFinds,
  clickTreeNodeByDispId,
};
