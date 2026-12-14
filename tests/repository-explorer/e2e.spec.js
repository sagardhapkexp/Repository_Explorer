/**
 * Serial Repository Explorer E2E on a shared page.
 * Sysadmin session comes from saved storageState (auth.setup.js) — no initial UI login.
 * Steps that create a user still logout/relogin as that user on purpose.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extended serial e2e into full journey; use shared selectProject; add phases 12+
 *  - Pass projectName into createUser for scoped project access
 *  - After create, refresh Select a Project dialog (not explorer) before switching project
 *  - Use saved storageState for initial session; drop UI login steps 01-02
 *  - expected_title: TopTeam Requirements or Repository Explorer (land-state flip)
 *  - ManageUserAccountsPage import from pages/admin/
 *  - Journey smoke only — do not double-count vs focused TC specs
 *  - Dropped duplicate Info Screen / wizards / new-menu phases (focused specs own them)
 *  - afterAll: restore admin AUTH_STATE so later fixture specs are not poisoned by e2e logout
 *  - Step 09: prove created project is listed in Select a Project before step 10
 *  - Step 09/10: fail on Script Error / create dialogs — do not dismiss and claim create worked
 *  - After new-user login (07/08): loginAndSelectProject + ensureRepositoryExplorerReady (RE intro)
 *  - New-user first opens: RE tour (08), Detail Editor tour (11/US create), Trace tour (12)
 *  - Step 02: wait on sidePanel.administrationTool (no raw fa-cog CSS in the spec)
 *  - Step 09: createProject owns RE settle (readyTestData); spec only proves list
 *  - Step 10: use repo.switchProject (no inline Switch Project / ProjectSelectPage)
 *  - Step 09: pass projectAdmin=created_username into shared createProject
 *  - Step 08: ready waits system header (.tsHeader7) before create
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const { test, expect } = require('./fixtures/test');
const {
  SidePanelPage,
  MyAccountPage,
  ProjectSelectPage,
  env,
  failIfScriptErrorPresent,
  dismissScriptErrorIfPresent,
  loginAndSelectProject,
} = require('../../shared');

const { loadTestData } = require('../../config/testData');
const { AUTH_STATE_PATH } = require('../../helpers/repository-explorer/authState');
const {
  ensureRepositoryExplorerReady,
} = require('../../helpers/repository-explorer/repositoryExplorerReady');
const { ManageUserAccountsPage } = require('../../pages/admin/ManageUserAccountsPage');
const { RepositoryExpPage } = require('../../pages/repository-explorer/RepositoryExpPage');
const { TraceabilityPage } = require('../../pages/repository-explorer/TraceabilityPage');
const {
  createUserStoryByName,
} = require('../../helpers/repository-explorer/createUserStory');

test.describe.configure({ mode: 'serial' });

test.describe('Repository Explorer journey', () => {
  /** @type {import('@playwright/test').Page} */
  let sharedPage;
  let testData;
  /** @type {RepositoryExpPage} */
  let repo;

  test.beforeAll(async ({ browser }) => {
    testData = loadTestData();
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATH,
    });
    sharedPage = await context.newPage();
  });

  test.afterEach(async ({}, testInfo) => {
    if (sharedPage) {
      await failIfScriptErrorPresent(sharedPage, testInfo, {
        allowTimeoutError: true,
      });
    }
  });

  test.afterAll(async () => {
    // e2e logs out of the admin session that auth.setup wrote into AUTH_STATE_PATH.
    // Refresh admin cookies so later repositoryExplorerReady fixtures do not see login.
    try {
      if (sharedPage && !sharedPage.isClosed()) {
        await loginAndSelectProject(sharedPage, {
          username: testData?.sysadmin_username || env.username,
          password: testData?.sysadmin_password || env.password,
          projectName: testData?.project_to_select || env.projectName,
          url: env.applicationUrl
            ? undefined
            : `${env.baseUrl}#ReposExplorer`,
        });
        await sharedPage.context().storageState({ path: AUTH_STATE_PATH });
      }
    } catch {
      // Best-effort — repositoryExplorerReady also re-logins on login form.
    }
    await sharedPage?.context()?.close();
  });

  test('01 open authenticated session', async () => {
    // storageState already logged in; open app and select project if dialog shows.
    await loginAndSelectProject(sharedPage, {
      projectName: testData.project_to_select || env.projectName,
      url: env.applicationUrl
        ? undefined
        : `${env.baseUrl}#ReposExplorer`,
    });
    await dismissScriptErrorIfPresent(sharedPage);
    const titlePattern = /TopTeam Requirements|Repository Explorer/i;
    await expect(
      sharedPage,
      `Expected document title to match ${titlePattern} (product title); got current page title`,
    ).toHaveTitle(titlePattern);
  });

  test('02 ensure project selected', async () => {
    const projectSelect = new ProjectSelectPage(sharedPage);
    await dismissScriptErrorIfPresent(sharedPage);

    await projectSelect.projectSelectDialog
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});

    if (await projectSelect.isOpen()) {
      await projectSelect.selectProject(
        testData.project_to_select || env.projectName,
      );
    }

    await dismissScriptErrorIfPresent(sharedPage);
    const sidePanel = new SidePanelPage(sharedPage);
    await sidePanel.administrationTool.waitFor({
      state: 'visible',
      timeout: 20000,
    });
    // RE land may show "quick tour" — existing dismiss before leaving for Admin.
    repo = new RepositoryExpPage(sharedPage);
    await repo.dismissIntroTourIfPresent();
  });

  test('03 navigate to user management', async () => {
    const sidePanel = new SidePanelPage(sharedPage);
    repo = repo || new RepositoryExpPage(sharedPage);
    await repo.dismissIntroTourIfPresent();
    await sidePanel.administrationTool.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    await sidePanel.navigateToManageUserAccounts();
    await sharedPage
      .getByRole('button', { name: 'New', exact: true })
      .waitFor({ state: 'visible', timeout: 15000 });
  });

  test('04 create user', async () => {
    const manageUsers = new ManageUserAccountsPage(sharedPage);
    const created = await manageUsers.createUser({
      projectName: testData.project_to_select || env.projectName,
    });
    testData.created_username = created.username;
    testData.created_password = created.password;
  });

  test('05 verify user created', async () => {
    const manageUsers = new ManageUserAccountsPage(sharedPage);
    const isPresent = await manageUsers.isUserPresent(testData.created_username);
    expect(
      isPresent,
      `User '${testData.created_username}' not found`,
    ).toBeTruthy();
  });

  test('06 logout', async () => {
    const myAccount = new MyAccountPage(sharedPage);
    await myAccount.logout();
  });

  test('07 relogin and select project', async () => {
    // Same helper as everywhere else — credentials + project select + settle.
    await loginAndSelectProject(sharedPage, {
      username: testData.created_username,
      password: testData.created_password,
      projectName: testData.project_to_select || env.projectName,
      url: env.applicationUrl
        ? undefined
        : `${env.baseUrl}#ReposExplorer`,
    });
  });

  test('08 navigate to repository', async () => {
    // Land RE fully — ready helper waits tree + system header (.tsHeader7).
    repo = await ensureRepositoryExplorerReady(sharedPage, {
      ...testData,
      project_to_select: testData.project_to_select || env.projectName,
      sysadmin_username: testData.created_username,
      sysadmin_password: testData.created_password,
    });
    await repo.headerProjectName.waitFor({ state: 'visible', timeout: 30000 });
    await repo.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });
  });

  test('09 create project', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    // One shared createProject: admin = new user; settle RE after Finish.
    await repo.createProject(
      testData.project_name,
      testData.project_description,
      testData.project_code,
      {
        projectAdmin: testData.created_username,
        readyTestData: {
          project_to_select: testData.project_to_select || env.projectName,
          sysadmin_username: testData.created_username,
          sysadmin_password: testData.created_password,
        },
      },
    );
    await repo.failIfCreateBlockedDialog(
      `e2e create project '${testData.project_name}'`,
    );

    // Prove the project is listable — Finish/success UI alone is not enough for step 10.
    const projectSelect = await repo.openSwitchProjectDialog();
    const listed = await projectSelect.isProjectListed(testData.project_name);
    if (!listed) {
      await projectSelect.dismiss().catch(() => {});
      await failIfScriptErrorPresent(sharedPage, test.info());
      await repo.failIfCreateBlockedDialog(
        `e2e create project '${testData.project_name}'`,
      );
      throw new Error(
        `Create Project reported success UI but "${testData.project_name}" is not in Select a Project list ` +
          `(create likely failed or was rolled back — see logs/dialogs above, do not treat Finish as proof).`,
      );
    }
    await projectSelect.dismiss().catch(() => {});
  });

  test('10 select created project node', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    await failIfScriptErrorPresent(sharedPage, test.info());
    await repo.failIfCreateBlockedDialog(
      `e2e select project '${testData.project_name}'`,
    );

    await repo.dismissIntroTourIfPresent();
    // Existing page helper: Switch Project → select → wait for header/tree load.
    await repo.switchProject(testData.project_name, { refreshFirst: true });
    await failIfScriptErrorPresent(sharedPage, test.info());
    await repo.dismissIntroTourIfPresent();
    await repo.actionToolbar.waitFor({ state: 'visible', timeout: 20000 });
  });

  test('11 create user story', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    const usName =
      testData.user_story_name_full ||
      testData.user_story_name ||
      `US_E2E_${Date.now().toString().slice(-6)}`;
    await repo.selectNodeByName(testData.package_name, 15000, {
      waitForEditor: false,
    });
    await repo.dismissIntroTourIfPresent();
    await createUserStoryByName(repo, usName);
    await repo.dismissIntroTourIfPresent();
    await repo.ensureCreatedNodeVisible(usName, {
      parentName: testData.package_name,
    });
  });

  test('12 create trace record', async () => {
    // Trace tab intro / Getting Started — handled inside TraceabilityPage for first-time user.
    const traceability = new TraceabilityPage(sharedPage);
    await traceability.createTraceRecord(testData.test_case_name);
  });
});
