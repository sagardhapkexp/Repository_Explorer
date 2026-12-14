/**
 * Check Out / Check In / Cancel Checkout (TC-278878).
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split Check In/Out from disp-id-lock-cio fat spec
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
} = require('../../helpers/repository-explorer/dispIdPrefs');
const {
  checkOutPackage,
  checkInPackage,
  cancelCheckOutPackage,
} = require('../../helpers/repository-explorer/checkInOut');

test.describe('Check In / Out', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickCio',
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

  test('TC-278878: Check Out then add record then Check In — child persists', async () => {
    test.setTimeout(360_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_CIO_${suffix}`;
    const child = `CIO_Keep_${suffix}`;

    await ensureDispIdEnabled(repo);
    await setQueryMode(repo, 'cached');
    await repo.verifySelectedProject(projectName);
    await readyProjectRootForCreate(repo, projectName);
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.refreshExplorer();
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});

    const dispId = await readNodeDispId(repo, pkg);
    expect(dispId, `Expected Disp.Id for "${pkg}"`).toBeTruthy();

    await checkOutPackage(repo, pkg, { dispId });
    await repo.createGroupUnderPackageInCached(pkg, child);
    await expect(
      repo.page.getByRole('gridcell', { name: new RegExp(`^${child}`) }).first(),
      `Expected child "${child}" visible after create + Refresh (Cached)`,
    ).toBeVisible({ timeout: 20000 });

    await checkInPackage(repo, pkg, { dispId });
    await repo.ensureCreatedNodeVisibleInCached(child, { parentName: pkg });
    await expect(
      repo.page.getByRole('gridcell', { name: new RegExp(`^${child}`) }).first(),
      `Expected child "${child}" still in tree after Check In (persisted)`,
    ).toBeVisible({ timeout: 20000 });
  });

  test('TC-278878 Cancel Checkout: Check Out then add then Cancel — child discarded', async () => {
    test.setTimeout(360_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_CIOCancel_${suffix}`;
    const child = `CIO_Discard_${suffix}`;

    await ensureDispIdEnabled(repo);
    await setQueryMode(repo, 'cached');
    await repo.verifySelectedProject(projectName);
    await readyProjectRootForCreate(repo, projectName);
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.refreshExplorer();
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});

    const dispId = await readNodeDispId(repo, pkg);
    expect(dispId, `Expected Disp.Id for "${pkg}"`).toBeTruthy();

    await checkOutPackage(repo, pkg, { dispId });
    await repo.createGroupUnderPackageInCached(pkg, child);
    await expect(
      repo.page.getByRole('gridcell', { name: new RegExp(`^${child}`) }).first(),
      `Expected child "${child}" visible after create + Refresh (Cached)`,
    ).toBeVisible({ timeout: 20000 });

    await cancelCheckOutPackage(repo, pkg, { dispId });
    // Cached: Refresh so discarded child is not still shown from stale tree.
    await repo.refreshExplorer();
    await repo.waitForMaskToDisappear().catch(() => {});
    await repo.page.waitForTimeout(800);
    const stillThere = await repo.isTreeNodeVisible(child).catch(() => false);
    expect(
      stillThere,
      `Expected child "${child}" gone after Cancel Check Out + Refresh (not checked in)`,
    ).toBe(false);
  });
});
