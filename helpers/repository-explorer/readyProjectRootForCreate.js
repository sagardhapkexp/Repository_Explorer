/**
 * Clear search and select project root so New uses .tsIntroActionsToolbar.
 *
 * ChangeId : 2026-12-13-15-10-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Shared ready helper — require project toolbar only (not any New)
 *  - Retry selectProjectNodeInTree after prefs/Disp.Id when child stays selected
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} projectName
 */
async function readyProjectRootForCreate(repo, projectName) {
  await repo._clearTreeSearchBox({ dismissInformation: true }).catch(() => {});
  await repo.closeOpenMenus().catch(() => {});
  await repo.page.keyboard.press('Escape').catch(() => {});
  await repo.page
    .locator('.x-tip')
    .evaluateAll((els) => {
      for (const el of els) el.style.display = 'none';
    })
    .catch(() => {});
  // Longer budget: prefs / Disp.Id / tips often leave a child selected.
  await repo.selectProjectNodeInTree(projectName, 25000);
  await expect
    .poll(
      async () => {
        if (
          await repo.actionToolbar
            .filter({ visible: true })
            .first()
            .isVisible()
            .catch(() => false)
        ) {
          return true;
        }
        await repo.selectProjectNodeInTree(projectName, 10000).catch(() => {});
        return repo.actionToolbar
          .filter({ visible: true })
          .first()
          .isVisible()
          .catch(() => false);
      },
      {
        timeout: 45000,
        message:
          `Project root "${projectName}" .tsIntroActionsToolbar not ready for create ` +
          `(do not treat record New as project ready)`,
      },
    )
    .toBe(true);
}

module.exports = { readyProjectRootForCreate };
