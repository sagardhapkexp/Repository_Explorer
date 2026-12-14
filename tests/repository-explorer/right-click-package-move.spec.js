/**
 * Right-click package — Move Up/Down/To + drag onto folder.
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split move/drag from package-scenario fat spec
 *  - Move Up/Down: resolve real parent (QA vs package) before sibling asserts
 *  - resolveMoveParent: prefer QA when either child nests under QA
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

/**
 * Groups under Mind Map packages often nest under Quality Assurance.
 * Prefer QA when both children live there; otherwise use the package.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {{ packageName: string, qaNode: string, childZeta: string, childAlpha: string }} sc
 */
async function resolveMoveParent(repo, sc) {
  await expandPackageTreeForChildren(repo, sc);
  await repo.expandTreeNode(sc.packageName).catch(() => {});
  await repo.expandTreeNode(sc.qaNode).catch(() => {});
  // Prefer QA when either child nests there — package-level triplets include QA itself.
  const zetaUnderQa = await repo.isTreeNodeUnderParent(sc.childZeta, sc.qaNode, {
    expandParent: true,
  });
  const alphaUnderQa = await repo.isTreeNodeUnderParent(
    sc.childAlpha,
    sc.qaNode,
    { expandParent: true },
  );
  if (zetaUnderQa || alphaUnderQa) return sc.qaNode;
  return sc.packageName;
}

test.describe.configure({ mode: 'serial' });

const {
  selectNode,
  moveDown,
  moveUp,
  moveToThenCancel,
  dragOnto,
} = require('../../helpers/repository-explorer/rightClick');
const {
  ensurePackageScenario,
  ensureNodeUnderParent,
  assertChildInLinks,
  expandPackageTreeForChildren,
} = require('../../helpers/repository-explorer/testData/packageScenario');

test.describe('Right-click package — move', () => {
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

  test('Child — Move Down swaps with lower sibling (upper/lower proof)', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const parentName = await resolveMoveParent(repo, scenario);
    await repo.expandTreeNode(parentName).catch(() => {});
    const tZ = await repo.getSiblingTriplet(parentName, scenario.childZeta);
    const tA = await repo.getSiblingTriplet(parentName, scenario.childAlpha);
    let target = scenario.childZeta;
    if (tZ.lower) target = scenario.childZeta;
    else if (tA.lower) target = scenario.childAlpha;
    else {
      throw new Error(
        `Move Down not applicable under "${parentName}". tZ=${JSON.stringify(tZ)} tA=${JSON.stringify(tA)}`,
      );
    }
    const { before } = await moveDown(repo, target, {
      parentName,
      allowSearch: true,
    });
    await expect
      .poll(
        async () => {
          await repo.expandTreeNode(parentName).catch(() => {});
          const after = await repo.getSiblingTriplet(parentName, target);
          return after.upper === before.lower;
        },
        {
          timeout: 20000,
          message: `Move Down: expected upper after = "${before.lower}" (parent=${parentName})`,
        },
      )
      .toBe(true);
  });

  test('Child — Move Up swaps with upper sibling (upper/lower proof)', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const parentName = await resolveMoveParent(repo, scenario);
    await repo.expandTreeNode(parentName).catch(() => {});
    const tZ = await repo.getSiblingTriplet(parentName, scenario.childZeta);
    const tA = await repo.getSiblingTriplet(parentName, scenario.childAlpha);
    let target = scenario.childZeta;
    if (tZ.upper) target = scenario.childZeta;
    else if (tA.upper) target = scenario.childAlpha;
    else {
      throw new Error(
        `Move Up not applicable under "${parentName}". tZ=${JSON.stringify(tZ)} tA=${JSON.stringify(tA)}`,
      );
    }
    const { before } = await moveUp(repo, target, {
      parentName,
      allowSearch: true,
    });
    await expect
      .poll(
        async () => {
          await repo.expandTreeNode(parentName).catch(() => {});
          const after = await repo.getSiblingTriplet(parentName, target);
          return after.lower === before.upper;
        },
        {
          timeout: 20000,
          message: `Move Up: expected lower after = "${before.upper}" (parent=${parentName})`,
        },
      )
      .toBe(true);
  });

  test('Child — Move To opens then cancels; child remains', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    await expandPackageTreeForChildren(repo, scenario);
    const { dialog } = await moveToThenCancel(repo, scenario.childAlpha);
    await expect(
      dialog,
      'Expected Move To / Quick Explorer dialog closed after cancel',
    ).toBeHidden({ timeout: 15000 });
    await assertChildInLinks(
      repo,
      scenario.childAlpha,
      scenario,
      projectName,
    );
    expect(
      await ensureNodeUnderParent(
        repo,
        scenario.childAlpha,
        scenario.packageName,
        projectName,
      ),
      `Expected "${scenario.childAlpha}" still under package after Move To cancel`,
    ).toBe(true);
  });

  test('Package — drag-and-drop onto folder moves package under folder', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    await repo.ensureCreatedNodeVisible(scenario.packageName).catch(() => {});
    await repo
      .ensureCreatedNodeVisible(scenario.moveTargetFolder)
      .catch(() => {});
    await dragOnto(repo, scenario.packageName, scenario.moveTargetFolder);

    await repo.expandTreeNode(scenario.moveTargetFolder).catch(() => {});
    await repo.verifySelectedProject(projectName);
    await expect
      .poll(
        async () =>
          ensureNodeUnderParent(
            repo,
            scenario.packageName,
            scenario.moveTargetFolder,
            projectName,
          ),
        {
          timeout: 30000,
          message: `Expected package under folder "${scenario.moveTargetFolder}"`,
        },
      )
      .toBe(true);

    await selectNode(repo, scenario.packageName, { allowSearch: false });
    await assertChildInLinks(
      repo,
      scenario.childAlpha,
      scenario,
      projectName,
    );
    if (session.uniqueData.rc_child_zeta_moved !== 'true') {
      await assertChildInLinks(
        repo,
        scenario.childZeta,
        scenario,
        projectName,
      );
    }
    session.uniqueData.rc_package_moved_to_folder = scenario.moveTargetFolder;
    session.persistUniqueData();
  });
});
