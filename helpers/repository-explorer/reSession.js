/**
 * Explicit Repository Explorer browser session for serial helper suites.
 * Owns page/context, RepositoryExpPage, unique-data file, recover, and script-error fail.
 *
 * ChangeId : 2026-12-11-10-55-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Created reSession factory — open/close/recover/uniqueData; no module-global page
 *  - open() uses storageState + ensureRepositoryExplorerReady only (no loginAndSelectProject)
 *  - close() ignores trace/artifact ENOENT on context.close
 *  - Null page/repo before context.close to avoid afterAll ENOENT failing the suite
 *  - If storageState still shows login, fall back to loginAndSelectProject
 *  - recoverUi fills Relogin dialog when session timed out mid-suite
 *  - persistUniqueData strips product constants (e.g. expected_title)
 *  - open(): headless uses 1920x1080 viewport (maximize unreliable; Ext wizard footers clip)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const fs = require('fs');
const {
  env,
  failIfScriptErrorPresent,
  dismissScriptErrorIfPresent,
  loginAndSelectProject,
} = require('../../shared');
const { AUTH_STATE_PATH } = require('./authState');
const {
  ensureRepositoryExplorerReady,
} = require('./repositoryExplorerReady');

/**
 * @param {{ uniqueDataPath: string, sessionLabel?: string }} opts
 */
function createReSession(opts) {
  const uniqueDataPath = opts.uniqueDataPath;
  const sessionLabel = opts.sessionLabel || 'reSession';

  /** @type {import('@playwright/test').Page|null} */
  let page = null;
  /** @type {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage|null} */
  let repo = null;
  /** @type {Record<string, string>} */
  let uniqueData = {};

  function requirePage() {
    if (!page) {
      throw new Error(
        `${sessionLabel} page not open — call open({ browser, baseData }) first`,
      );
    }
    return page;
  }

  function requireRepo() {
    if (!repo) {
      throw new Error(
        `${sessionLabel} repo not open — call open({ browser, baseData }) first`,
      );
    }
    return repo;
  }

  function persistUniqueData() {
    if (!uniqueDataPath || !uniqueData) return;
    // Product constants belong in testData seed — not unique-data files.
    const {
      expected_title: _expectedTitle,
      new_menu_options: _newMenuOptions,
      ...rest
    } = uniqueData;
    fs.writeFileSync(uniqueDataPath, JSON.stringify(rest, null, 2));
  }

  /**
   * Mid-suite / storageState timeout shows Relogin (password + Relogin).
   * Username is often read-only; only fill when editable.
   * @param {import('@playwright/test').Page} p
   */
  async function handleReloginIfPresent(p) {
    const reloginBtn = p
      .getByRole('button', { name: /^Relogin$/i })
      .filter({ visible: true })
      .first();
    if (!(await reloginBtn.isVisible().catch(() => false))) return false;

    const user = env.username;
    const pass = env.password;
    if (!pass) {
      throw new Error(
        'Relogin dialog visible but TOPTEAM_PASSWORD missing in .env',
      );
    }

    const win = p
      .locator('.x-window')
      .filter({ visible: true })
      .filter({ hasText: /Relogin|session has been closed/i })
      .last();
    const userBox = win
      .locator('#idReloginUserName-inputEl, input[name*="ReloginUser" i]')
      .filter({ visible: true })
      .first()
      .or(
        win
          .getByRole('textbox', { name: /Username/i })
          .filter({ visible: true })
          .first(),
      );
    const passBox = win
      .locator('input[type="password"]')
      .filter({ visible: true })
      .first();
    if (await userBox.isEditable().catch(() => false)) {
      await userBox.fill(user || '');
    }
    await passBox.fill(pass);
    await reloginBtn.click({ force: true });
    await reloginBtn.waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    return true;
  }

  /**
   * @param {{ browser: import('@playwright/test').Browser, baseData: Record<string, any> }} args
   */
  async function open({ browser, baseData }) {
    const projectName =
      baseData.project_to_select || env.projectName || 'Kitchen-Sink';

    if (!env.baseUrl && !env.applicationUrl) {
      throw new Error(
        'BASE_URL or APPLICATION_URL missing - set them in .env before opening RE session',
      );
    }

    // Match playwright.config: headless needs a fixed size; headed fills the OS window.
    const contextOpts =
      process.env.PW_HEADLESS === '1'
        ? { viewport: { width: 1920, height: 1080 } }
        : { viewport: null };
    if (fs.existsSync(AUTH_STATE_PATH)) {
      contextOpts.storageState = AUTH_STATE_PATH;
    }
    const context = await browser.newContext(contextOpts);
    page = await context.newPage();

    // Prefer storageState; Relogin or full login if session expired.
    try {
      await handleReloginIfPresent(page).catch(() => {});
      repo = await ensureRepositoryExplorerReady(page, baseData);
    } catch (err) {
      const msg = String((err && err.message) || err);
      if (!/login form visible|not authenticated|session expired/i.test(msg)) {
        throw err;
      }
      const didRelogin = await handleReloginIfPresent(page).catch(() => false);
      if (!didRelogin) {
        await loginAndSelectProject(page, {
          username: baseData.sysadmin_username || env.username,
          password: baseData.sysadmin_password || env.password,
          projectName,
          url: env.applicationUrl
            ? undefined
            : `${env.baseUrl}#ReposExplorer`,
        });
      }
      repo = await ensureRepositoryExplorerReady(page, baseData);
    }

    uniqueData = fs.existsSync(uniqueDataPath)
      ? {
          ...baseData,
          ...JSON.parse(fs.readFileSync(uniqueDataPath, 'utf8')),
        }
      : { ...baseData, project_to_select: projectName };
    uniqueData.project_to_select = projectName;

    return { page, repo, uniqueData };
  }

  async function close() {
    persistUniqueData();
    const ctx = page ? page.context() : null;
    page = null;
    repo = null;
    if (!ctx) return;
    try {
      await ctx.close();
    } catch (err) {
      // Playwright trace flush can race with artifact cleanup (ENOENT).
      const msg = String((err && err.message) || err);
      if (!/ENOENT|no such file|trace/i.test(msg)) {
        throw err;
      }
    }
  }

  async function recoverUi() {
    const p = requirePage();
    const pageRepo = requireRepo();
    await pageRepo.closeOpenMenus().catch(() => {});
    await handleReloginIfPresent(p).catch(() => {});
    await pageRepo.forceCloseAllWindows().catch(() => {});
    await pageRepo.waitForMaskToDisappear().catch(() => {});
    await dismissScriptErrorIfPresent(p).catch(() => {});
    await handleReloginIfPresent(p).catch(() => {});
  }

  async function failIfScriptError(testInfo) {
    if (page) {
      await failIfScriptErrorPresent(page, testInfo, {
        allowTimeoutError: true,
      });
    }
  }

  return {
    open,
    close,
    recoverUi,
    failIfScriptError,
    persistUniqueData,
    getPage: () => page,
    getRepo: () => repo,
    requirePage,
    requireRepo,
    getUniqueData: () => uniqueData,
    setUniqueData: (data) => {
      uniqueData = data || {};
    },
    /** Mutable unique-data bag (helpers may assign keys in place). */
    get uniqueData() {
      return uniqueData;
    },
    set uniqueData(value) {
      uniqueData = value || {};
    },
    get page() {
      return page;
    },
    get repo() {
      return repo;
    },
  };
}

module.exports = { createReSession };
