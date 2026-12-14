/**
 * Right-click package — Refresh Child Records + Configure Package.
 *
 * ChangeId : 2026-12-13-14-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split configure/refresh from package-scenario fat spec
 *  - Rename test: do not persist _Ren#### into shared rc_package_node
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
  selectNode,
  refreshChildRecords,
  collapseAll,
  openConfigurePackage,
  dismissConfigureDialog,
  findPackageNameField,
  finishConfigureWizard,
} = require('../../helpers/repository-explorer/rightClick');
const {
  ensurePackageScenario,
  ensureNodeUnderParent,
  assertChildInLinks,
  expandPackageTreeForChildren,
} = require('../../helpers/repository-explorer/testData/packageScenario');

test.describe('Right-click package — configure', () => {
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

  test('Package — Refresh Child Records then expand still finds known children', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const projectName = projectNameOf(session.uniqueData);
    await expandPackageTreeForChildren(repo, scenario);
    await selectNode(repo, scenario.packageName, { allowSearch: false });
    await collapseAll(repo, scenario.packageName);
    await repo.waitForMaskToDisappear().catch(() => {});
    await expect
      .poll(async () => repo.isTreeCaptionInDom(scenario.childAlpha), {
        timeout: 15000,
        message: `Expected "${scenario.childAlpha}" absent after Collapse All before Refresh`,
      })
      .toBe(false);

    await refreshChildRecords(repo, scenario.packageName);
    await expandPackageTreeForChildren(repo, scenario);
    await assertChildInLinks(repo, scenario.childZeta, scenario, projectName);
    await assertChildInLinks(repo, scenario.childAlpha, scenario, projectName);
  });

  test('Package — Configure Package opens then dismisses', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const dialog = await openConfigurePackage(repo, scenario.packageName);
    await expect(dialog, 'Expected Configure Package dialog').toBeVisible({
      timeout: 15000,
    });
    await dismissConfigureDialog(repo, dialog);
    await expect(dialog, 'Expected Configure dialog gone').toBeHidden({
      timeout: 15000,
    });
  });

  test('Package — Configure Package renames package and shows new name in tree', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const oldName = scenario.packageName;
    // Idempotent: strip prior rename suffixes so re-runs do not grow _Renamed_Renamed…
    const baseName = String(oldName).replace(/(_Ren(amed)?\d*)+$/i, '');
    const newName = `${baseName}_Ren${Date.now().toString().slice(-4)}`;

    await openConfigurePackage(repo, oldName);
    await expect(repo.visibleDialog(/Configure|Package/i)).toBeVisible({
      timeout: 15000,
    });

    const nameField = await findPackageNameField(repo);
    await nameField.click();
    await nameField.fill(newName);
    await finishConfigureWizard(repo);
    await repo.forceCloseAllWindows().catch(() => {});

    await expect
      .poll(
        async () => {
          if (await repo.isTreeCaptionInDom(newName)) return true;
          return repo.scrollTreeUntilCaption(newName, 10000);
        },
        {
          timeout: 45000,
          message: `Expected renamed package "${newName}" visible in Repository Explorer tree`,
        },
      )
      .toBe(true);

    await expect
      .poll(async () => repo.isTreeCaptionInDom(oldName), {
        timeout: 15000,
        message: `Expected old package caption "${oldName}" gone from tree after rename`,
      })
      .toBe(false);

    scenario.packageName = newName;
    // Do not persist _Ren#### into shared rc_package_node — other suites recreate clean.
    session.uniqueData.rc_package_renamed = newName;
    session.uniqueData.rc_package_node = '';
    session.uniqueData.rc_child_zeta = '';
    session.uniqueData.rc_child_alpha = '';
    session.persistUniqueData();
  });
});
