/**
 * Check Out / Check In / Cancel Checkout via Info Screen More → Check In / Out.
 *
 * ChangeId : 2026-12-13-12-27-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : checkOutNode / checkInNode / cancelCheckOutNode — same-user package CIO
 *  - More via getTrigger + openMenu; submenu Check In / Out; 800ms pacing; confirm Yes
 *  - checkOutPackage / checkInPackage / cancelCheckOutPackage — package-name wrappers
 *  - Moved out of rightClick/ — Info Panel More (recordMore), not tree context menu
 *  - Import Disp.Id helpers from ../dispIdPrefs (moved out of rightClick/)
 *  - Name selection uses shared selectNode (one policy with right-click / Info Screen)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const {
  selectNodeViaDispId,
  clickTreeNodeByDispId,
} = require('./dispIdPrefs');
const { selectNode } = require('./selectNode');

const STEP_MS = 800;

async function settleStep(page) {
  await page.waitForTimeout(STEP_MS);
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function selectForCio(repo, nodeName, opts = {}) {
  if (opts.dispId) {
    await selectNodeViaDispId(repo, opts.dispId, { waitForEditor: false });
    await repo._clearTreeSearchBox({ dismissInformation: true }).catch(() => {});
    await clickTreeNodeByDispId(repo, opts.dispId);
  } else {
    await selectNode(repo, nodeName, { allowSearch: true });
    await repo._clearTreeSearchBox({ dismissInformation: true }).catch(() => {});
    await selectNode(repo, nodeName, { allowSearch: false });
  }
  await settleStep(repo.page);
}

/**
 * Open More → Check In / Out flyout (user path).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function openCheckInOutSubmenu(repo) {
  const page = repo.page;
  await repo.closeOpenMenus().catch(() => {});
  await settleStep(page);

  const more = repo.getTrigger('recordToolbar', { text: 'More' });
  await expect(more, 'Expected record toolbar More').toBeVisible({
    timeout: 15000,
  });
  await settleStep(page);
  await repo.openMenu(more);
  await settleStep(page);

  await repo.hoverMenuItem('Check In / Out');
  await settleStep(page);

  const flyout = page.locator('.x-menu').filter({ visible: true }).last();
  await expect(
    flyout,
    'Expected Check In / Out submenu flyout',
  ).toBeVisible({ timeout: 10000 });
  return flyout;
}

/**
 * Click a label in the Check In / Out flyout.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string|RegExp} label
 */
async function clickCioSubmenuItem(repo, label) {
  const flyout = await openCheckInOutSubmenu(repo);
  const item =
    typeof label === 'string'
      ? flyout
          .locator('.x-menu-item-text')
          .getByText(label, { exact: true })
          .first()
      : flyout.locator('.x-menu-item-text').filter({ hasText: label }).first();
  await expect(
    item,
    `Expected Check In / Out submenu item ${label}`,
  ).toBeVisible({ timeout: 10000 });
  await settleStep(repo.page);
  await item.click();
}

/**
 * Confirm Yes/OK when a dialog appears after CIO action (required when present).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} actionLabel
 */
async function acceptCioConfirmIfPresent(repo, actionLabel) {
  const dialog = repo.page
    .locator('.x-message-box, .x-window')
    .filter({ visible: true })
    .filter({ hasText: /check\s*in|check\s*out|Are you sure|cancel/i })
    .first();
  const seen = await dialog
    .waitFor({ state: 'visible', timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  if (!seen) return false;
  const yes = dialog
    .getByRole('button', { name: /^(Yes|OK)$/i })
    .filter({ visible: true })
    .first();
  await expect(
    yes,
    `Expected Yes/OK on ${actionLabel} confirmation`,
  ).toBeVisible({ timeout: 5000 });
  await settleStep(repo.page);
  await yes.click();
  await repo.waitForMaskToDisappear().catch(() => {});
  await settleStep(repo.page);
  return true;
}

/**
 * Prove package is checked out: flyout shows Check In (not only Check Out).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function assertCheckedOut(repo) {
  const flyout = await openCheckInOutSubmenu(repo);
  await expect(
    flyout.locator('.x-menu-item-text').getByText('Check In', { exact: true }),
    'Expected Check In when package is checked out',
  ).toBeVisible({ timeout: 10000 });
  await repo.closeOpenMenus().catch(() => {});
  await settleStep(repo.page);
}

/**
 * Prove package is not checked out: flyout shows Check Out.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function assertNotCheckedOut(repo) {
  const flyout = await openCheckInOutSubmenu(repo);
  await expect(
    flyout.locator('.x-menu-item-text').getByText('Check Out', { exact: true }),
    'Expected Check Out when package is not checked out',
  ).toBeVisible({ timeout: 10000 });
  await repo.closeOpenMenus().catch(() => {});
  await settleStep(repo.page);
}

/**
 * Check Out package/record.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function checkOutNode(repo, nodeName, opts = {}) {
  await selectForCio(repo, nodeName, opts);
  await clickCioSubmenuItem(repo, 'Check Out');
  await acceptCioConfirmIfPresent(repo, 'Check Out');
  await assertCheckedOut(repo);
}

/**
 * Check In package/record (saves pending changes).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function checkInNode(repo, nodeName, opts = {}) {
  await selectForCio(repo, nodeName, opts);
  await clickCioSubmenuItem(repo, 'Check In');
  await acceptCioConfirmIfPresent(repo, 'Check In');
  await assertNotCheckedOut(repo);
}

/**
 * Cancel Check Out (discards pending changes). Label may vary slightly.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function cancelCheckOutNode(repo, nodeName, opts = {}) {
  await selectForCio(repo, nodeName, opts);
  const flyout = await openCheckInOutSubmenu(repo);
  const cancel = flyout
    .locator('.x-menu-item-text')
    .filter({
      hasText: /Cancel\s*Check\s*Out|Undo\s*Check\s*Out|Cancel\s*Checkout/i,
    })
    .first();
  await expect(
    cancel,
    'Expected Cancel Check Out (or equivalent) on Check In / Out submenu',
  ).toBeVisible({ timeout: 10000 });
  await settleStep(repo.page);
  await cancel.click();
  await acceptCioConfirmIfPresent(repo, 'Cancel Check Out');
  await assertNotCheckedOut(repo);
}

/**
 * Check Out a package by name (optional Disp.Id for select).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 * @param {{ dispId?: string }} [opts]
 */
async function checkOutPackage(repo, packageName, opts = {}) {
  await checkOutNode(repo, packageName, opts);
}

/**
 * Check In a package by name (saves pending changes).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 * @param {{ dispId?: string }} [opts]
 */
async function checkInPackage(repo, packageName, opts = {}) {
  await checkInNode(repo, packageName, opts);
}

/**
 * Cancel Check Out on a package by name (discards pending changes).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 * @param {{ dispId?: string }} [opts]
 */
async function cancelCheckOutPackage(repo, packageName, opts = {}) {
  await cancelCheckOutNode(repo, packageName, opts);
}

module.exports = {
  checkOutNode,
  checkInNode,
  cancelCheckOutNode,
  checkOutPackage,
  checkInPackage,
  cancelCheckOutPackage,
  assertCheckedOut,
  assertNotCheckedOut,
};
