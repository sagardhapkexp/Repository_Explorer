/**
 * Ensure Repository Explorer is ready from an already-authenticated page.
 * Login belongs only in auth.setup.js (saved storageState).
 *
 * Sysadmin often lands on Administration first. If the RE tree is not
 * visible, this helper hash-navigates or uses the side panel to open RE.
 * Last-opened packages are not waited on — the project node is selected
 * so Detail Editor / Package Properties do not block ready.
 *
 * ChangeId : 2026-12-11-10-15-00
 * Changed Dt : 11-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Ready when the explorer tree is visible, not after a package loads
 *  - Select the project node instead of waiting on restored package Detail Editor
 *  - After auth, go directly to #ReposExplorer (skip Home/sidebar when possible)
 *  - Harden open from storageState blank page: wait shell, detect login, open RE without only fa-database
 * Reviewer : SagarD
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
const { settleBusy } = require('../../shared/helpers/extChrome');
const { RepositoryExpPage } = require('../../pages/repository-explorer/RepositoryExpPage');

/**
 * @param {import('@playwright/test').Page} page
 */
async function isLoginFormVisible(page) {
  return page
    .locator(
      'input[name*="user" i], input[id*="user" i], input[type="password"]',
    )
    .filter({ visible: true })
    .first()
    .isVisible()
    .catch(() => false);
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function isExplorerOpen(page, repo) {
  const tree = page.locator('.x-tree-view').first();
  return (
    (await tree.isVisible().catch(() => false)) ||
    (await repo.actionToolbar.isVisible().catch(() => false)) ||
    (await repo.recordActionToolbar.isVisible().catch(() => false))
  );
}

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

  if (!env.baseUrl) {
    throw new Error('BASE_URL missing — set it in .env');
  }

  const reUrl = `${env.baseUrl}#ReposExplorer`;

  // From about:blank (storageState session): land on app then RE hash.
  if (page.url() === 'about:blank' || page.url() === '') {
    await page.goto(env.baseUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await settleBusy(page, 10000).catch(() => {});
  }

  if (!/#ReposExplorer/i.test(page.url())) {
    await page.goto(reUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  }

  const initializing = page
    .getByText(/Initializing application/i)
    .filter({ visible: true })
    .first();
  if (await initializing.isVisible().catch(() => false)) {
    await initializing.waitFor({ state: 'hidden', timeout: 120000 });
  }

  await dismissScriptErrorIfPresent(page);
  await settleBusy(page, 10000).catch(() => {});

  if (await isLoginFormVisible(page)) {
    throw new Error(
      'Repository Explorer session expired or not authenticated ' +
        `(login form visible at ${page.url()}). Re-run auth setup / check .env credentials.`,
    );
  }

  const projectSelect = new ProjectSelectPage(page);
  if (await projectSelect.isOpen()) {
    await projectSelect.selectProject(projectName);
  }

  // Wait for any TopTeam shell chrome (rail or header), not only RE tree.
  await page
    .locator(
      '.x-treelist-item-tool, .tsHeader7, .x-tree-view, .tsIntroActionsToolbar',
    )
    .first()
    .waitFor({ state: 'visible', timeout: 30000 })
    .catch(() => {});

  const repo = new RepositoryExpPage(page);
  await repo.dismissIntroTourIfPresent();

  const tree = page.locator('.x-tree-view').first();
  let ready = await isExplorerOpen(page, repo);

  if (!ready) {
    await page.goto(reUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await settleBusy(page, 10000).catch(() => {});
    await repo.dismissIntroTourIfPresent();
    if (await projectSelect.isOpen()) {
      await projectSelect.selectProject(projectName);
    }
    ready = await isExplorerOpen(page, repo);
  }

  if (!ready) {
    // Prefer visible "Repository Explorer" label (works even if icon class differs).
    const reLabel = page
      .locator('.x-treelist-item-text, a, span, div')
      .filter({ hasText: /^Repository Explorer$/i })
      .filter({ visible: true })
      .first();
    if (await reLabel.isVisible().catch(() => false)) {
      await reLabel.click({ force: true });
      await settleBusy(page, 10000).catch(() => {});
      await repo.dismissIntroTourIfPresent();
      ready = await isExplorerOpen(page, repo);
    }
  }

  if (!ready) {
    const sidePanel = new SidePanelPage(page);
    const railTool = sidePanel.repositoryTool
      .or(page.locator('.x-treelist-item-tool.fa-database'))
      .or(page.locator('.x-treelist-item-tool[data-qtip*="Repository" i]'))
      .or(page.locator('.x-treelist-item-tool').nth(1));

    if (await railTool.first().isVisible().catch(() => false)) {
      await sidePanel.navigateToRepositoryExplorer().catch(async () => {
        await railTool.first().click({ force: true });
        const label = page
          .getByText(/Repository Explorer/i)
          .filter({ visible: true })
          .first();
        if (await label.isVisible().catch(() => false)) {
          await label.click({ force: true });
        }
      });
      await settleBusy(page, 10000).catch(() => {});
      await repo.dismissIntroTourIfPresent();
      ready = await isExplorerOpen(page, repo);
    }
  }

  if (!ready) {
    throw new Error(
      `Repository Explorer did not open (url=${page.url()}). ` +
        'Tree/toolbar not visible after #ReposExplorer and side-rail attempts.',
    );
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
