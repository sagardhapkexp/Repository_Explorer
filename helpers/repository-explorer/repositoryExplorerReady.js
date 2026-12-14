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
 *  - Wait for Initializing to appear then clear (race after storageState about:blank)
 *  - isExplorerOpen also accepts treegrid / Name-Title search (RE chrome variants)
 *  - Remove unused deprecated repositoryExplorerReady() login wrapper
 *  - On login form: loginAndSelectProject (e2e logout poisons storageState) then refresh AUTH_STATE
 *  - After RE open: hard-wait system header (.tsHeader7) — new-user land glitch if skipped
 *  - If header missing after tree/Switch Project: one reload settle then re-wait
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 */
const {
  SidePanelPage,
  ProjectSelectPage,
  Timeouts,
  env,
  dismissScriptErrorIfPresent,
  dismissIntroTourIfPresent,
  loginAndSelectProject,
} = require('../../shared');
const { settleBusy } = require('../../shared/helpers/extChrome');
const { RepositoryExpPage } = require('../../pages/repository-explorer/RepositoryExpPage');
const { AUTH_STATE_PATH } = require('./authState');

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
  const tree = page
    .locator('.x-tree-view, .tsIntroExplorerTree, [role="treegrid"]')
    .first();
  return (
    (await tree.isVisible().catch(() => false)) ||
    (await repo.actionToolbar.isVisible().catch(() => false)) ||
    (await repo.recordActionToolbar.isVisible().catch(() => false)) ||
    (await page
      .getByPlaceholder(/Search Name\/Title/i)
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false))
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

  const initializing = page.getByText(/Initializing application/i).first();
  // Race-safe: splash may appear after the first visibility check.
  await initializing.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  await initializing.waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});

  await dismissScriptErrorIfPresent(page);
  await settleBusy(page, 10000).catch(() => {});

  if (await isLoginFormVisible(page)) {
    // e2e logout invalidates cookies behind AUTH_STATE_PATH — re-auth like reSession.open.
    await loginAndSelectProject(page, {
      username: testData.sysadmin_username || env.username,
      password: testData.sysadmin_password || env.password,
      projectName,
      url: env.applicationUrl
        ? undefined
        : `${env.baseUrl}#ReposExplorer`,
    });
    await page.context().storageState({ path: AUTH_STATE_PATH }).catch(() => {});
    if (await isLoginFormVisible(page)) {
      throw new Error(
        'Repository Explorer session expired or not authenticated ' +
          `(login form still visible at ${page.url()} after loginAndSelectProject). ` +
          'Check TOPTEAM_USERNAME / TOPTEAM_PASSWORD in .env.',
      );
    }
  }

  const projectSelect = new ProjectSelectPage(page);
  if (await projectSelect.isOpen()) {
    await projectSelect.selectProject(projectName);
  }

  // Wait for any TopTeam shell chrome first (rail / tree may appear before header).
  await page
    .locator(
      '.x-treelist-item-tool, .tsHeader7, .x-tree-view, .tsIntroActionsToolbar',
    )
    .first()
    .waitFor({ state: 'visible', timeout: 30000 })
    .catch(() => {});

  const repo = new RepositoryExpPage(page);
  await dismissIntroTourIfPresent(page);

  const tree = page
    .locator('.x-tree-view, .tsIntroExplorerTree, [role="treegrid"]')
    .first();
  let ready = await isExplorerOpen(page, repo);

  if (!ready) {
    await page.goto(reUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await initializing
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    await initializing
      .waitFor({ state: 'hidden', timeout: 120000 })
      .catch(() => {});
    await settleBusy(page, 10000).catch(() => {});
    await dismissIntroTourIfPresent(page);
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
      await dismissIntroTourIfPresent(page);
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
      await dismissIntroTourIfPresent(page);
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

  // New-user first RE land: tree/Wiki can paint before the app system header.
  await dismissIntroTourIfPresent(page);
  await settleBusy(page, 15000).catch(() => {});

  const systemHeader = page
    .locator('.tsHeader7, #tsWtLblAppHdrProjectName')
    .filter({ visible: true })
    .first();
  const switchProjectLink = page
    .getByRole('link', { name: 'Switch Project', exact: true })
    .filter({ visible: true })
    .first();

  // Project chrome (Switch Project) may appear before .tsHeader7 class is ready.
  await switchProjectLink.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});

  let headerReady = await systemHeader.isVisible().catch(() => false);
  if (!headerReady) {
    // Full reload so TopTeam finishes painting the system header (new-user glitch).
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await initializing
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    await initializing
      .waitFor({ state: 'hidden', timeout: 120000 })
      .catch(() => {});
    await settleBusy(page, 20000).catch(() => {});
    await dismissIntroTourIfPresent(page);
    if (await projectSelect.isOpen()) {
      await projectSelect.selectProject(projectName);
    }
    await dismissIntroTourIfPresent(page);
    await switchProjectLink
      .waitFor({ state: 'visible', timeout: 60000 })
      .catch(() => {});
    headerReady = await systemHeader
      .waitFor({ state: 'visible', timeout: 60000 })
      .then(() => true)
      .catch(() => false);
  }

  if (!headerReady) {
    // Last resort: accept Switch Project + New toolbar as shell proof if class lags.
    const toolbarOk = await repo.actionToolbar
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false);
    const switchOk = await switchProjectLink.isVisible().catch(() => false);
    if (!(toolbarOk && switchOk)) {
      throw new Error(
        `Repository Explorer opened but system header did not finish loading ` +
          `(url=${page.url()}; .tsHeader7 missing after reload). ` +
          'Do not run create/Switch Project until the shell header is ready.',
      );
    }
  }

  const projectToolbarVisible = await repo.actionToolbar
    .isVisible()
    .catch(() => false);
  if (!projectToolbarVisible) {
    await repo.selectProjectNodeInTree(projectName);
  }

  await dismissIntroTourIfPresent(page);
  await repo.actionToolbar
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'visible', timeout: 30000 });
  await switchProjectLink.waitFor({ state: 'visible', timeout: 30000 });

  return repo;
}

module.exports = {
  ensureRepositoryExplorerReady,
};
