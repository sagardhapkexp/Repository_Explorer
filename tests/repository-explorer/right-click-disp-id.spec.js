/**
 * Show Record Disp.Id preferences + Cached / On Demand search.
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split Disp.Id prefs from disp-id-lock-cio fat spec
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
  setShowDispId,
  setQueryMode,
  assertDispIdVisibleOnTree,
  assertDispIdHiddenOnTree,
  readNodeDispId,
  selectNodeViaDispId,
  treeSearchFinds,
} = require('../../helpers/repository-explorer/dispIdPrefs');

test.describe('Disp.Id preferences', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickDispId',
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

  test('Show Record Disp.Id — enable visible, disable hidden, search Cached then On Demand', async () => {
    test.setTimeout(600_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const sampleNode = 'Mind Maps';
    const suffix = String(Date.now()).slice(-6);

    await repo.verifySelectedProject(projectName);
    await readyProjectRootForCreate(repo, projectName);
    await repo.ensureCreatedNodeVisible(sampleNode).catch(() => {});

    // 1) Enable → visible
    await setShowDispId(repo, true);
    await assertDispIdVisibleOnTree(repo, sampleNode);

    // 2) Disable → hidden
    await setShowDispId(repo, false);
    await assertDispIdHiddenOnTree(repo, sampleNode);

    // Re-enable for search proofs + later Lock test
    await setShowDispId(repo, true);
    await assertDispIdVisibleOnTree(repo, sampleNode);

    // 3) Cached: create → search miss → Refresh → search hit
    await setQueryMode(repo, 'cached');
    await readyProjectRootForCreate(repo, projectName);
    const cachedPkg = `Single_ETP_Package_DispCached_${suffix}`;
    await repo.createSingleRecordPackage(cachedPkg, 'Mind Map');
    await repo.ensureCreatedNodeVisible(cachedPkg).catch(() => {});
    const cachedDispId = await readNodeDispId(repo, cachedPkg);
    expect(cachedDispId).toBeTruthy();

    await readyProjectRootForCreate(repo, projectName);
    const missByName = await treeSearchFinds(repo, cachedPkg);
    const missByDisp = await treeSearchFinds(repo, cachedDispId);
    const missByNum = await treeSearchFinds(
      repo,
      cachedDispId.includes('-')
        ? cachedDispId.split('-').pop()
        : cachedDispId,
    );
    expect(
      missByName || missByDisp || missByNum,
      `Cached mode: new "${cachedPkg}" must NOT be in search until Refresh (got hits name=${missByName} disp=${missByDisp} num=${missByNum})`,
    ).toBe(false);

    await repo.refreshExplorer();
    await selectNodeViaDispId(repo, cachedDispId, { waitForEditor: false });
    const afterCached = await readNodeDispId(repo, cachedPkg);
    expect(afterCached).toBe(cachedDispId);

    // 4) On Demand: create → search hit WITHOUT Refresh
    await setQueryMode(repo, 'onDemand');
    await readyProjectRootForCreate(repo, projectName);
    const odPkg = `Single_ETP_Package_DispOD_${suffix}`;
    await repo.createSingleRecordPackage(odPkg, 'Mind Map');
    await repo.ensureCreatedNodeVisible(odPkg).catch(() => {});
    const odDispId = await readNodeDispId(repo, odPkg);
    expect(odDispId).toBeTruthy();

    await readyProjectRootForCreate(repo, projectName);
    // No refreshExplorer after create — On Demand must find without Refresh.
    const odHit =
      (await treeSearchFinds(repo, odPkg)) ||
      (await treeSearchFinds(repo, odDispId)) ||
      (await treeSearchFinds(
        repo,
        odDispId.includes('-') ? odDispId.split('-').pop() : odDispId,
      ));
    expect(
      odHit,
      `On Demand: new "${odPkg}" must be searchable without Refresh after create`,
    ).toBe(true);
    await selectNodeViaDispId(repo, odDispId, { waitForEditor: false });
    expect(await readNodeDispId(repo, odPkg)).toBe(odDispId);

    // Leave Disp.Id enabled; restore Cached for Lock create stability
    await setQueryMode(repo, 'cached');
  });
});
