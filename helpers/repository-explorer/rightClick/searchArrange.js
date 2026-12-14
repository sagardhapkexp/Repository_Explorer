/**
 * Right-click horizontal tools: Search within hierarchy + Arrange Alphabetically.
 *
 * ChangeId : 2026-12-13-14-35-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split from configure.js grab-bag — search/arrange only
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { selectNode } = require('../selectNode');

/**
 * Open Search within hierarchy (package-scoped) and pick a hit from RE picker.
 * Uses placeholder Search Name/Title, Id. Fill + boundlist only (no Enter).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName package to search within
 * @param {string} [query]
 * @returns {Promise<{ search: import('@playwright/test').Locator, query?: string, hit: boolean }>}
 */
async function searchWithinHierarchy(repo, nodeName, query) {
  await selectNode(repo, nodeName, { allowSearch: false });
  await repo.runRightClickHorizontalTool(
    nodeName,
    'Search within this hierarchy',
  );
  // Scope tip appears when Search within is enabled — Close it before typing.
  await repo.dismissSearchWithinScopeInfo();
  const search = repo.explorerTreeSearchBox();
  if (!(await search.isVisible().catch(() => false))) {
    throw new Error(
      'Expected Search Name/Title, Id after Search within hierarchy',
    );
  }
  let hit = false;
  if (query) {
    hit = await repo._runTreeSearch(query, {
      waitForEditor: false,
      requireHit: false,
    });
  }
  return { search, query, hit };
}

/**
 * Raw horizontal-tool tip text (keeps shortcut after &lt;br&gt;).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @returns {Promise<{ tip: string, plain: string }[]>}
 */
async function listContextMenuHorizontalToolTips(repo) {
  const menu = repo.page.locator('.x-menu').filter({ visible: true }).last();
  await expect(menu, 'Expected open context menu').toBeVisible({
    timeout: 10000,
  });
  const buttons = menu.locator('.x-toolbar .x-btn').filter({ visible: true });
  return buttons.evaluateAll((els) =>
    els
      .filter(
        (el) =>
          !el.classList.contains('x-item-disabled') &&
          !el.classList.contains('x-btn-disabled') &&
          el.getAttribute('aria-disabled') !== 'true',
      )
      .map((el) => {
        const tip = String(
          el.getAttribute('data-qtip') ||
            el.getAttribute('title') ||
            el.innerText ||
            '',
        );
        const plain = tip
          .replace(/<br\s*\/?>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return { tip, plain };
      })
      .filter((t) => t.plain),
  );
}

/**
 * TC-281872: right-click magnifier hint includes Search within + Ctrl+Shift+F.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function assertSearchWithinHierarchyHint(repo, nodeName) {
  await selectNode(repo, nodeName, { allowSearch: true });
  await repo.openContextMenuOnNode(nodeName);
  const tips = await listContextMenuHorizontalToolTips(repo);
  const match = tips.find((t) =>
    /Search\s+within\s+this\s+hierarchy/i.test(t.plain),
  );
  expect(
    match,
    `Expected magnifier / Search within this hierarchy tool on "${nodeName}" (tips: ${tips
      .map((t) => t.plain)
      .join(' | ')})`,
  ).toBeTruthy();
  expect(
    match.plain,
    `Expected hint on "${nodeName}" to include Ctrl+Shift+F (got: ${match.plain})`,
  ).toMatch(/Ctrl\s*\+\s*Shift\s*\+\s*F/i);
  await repo.closeOpenMenus().catch(() => {});
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ arrangeChildPackages?: boolean }} [opts]
 */
async function arrangeAlphabetically(repo, nodeName, opts = {}) {
  // Renamed packages may be off-buffer — scroll/RE picker (no Advanced Enter).
  await repo.ensureCreatedNodeVisible(nodeName).catch(() => {});
  await selectNode(repo, nodeName, { allowSearch: false });
  await repo.runRightClickHorizontalTool(
    nodeName,
    'Arrange Records Alphabetically',
  );
  await repo.waitForMaskToDisappear();

  // Legacy wizard: type Yes + OK.
  const dialog = repo.visibleDialog(/Arrange/i);
  if (await dialog.isVisible().catch(() => false)) {
    const yesBox = dialog
      .getByRole('textbox')
      .filter({ visible: true })
      .first()
      .or(
        dialog.locator('input[type="text"]').filter({ visible: true }).first(),
      );
    if (await yesBox.isVisible().catch(() => false)) {
      await yesBox.fill('Yes');
      await dialog
        .getByRole('button', { name: 'OK', exact: true })
        .filter({ visible: true })
        .first()
        .click({ force: true });
      await repo.waitForMaskToDisappear();
    }
  }

  // Current UI: Confirm — Yes/No for arranging child packages alphabetically.
  const confirm = repo.page
    .getByRole('dialog')
    .filter({ visible: true })
    .filter({ hasText: /child packages|alphabetically/i })
    .first()
    .or(
      repo.page
        .locator('.x-message-box, .x-window')
        .filter({ visible: true })
        .filter({ hasText: /child packages|alphabetically/i })
        .first(),
    );
  const confirmVisible = await confirm
    .waitFor({ state: 'visible', timeout: 8000 })
    .then(() => true)
    .catch(() => false);
  if (confirmVisible) {
    const answer = opts.arrangeChildPackages === false ? 'No' : 'Yes';
    await confirm
      .getByRole('button', { name: answer, exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(
      confirm,
      'Arrange Confirm dialog should close after Yes/No',
    ).toBeHidden({ timeout: 20000 });
    await repo.waitForMaskToDisappear();
  }
}

module.exports = {
  searchWithinHierarchy,
  listContextMenuHorizontalToolTips,
  assertSearchWithinHierarchyHint,
  arrangeAlphabetically,
};
