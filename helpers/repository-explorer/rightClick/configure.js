/**
 * Configure Package — open / dismiss / save helpers (asserts in test).
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Thin configure helpers for 3-layer rewrite
 *  - findPackageNameField; searchWithinHierarchy returns query for hit assert
 *  - Search within uses placeholder Search Name/Title, Id + boundlist (no Enter)
 *  - Removed Advanced Search open asserts (Enter never pressed)
 *  - Dismiss Search-within scope Information tip before typing in picker
 *  - Arrange Alphabetically: Confirm Yes/No for child packages (not only textbox Yes)
 *  - finishConfigureWizard: wait for wizard hidden after Save; Exit if stuck (no force-close)
 *  - assertSearchWithinHierarchyHint — magnifier data-qtip includes Ctrl+Shift+F (TC-281872)
 *  - Remove unused findPackageCodeField export
 *  - Search/Arrange call page horizontal tools directly (no catalog)
 *  - Search/Arrange moved to searchArrange.js — this file is Configure Package only
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { selectNode } = require('../selectNode');

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 */
async function openConfigurePackage(repo, packageName) {
  await selectNode(repo, packageName, { allowSearch: false });
  await repo.runRightClickAction(packageName, 'Configure Package');
  await repo.dismissInfoDialogIfPresent().catch(() => {});
  const dialog = repo.visibleDialog(
    /Configure|Package|Action Summary|Single Record/i,
  );
  await dialog.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  return dialog;
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {import('@playwright/test').Locator} dialog
 */
async function dismissConfigureDialog(repo, dialog) {
  const exit = dialog
    .getByRole('button', { name: /^(Exit|Cancel|Close)$/i })
    .filter({ visible: true })
    .first();
  if (await exit.isVisible().catch(() => false)) {
    await exit.click({ force: true });
  } else {
    await repo.closeDialog('Exit').catch(() => {});
    await repo.forceCloseAllWindows().catch(() => {});
  }
  await repo.waitForMaskToDisappear().catch(() => {});
}

/**
 * Walk Configure wizard with Next/Back until `matchField` is visible.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {() => import('@playwright/test').Locator} matchField
 * @param {string} fieldLabel
 */
async function findConfigureWizardField(repo, matchField, fieldLabel) {
  for (let i = 0; i < 14; i++) {
    if (await matchField().isVisible().catch(() => false)) return matchField();

    const dialog = repo.visibleDialog(/Configure|Package|Action Summary/i);
    const save = dialog
      .getByRole('button', { name: /^Save$/i })
      .filter({ visible: true })
      .first();
    const back = dialog
      .getByRole('button', { name: /^Back/i })
      .or(dialog.locator('a.x-btn').filter({ hasText: /Back/i }))
      .filter({ visible: true })
      .first();
    const next = dialog
      .getByRole('button', { name: /^Next/i })
      .or(dialog.locator('a.x-btn').filter({ hasText: /^Next/i }))
      .filter({ visible: true })
      .first();

    if (
      (await save.isVisible().catch(() => false)) &&
      (await back.isVisible().catch(() => false))
    ) {
      await back.click({ force: true });
      await repo.waitForMaskToDisappear().catch(() => {});
      continue;
    }
    if (await next.isVisible().catch(() => false)) {
      await next.click({ force: true });
      await repo.waitForMaskToDisappear().catch(() => {});
      continue;
    }
    break;
  }
  if (await matchField().isVisible().catch(() => false)) return matchField();
  throw new Error(
    `Configure Package wizard: ${fieldLabel} field not found via Next/Back`,
  );
}

/**
 * Package Name (or Name) on the Configure Package wizard.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function findPackageNameField(repo) {
  const nameField = () =>
    repo.page
      .locator('.x-window')
      .filter({ visible: true })
      .getByRole('textbox', { name: /Package Name|^Name:?$/i })
      .filter({ visible: true })
      .first()
      .or(
        repo.page
          .locator('.x-window')
          .filter({ visible: true })
          .locator('.x-form-item, .x-field')
          .filter({ hasText: /Package Name|^Name/i })
          .locator('input[type="text"]')
          .filter({ visible: true })
          .first(),
      );
  return findConfigureWizardField(repo, nameField, 'Package Name');
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function finishConfigureWizard(repo) {
  for (let i = 0; i < 10; i++) {
    const dialog = repo.visibleDialog(/Configure|Package|Action Summary/i);
    const save = dialog
      .getByRole('button', { name: /^(Save|Finish|Create)$/i })
      .filter({ visible: true })
      .first();
    if (await save.isVisible().catch(() => false)) {
      await save.click({ force: true });
      await repo.waitForMaskToDisappear();
      // Wait for Ext to close; Exit only if still open — never forceCloseAllWindows.
      const closed = await dialog
        .waitFor({ state: 'hidden', timeout: 45000 })
        .then(() => true)
        .catch(() => false);
      if (!closed) {
        const exit = dialog
          .getByRole('button', { name: /^(Exit|Cancel|Close)$/i })
          .filter({ visible: true })
          .first();
        if (!(await exit.isVisible().catch(() => false))) {
          throw new Error(
            'Configure Package wizard still open after Save — not force-closing',
          );
        }
        await exit.click({ force: true });
        await repo.waitForMaskToDisappear().catch(() => {});
        await expect(dialog).toBeHidden({ timeout: 20000 });
      }
      return;
    }
    const next = dialog
      .getByRole('button', { name: /^Next/i })
      .or(dialog.locator('a.x-btn').filter({ hasText: /^Next/i }))
      .filter({ visible: true })
      .first();
    if (await next.isVisible().catch(() => false)) {
      await next.click({ force: true });
      await repo.waitForMaskToDisappear().catch(() => {});
      continue;
    }
    break;
  }
  throw new Error('Configure Package wizard: Save/Finish never appeared');
}

module.exports = {
  openConfigurePackage,
  dismissConfigureDialog,
  findPackageNameField,
  finishConfigureWizard,
};
