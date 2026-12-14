/**
 * Lock / Unlock via Info Screen More → Lock, then locked banner Unlock.
 *
 * ChangeId : 2026-12-13-11-46-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Simple reusable lockNode/unlockNode — select by Disp.Id or name
 *  - User flow: More → click Lock → wait confirm → Yes → assert banner (confirm required)
 *  - No Ext evaluate; click visible More menu item like a user
 *  - Pace steps: expect UI ready + 800ms settle (Ext menu needs a beat)
 *  - More via getTrigger(recordToolbar) + openMenu (same helper a11y uses; Lock test stays separate)
 *  - assertCannotCreateUnderLocked — New create attempt must not leave a child under locked parent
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

/** Brief pause between user steps so Ext can paint the next UI. */
const STEP_MS = 800;

async function settleStep(page) {
  await page.waitForTimeout(STEP_MS);
}

/**
 * Locked-record tip text (one match).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
function lockedRecordBanner(repo) {
  return repo.page
    .getByText(/This record is locked\.?\s*To edit you need to unlock it/i)
    .filter({ visible: true })
    .first();
}

/**
 * Unlock link on the locked tip.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
function unlockBannerLink(repo) {
  return repo.page
    .locator('a')
    .filter({ visible: true })
    .filter({ hasText: /^Unlock$/i })
    .first();
}

/**
 * Select by Disp.Id when provided, otherwise by package/record name.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function selectForLock(repo, nodeName, opts = {}) {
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
 * User flow: open record More (same getTrigger path a11y uses), click Lock.
 * Lock/Unlock stays its own test — does not run accessibility checks.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function clickMoreLock(repo) {
  const page = repo.page;
  await settleStep(page);

  const more = repo.getTrigger('recordToolbar', { text: 'More' });
  await expect(more, 'Expected record toolbar More button').toBeVisible({
    timeout: 15000,
  });
  await settleStep(page);
  await repo.openMenu(more);

  // More → Lock (package has Check In / Out; folder More may not — match Lock only).
  const lockItem = page
    .locator('.x-menu')
    .filter({ visible: true })
    .locator('.x-menu-item')
    .filter({
      has: page.locator('.x-menu-item-text').getByText('Lock', { exact: true }),
    })
    .first();
  await expect(
    lockItem,
    'Expected Lock on record More menu (user must click Lock to lock)',
  ).toBeVisible({ timeout: 15000 });
  await settleStep(page);
  await lockItem.click();
}

/**
 * After Lock is executed, confirmation always appears — click Yes (required).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function acceptLockConfirm(repo, nodeName) {
  const dialog = repo.page
    .locator('.x-message-box, .x-window')
    .filter({ visible: true })
    .filter({ hasText: /lock|Are you sure/i })
    .first();
  await expect(
    dialog,
    `Expected Lock confirmation after clicking Lock on "${nodeName}" — Lock option was not executed`,
  ).toBeVisible({ timeout: 15000 });

  const yes = dialog
    .getByRole('button', { name: /^(Yes|OK)$/i })
    .filter({ visible: true })
    .first();
  await expect(yes, 'Expected Yes/OK on Lock confirmation').toBeVisible({
    timeout: 5000,
  });
  await settleStep(repo.page);
  await yes.click();
  await repo.waitForMaskToDisappear().catch(() => {});
  await settleStep(repo.page);
}

/**
 * Lock: select → More → Lock → Yes (required) → locked banner.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function lockNode(repo, nodeName, opts = {}) {
  await selectForLock(repo, nodeName, opts);
  await clickMoreLock(repo);
  await acceptLockConfirm(repo, nodeName);
  await expect(
    lockedRecordBanner(repo),
    `Expected locked banner after Lock + Yes on "${nodeName}"`,
  ).toBeVisible({ timeout: 20000 });
  await expect(
    unlockBannerLink(repo),
    `Expected Unlock link on locked banner for "${nodeName}"`,
  ).toBeVisible({ timeout: 10000 });
}

/**
 * While parent shows locked banner, attempt record New → option; prove childName is not created.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {{ parentName: string, childName: string, newOption?: string }} opts
 */
async function assertCannotCreateUnderLocked(repo, opts) {
  const parentName = opts.parentName;
  const childName = opts.childName;
  const newOption = opts.newOption || 'Mind Map';

  await expect(
    lockedRecordBanner(repo),
    `Expected locked banner before create attempt under "${parentName}"`,
  ).toBeVisible({ timeout: 10000 });
  await settleStep(repo.page);

  try {
    await repo.selectRecordNewMenuOption(newOption);
  } catch (e) {
    await repo.closeOpenMenus().catch(() => {});
    // New / option unavailable while locked is valid blocked proof.
    await expect(
      lockedRecordBanner(repo),
      `Locked banner must remain when New/"${newOption}" unavailable under "${parentName}": ${e.message || e}`,
    ).toBeVisible({ timeout: 5000 });
    return;
  }

  await settleStep(repo.page);

  const blockDialog = repo.page
    .locator('.x-message-box, .x-window')
    .filter({ visible: true })
    .filter({ hasText: /locked|cannot create|not allowed|permission|denied/i })
    .first();
  if (await blockDialog.isVisible().catch(() => false)) {
    await blockDialog
      .getByRole('button', { name: /^(OK|Close|No|Cancel)$/i })
      .filter({ visible: true })
      .first()
      .click()
      .catch(() => {});
    await repo.forceCloseAllWindows().catch(() => {});
    expect(
      await repo.isTreeNodeVisible(childName).catch(() => false),
      `Child "${childName}" must not exist after lock block dialog under "${parentName}"`,
    ).toBe(false);
    return;
  }

  const nameInput = repo.page
    .getByPlaceholder(/Enter Name/i)
    .filter({ visible: true })
    .first();
  if (await nameInput.isVisible().catch(() => false)) {
    await nameInput.fill(childName);
    await settleStep(repo.page);
    await repo.page
      .getByRole('button', { name: 'OK', exact: true })
      .filter({ visible: true })
      .first()
      .click()
      .catch(() => {});
    await settleStep(repo.page);
    await repo.waitForMaskToDisappear().catch(() => {});

    const afterSave = repo.page
      .locator('.x-message-box, .x-window')
      .filter({ visible: true })
      .filter({ hasText: /locked|cannot|not allowed|denied|error/i })
      .first();
    if (await afterSave.isVisible().catch(() => false)) {
      await afterSave
        .getByRole('button', { name: /^(OK|Close|Yes|No|Cancel)$/i })
        .filter({ visible: true })
        .first()
        .click()
        .catch(() => {});
    }
    await repo.forceCloseAllWindows().catch(() => {});
  }

  await repo.closeOpenMenus().catch(() => {});
  await repo.page.keyboard.press('Escape').catch(() => {});
  expect(
    await repo.isTreeNodeVisible(childName).catch(() => false),
    `Expected no child "${childName}" under locked "${parentName}" after create attempt`,
  ).toBe(false);
  await expect(
    lockedRecordBanner(repo),
    `Locked banner must remain after blocked create under "${parentName}"`,
  ).toBeVisible({ timeout: 10000 });
}

/**
 * Unlock: select → banner Unlock → Yes → banner gone.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ dispId?: string }} [opts]
 */
async function unlockNode(repo, nodeName, opts = {}) {
  await selectForLock(repo, nodeName, opts);
  const link = unlockBannerLink(repo);
  await expect(
    link,
    `Expected Unlock banner link before unlock on "${nodeName}"`,
  ).toBeVisible({ timeout: 15000 });
  await link.click();

  const dialog = repo.page
    .locator('.x-message-box, .x-window')
    .filter({ visible: true })
    .filter({ hasText: /Are you sure you want to/i })
    .first();
  await expect(
    dialog,
    `Expected Unlock confirmation after clicking Unlock on "${nodeName}"`,
  ).toBeVisible({ timeout: 20000 });
  await dialog
    .getByRole('button', { name: /^(Yes|OK)$/i })
    .filter({ visible: true })
    .first()
    .click();
  await repo.waitForMaskToDisappear().catch(() => {});

  await expect(
    lockedRecordBanner(repo),
    `Expected locked banner gone after Unlock on "${nodeName}"`,
  ).toBeHidden({ timeout: 20000 });
}

module.exports = {
  lockedRecordBanner,
  unlockBannerLink,
  lockNode,
  unlockNode,
  assertCannotCreateUnderLocked,
};
