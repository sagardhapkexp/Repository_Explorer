/**
 * Ensure Repository Explorer is ready from an already-authenticated page.
 * Login belongs only in auth.setup.js (saved storageState).
 *
 * Sysadmin often lands on Administration first. If the RE tree is not
 * visible, this helper hash-navigates or uses the side panel to open RE.
 * Last-opened packages are not waited on — the project node is selected
 * so Detail Editor / Package Properties do not block ready.
 *
 * ChangeId : 2026-12-10-11-15-00
 * Changed Dt : 10-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Ready when the explorer tree is visible, not after a package loads
 *  - Select the project node instead of waiting on restored package Detail Editor
 *  - After auth, go directly to #ReposExplorer (skip Home/sidebar when possible)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Re-select project if dialog still open; wait for shell before rail lookup
 *  - Split ensureRepositoryExplorerReady (no login) from legacy login wrapper
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const {
  loginAndSelectProject,
  SidePanelPage,
  ProjectSelectPage,
  Timeouts,
  env,
  dismissScriptErrorIfPresent,
} = require('../../shared');
const { RepositoryExpPage } = require('../../pages/repository-explorer/RepositoryExpPage');

/**
 * Open/settle Repository Explorer assuming cookies/session are already valid.
 * Selects Kitchen-Sink (or testData project) only if the project dialog is open.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Record<string, string>} [testData]
 */
async function ensureRepositoryExplorerReady(page, testData = {}) {
  const projectName =
    testData.project_to_select || env.projectName || 'Kitchen-Sink';

  const reUrl = `${env.baseUrl}#ReposExplorer`;

  // Authenticated session: open Repository Explorer by URL (no Home → sidebar tour).
  if (page.url() === 'about:blank' || !/#ReposExplorer/i.test(page.url())) {
    await page.goto(reUrl);
  }

  await dismissScriptErrorIfPresent(page);

  const projectSelect = new ProjectSelectPage(page);
  if (await projectSelect.isOpen()) {
    await projectSelect.selectProject(projectName);
  }

  await page
    .locator('.x-treelist-item-tool.x-fa.fa-cog')
    .waitFor({ state: 'visible', timeout: 20000 })
    .catch(() => {});

  const repo = new RepositoryExpPage(page);
  await repo.dismissIntroTourIfPresent();

  const tree = page.locator('.x-tree-view').first();
  const explorerOpen = async () =>
    (await tree.isVisible().catch(() => false)) ||
    (await repo.actionToolbar.isVisible().catch(() => false)) ||
    (await repo.recordActionToolbar.isVisible().catch(() => false));

  let ready = await explorerOpen();

  if (!ready) {
    await page.goto(reUrl);
    await repo.dismissIntroTourIfPresent();
    ready = await explorerOpen();
  }

  if (!ready) {
    const sidePanel = new SidePanelPage(page);
    await sidePanel.repositoryTool.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    await sidePanel.navigateToRepositoryExplorer();
    await repo.dismissIntroTourIfPresent();
  }

  await tree.waitFor({
    state: 'visible',
    timeout: Timeouts.ELEMENT_VISIBLE * 6,
  });

  const projectToolbarVisible = await repo.actionToolbar
    .isVisible()
    .catch(() => false);
  if (!projectToolbarVisible) {
    await repo.selectProjectNodeInTree(projectName);
  }

  return repo;
}

/**
 * @deprecated Prefer auth.setup.js + ensureRepositoryExplorerReady with storageState.
 * Kept for one-off debug that must login without the setup project.
 */
async function repositoryExplorerReady(page, testData = {}) {
  const projectName =
    testData.project_to_select || env.projectName || 'Kitchen-Sink';
  const username = testData.sysadmin_username || env.username;
  const password = testData.sysadmin_password || env.password;

  await loginAndSelectProject(page, {
    username,
    password,
    projectName,
    url: env.applicationUrl
      ? undefined
      : `${env.baseUrl}#ReposExplorer`,
  });

  return ensureRepositoryExplorerReady(page, testData);
}

module.exports = {
  ensureRepositoryExplorerReady,
  repositoryExplorerReady,
};
