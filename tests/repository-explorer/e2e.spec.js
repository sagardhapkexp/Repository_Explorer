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
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const { test, expect } = require('./fixtures/test');
const {
  SidePanelPage,
  MyAccountPage,
  LoginPage,
  ProjectSelectPage,
  env,
  failIfScriptErrorPresent,
  dismissScriptErrorIfPresent,
  loginAndSelectProject,
} = require('../../shared');

const { loadTestData } = require('../../config/testData');
const { AUTH_STATE_PATH } = require('../../helpers/repository-explorer/authState');
const { ManageUserAccountsPage } = require('../../pages/repository-explorer/ManageUserAccountsPage');
const { RepositoryExpPage } = require('../../pages/repository-explorer/RepositoryExpPage');
const { DetailEditorPage } = require('../../pages/repository-explorer/DetailEditorPage');
const { TraceabilityPage } = require('../../pages/repository-explorer/TraceabilityPage');
const {
  ACCESSIBILITY_CHECKS,
  NEW_MENU_ACTIONS,
  runAccessibilityCheck,
  runCompleteWizards,
  runNewMenuAction,
} = require('../../helpers/repository-explorer/phaseSteps');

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
    await expect(sharedPage).toHaveTitle(
      new RegExp(testData.expected_title || 'TopTeam', 'i'),
    );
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

    await sharedPage
      .locator('.x-treelist-item-tool.x-fa.fa-cog')
      .waitFor({ state: 'visible', timeout: 20000 });
  });

  test('03 navigate to user management', async () => {
    const sidePanel = new SidePanelPage(sharedPage);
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
    const loginPage = new LoginPage(sharedPage);
    const projectSelect = new ProjectSelectPage(sharedPage);

    await loginPage.login(
      testData.created_username,
      testData.created_password,
    );
    await dismissScriptErrorIfPresent(sharedPage);

    await projectSelect.projectSelectDialog
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});

    if (await projectSelect.isOpen()) {
      await projectSelect.selectProject(
        testData.project_to_select || env.projectName,
      );
    }
  });

  test('08 navigate to repository', async () => {
    const sidePanel = new SidePanelPage(sharedPage);
    await sidePanel.navigateToRepositoryExplorer();
    repo = new RepositoryExpPage(sharedPage);
    await repo.dismissIntroTourIfPresent();
    await repo.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });
  });

  test('09 create project', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    await repo.createProject(
      testData.project_name,
      testData.project_description,
      testData.project_code,
    );
    await dismissScriptErrorIfPresent(sharedPage);
    await repo.dismissIntroTourIfPresent();
    await repo.actionToolbar.waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
  });

  test('10 select created project node', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    await dismissScriptErrorIfPresent(sharedPage);

    for (let i = 0; i < 3; i++) {
      const ok = sharedPage
        .getByRole('alertdialog')
        .getByRole('button', { name: 'OK', exact: true });
      if (!(await ok.isVisible().catch(() => false))) break;
      await ok.click().catch(() => {});
    }

    await repo.dismissIntroTourIfPresent();

    const switchProject = sharedPage.getByRole('link', {
      name: 'Switch Project',
      exact: true,
    });
    if (await switchProject.isVisible().catch(() => false)) {
      await switchProject.click();
      const projectSelect = new ProjectSelectPage(sharedPage);
      await projectSelect.waitUntilOpen();
      await projectSelect.selectProject(testData.project_name, {
        refreshFirst: true,
      });
    } else {
      await repo.selectProjectNodeInTree(testData.project_name);
    }

    await dismissScriptErrorIfPresent(sharedPage);
    await repo.dismissIntroTourIfPresent();
    await repo.actionToolbar.waitFor({ state: 'visible', timeout: 20000 });
  });

  test('11 create user story', async () => {
    const detailEditor = new DetailEditorPage(sharedPage);
    await detailEditor.navigateToPackage(testData.package_name);
    await detailEditor.createUserStory(testData);
  });

  test('12 create trace record', async () => {
    const traceability = new TraceabilityPage(sharedPage);
    await traceability.createTraceRecord(testData.test_case_name);
  });

  for (const check of ACCESSIBILITY_CHECKS) {
    const checkId = check[0];
    test(`13 accessibility: ${checkId}`, async () => {
      repo = repo || new RepositoryExpPage(sharedPage);
      await runAccessibilityCheck(repo, check);
    });
  }

  test('14 complete wizards: package and folder', async () => {
    repo = repo || new RepositoryExpPage(sharedPage);
    await runCompleteWizards(repo, testData.project_name, { expect });
  });

  for (const action of NEW_MENU_ACTIONS) {
    const optionName = action[0];
    test(`15 new menu opens then dismisses: ${optionName}`, async () => {
      repo = repo || new RepositoryExpPage(sharedPage);
      await runNewMenuAction(repo, action);
    });
  }
});
