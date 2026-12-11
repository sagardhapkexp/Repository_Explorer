/**
 * Explicit Repository Explorer browser session for serial helper suites.
 * Owns page/context, RepositoryExpPage, unique-data file, recover, and script-error fail.
 *
 * ChangeId : 2026-12-11-10-55-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Created reSession factory — open/close/recover/uniqueData; no module-global page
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
    fs.writeFileSync(uniqueDataPath, JSON.stringify(uniqueData, null, 2));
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

    const context = await browser.newContext({
      storageState: AUTH_STATE_PATH,
      viewport: null,
    });
    page = await context.newPage();

    await loginAndSelectProject(page, {
      username: baseData.sysadmin_username || env.username,
      password: baseData.sysadmin_password || env.password,
      projectName,
      url: env.applicationUrl
        ? undefined
        : `${env.baseUrl}#ReposExplorer`,
    });

    repo = await ensureRepositoryExplorerReady(page, baseData);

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
    await page?.context()?.close();
    page = null;
    repo = null;
  }

  async function recoverUi() {
    const pageRepo = requireRepo();
    await pageRepo.closeOpenMenus().catch(() => {});
    await pageRepo.forceCloseAllWindows().catch(() => {});
    await pageRepo.waitForMaskToDisappear().catch(() => {});
    await dismissScriptErrorIfPresent(requirePage()).catch(() => {});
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
