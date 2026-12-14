/**
 * Lock / Unlock via Info Screen More (TC-210117 / 210119 / 210488).
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split Lock/Unlock from disp-id-lock-cio fat spec
 *  - Use shared readyProjectRootForCreate (project toolbar only)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const path = require('path');
const { expect } = require('@playwright/test');
const { test } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env } = require('../../shared');
const { createReSession } = require('../../helpers/repository-explorer/reSession');
const {
  readyProjectRootForCreate,
} = require('../../helpers/repository-explorer/readyProjectRootForCreate');

const UNIQUE_DATA_PATH = path.join(
  process.cwd(),
  'tests',
  'repository-explorer',
  '.right-click-unique.json',
);

function projectNameOf(uniqueData) {
  return uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

test.describe.configure({ mode: 'serial' });

const {
  setQueryMode,
  ensureDispIdEnabled,
  readNodeDispId,
  selectNodeViaDispId,
} = require('../../helpers/repository-explorer/dispIdPrefs');
const {
  lockNode,
  unlockNode,
  lockedRecordBanner,
  assertCannotCreateUnderLocked,
} = require('../../helpers/repository-explorer/lockUnlock');

test.describe('Lock / Unlock', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickLock',
  });

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(300_000);
    await session.open({ browser, baseData });
  });

  test.afterEach(async ({}, testInfo) => {
    await session.recoverUi();
    await session.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    await session.close();
  });

  test('TC-210117: Lock then Unlock via Disp.Id navigation proves banner', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_Lock_${suffix}`;

    await ensureDispIdEnabled(repo);
    await setQueryMode(repo, 'cached');
    await repo.verifySelectedProject(projectName);
    await readyProjectRootForCreate(repo, projectName);
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.refreshExplorer();
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});

    const dispId = await readNodeDispId(repo, pkg);
    expect(dispId, `Expected Disp.Id after create for "${pkg}"`).toBeTruthy();

    await repo._clearTreeSearchBox({ dismissInformation: true }).catch(() => {});
    await repo.page.keyboard.press('Escape').catch(() => {});
    await selectNodeViaDispId(repo, dispId, { waitForEditor: false });

    await lockNode(repo, pkg, { dispId });
    await expect(lockedRecordBanner(repo)).toBeVisible();

    await unlockNode(repo, pkg, { dispId });
    await expect(lockedRecordBanner(repo)).toBeHidden();
  });

  test('TC-210119: locked package blocks create under it', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_LockCreate_${suffix}`;
    const child = `Blocked_Child_${suffix}`;

    await ensureDispIdEnabled(repo);
    await setQueryMode(repo, 'cached');
    await repo.verifySelectedProject(projectName);
    await readyProjectRootForCreate(repo, projectName);
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.refreshExplorer();
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});

    const dispId = await readNodeDispId(repo, pkg);
    expect(dispId, `Expected Disp.Id after create for "${pkg}"`).toBeTruthy();

    await lockNode(repo, pkg, { dispId });
    await assertCannotCreateUnderLocked(repo, {
      parentName: pkg,
      childName: child,
      newOption: 'Mind Map',
    });
    await unlockNode(repo, pkg, { dispId });
    await expect(lockedRecordBanner(repo)).toBeHidden();
  });

  test('TC-210488: locked folder blocks create under it', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const folder = `Folder_LockCreate_${suffix}`;
    const child = `Blocked_UnderFolder_${suffix}`;

    await ensureDispIdEnabled(repo);
    await setQueryMode(repo, 'cached');
    await repo.verifySelectedProject(projectName);
    // Prior Lock creates scroll the tree — refresh and scroll to top before project root.
    await repo.refreshExplorer();
    await repo.page
      .locator('.x-tree-view')
      .first()
      .evaluate((el) => {
        el.scrollTop = 0;
      })
      .catch(() => {});
    await readyProjectRootForCreate(repo, projectName);
    await repo.createNewFolder(folder);
    await repo.refreshExplorer();
    await repo.ensureCreatedNodeVisible(folder).catch(() => {});

    const dispId = await readNodeDispId(repo, folder);
    expect(dispId, `Expected Disp.Id after create for "${folder}"`).toBeTruthy();

    await lockNode(repo, folder, { dispId });
    await assertCannotCreateUnderLocked(repo, {
      parentName: folder,
      childName: child,
      newOption: 'Package',
    });
    await unlockNode(repo, folder, { dispId });
    await expect(lockedRecordBanner(repo)).toBeHidden();
  });
});
