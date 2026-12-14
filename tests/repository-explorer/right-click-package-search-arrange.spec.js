/**
 * Right-click package — Search within, Arrange, Delete disposable.
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split search/arrange/delete from package-scenario fat spec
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
  deleteNode,
  searchWithinHierarchy,
  arrangeAlphabetically,
} = require('../../helpers/repository-explorer/rightClick');
const {
  ensurePackageScenario,
  ensureNodeUnderParent,
  assertChildInLinks,
  expandPackageTreeForChildren,
} = require('../../helpers/repository-explorer/testData/packageScenario');

test.describe('Right-click package — search / arrange / delete', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickPackage',
  });
  /** @type {{ packageName: string, qaNode: string, childZeta: string, childAlpha: string, moveTargetFolder: string }} */
  let scenario;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await session.open({ browser, baseData });
    scenario = await ensurePackageScenario({
      repo: session.repo,
      uniqueData: session.uniqueData,
      persist: () => session.persistUniqueData(),
    });
  });

  test.afterEach(async ({}, testInfo) => {
    await session.recoverUi();
    await session.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    await session.close();
  });

  test('Package — Search within hierarchy finds in-package child via Search Name/Title, Id', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const { hit } = await searchWithinHierarchy(
      repo,
      scenario.packageName,
      scenario.childAlpha,
    );
    expect(
      hit,
      `Expected Search Name/Title, Id picker hit for in-package "${scenario.childAlpha}"`,
    ).toBe(true);

    await repo.expandTreeNode(scenario.packageName).catch(() => {});
    if (!(await repo.isTreeCaptionInDom(scenario.childAlpha))) {
      await repo.scrollTreeUntilCaption(scenario.childAlpha, 8000);
    }
    expect(
      await repo.isTreeCaptionInDom(scenario.childAlpha),
      `Expected "${scenario.childAlpha}" in tree DOM after Search within pick`,
    ).toBe(true);

    // Outside package: reuse same search box (no second right-click).
    await repo.clearTreeSearch();
    const outsideHit = await repo._runTreeSearch('Ideas', {
      requireHit: false,
      waitForEditor: false,
    });
    expect(
      outsideHit,
      'Search within hierarchy must not return a picker hit for out-of-package "Ideas"',
    ).toBe(false);

    await repo.clearTreeSearch();
    await repo.closeOpenMenus().catch(() => {});
    await repo.forceCloseAllWindows().catch(() => {});
    await assertChildInLinks(
      repo,
      scenario.childAlpha,
      scenario,
      projectName,
    );
  });

  test('Package — Arrange Alphabetically orders Alpha before Zeta', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    await expandPackageTreeForChildren(repo, scenario);
    await arrangeAlphabetically(repo, scenario.packageName);
    await expandPackageTreeForChildren(repo, scenario);
    await assertChildInLinks(
      repo,
      scenario.childAlpha,
      scenario,
      projectName,
    );
    await assertChildInLinks(repo, scenario.childZeta, scenario, projectName);

    // Order among siblings under QA (tree document order — buffered-safe pairs).
    await repo.expandTreeNode(scenario.qaNode).catch(() => {});
    await expect
      .poll(
        async () => {
          await repo.scrollTreeUntilCaption(scenario.childAlpha, 8000);
          await repo.scrollTreeUntilCaption(scenario.childZeta, 8000);
          const [aIdx, zIdx] = await repo.getCaptionOrderIndexes([
            scenario.childAlpha,
            scenario.childZeta,
          ]);
          return aIdx >= 0 && zIdx > aIdx;
        },
        {
          timeout: 20000,
          message: `Expected "${scenario.childAlpha}" before "${scenario.childZeta}" in tree after Arrange`,
        },
      )
      .toBe(true);
  });

  test('Disposable package — Delete removes package from tree', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_Del_${suffix}`;

    await repo.verifySelectedProject(projectName);
    await repo.selectProjectNodeInTree(projectName).catch(() => {});
    await repo.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});

    await deleteNode(repo, pkg, { confirm: true });
    await expect
      .poll(
        async () => {
          if (await repo.isTreeCaptionInDom(pkg)) return false;
          return !(await repo.isTreeNodeVisible(pkg));
        },
        {
          timeout: 30000,
          message: `Expected disposable package "${pkg}" gone after Delete`,
        },
      )
      .toBe(true);
  });
});
