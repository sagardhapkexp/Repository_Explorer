/**
 * Name-only User Story create under the currently selected parent.
 * Shared by indent fixture and e2e journey (not the full Detail Editor form).
 *
 * ChangeId : 2026-12-13-15-20-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Unified name-only User Story create for indent + e2e
 *  - Single Save click only; fail if Information says already exists (do not OK-dismiss)
 *  - Dismiss Detail Editor intro tour (first open for a new user)
 *  - Dismiss DE tour before New menu (overlay blocks toolbar New)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { settleBusy } = require('../../shared/helpers/extChrome');
const { failIfScriptErrorPresent } = require('../../shared');

/**
 * Create a User Story under the currently selected parent (name + Save only).
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} name
 */
async function createUserStoryByName(repo, name) {
  await repo.waitForMaskToDisappear().catch(() => {});
  await settleBusy(repo.page, 3000).catch(() => {});
  await repo.recordActionToolbar
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await repo.dismissIntroTourIfPresent();

  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await repo.dismissIntroTourIfPresent();
      await repo.selectRecordNewMenuOption('User Story');
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      await repo.dismissIntroTourIfPresent().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
      await settleBusy(repo.page, 2000).catch(() => {});
    }
  }
  if (lastErr) throw lastErr;

  await repo.waitForMaskToDisappear();
  // New user: Detail Editor intro tour on first open — same Skip as RE tour.
  await repo.dismissIntroTourIfPresent();
  const nameInput = repo.page
    .getByPlaceholder(/Enter a Name for the User Story/i)
    .filter({ visible: true })
    .first()
    .or(
      repo.page
        .getByRole('textbox', { name: /Name/i })
        .filter({ visible: true })
        .first(),
    );
  await nameInput.waitFor({ state: 'visible', timeout: 15000 });
  await repo.dismissIntroTourIfPresent();
  await nameInput.fill(name);
  const save = repo.page
    .locator('.x-btn[data-qtip*="Save"]')
    .filter({ visible: true })
    .first()
    .or(
      repo.page
        .getByRole('button', { name: 'Save', exact: true })
        .filter({ visible: true })
        .first(),
    );
  // One Save only — a second click can fire duplicate create → "already exists".
  await save.click({ force: true });
  await repo.waitForMaskToDisappear();
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Create User Story '${name}'`);
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.returnToRepositoryExplorer().catch(() => {});
}

module.exports = { createUserStoryByName };
