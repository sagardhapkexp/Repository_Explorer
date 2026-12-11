/**
 * Right-click execute suite — created-package scenario with real outcome asserts.
 * Presence-only checks stay in accessibility.spec.js (TC-210080).
 *
 * ChangeId : 2026-12-11-00-16-14
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Created-package fixture; Expand/Collapse/Refresh/Configure/Move/Search/Arrange outcome tests
 *  - Package Move To folder via drag-and-drop (after sibling/search/arrange)
 *  - Move Up/Down assert upper+lower siblings before/after; User Story Indent Right/Left
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const {
  rightClick,
} = require('../../helpers/repository-explorer/rightClickActions');

test.describe.configure({ mode: 'serial' });

test.describe('Right-click actions — created package scenario', () => {
  const baseData = loadTestData();

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await rightClick.openSession({ browser, baseData });
    await rightClick.prepareRightClickScenario();
  });

  test.afterEach(async ({}, testInfo) => {
    await rightClick.recoverUi();
    await rightClick.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    await rightClick.goToKitchenSink().catch(() => {});
    await rightClick.closeSession();
  });

  test('Package — Expand To 1X shows known children', async () => {
    test.setTimeout(300_000);
    await rightClick.expandPackageOneLevelAndAssertChildren();
  });

  test('Package — Collapse All hides known children', async () => {
    test.setTimeout(300_000);
    await rightClick.expandPackageOneLevelAndAssertChildren();
    await rightClick.collapsePackageAllAndAssertChildrenHidden();
  });

  test('Package — Refresh Child Records keeps known children findable', async () => {
    test.setTimeout(300_000);
    await rightClick.refreshPackageAndAssertChildrenStillFindable();
  });

  test('Package — Configure Package opens then dismisses', async () => {
    test.setTimeout(300_000);
    await rightClick.openConfigurePackageThenDismiss();
  });

  test('Package — Configure Package saves Package Code and persists on reopen', async () => {
    test.setTimeout(300_000);
    await rightClick.saveConfigurePackageCodeAndReopen();
  });

  test('Child — Move Down swaps with lower sibling (upper/lower proof)', async () => {
    test.setTimeout(300_000);
    await rightClick.moveDownUpperChildAndAssertOrder();
  });

  test('Child — Move Up swaps with upper sibling (upper/lower proof)', async () => {
    test.setTimeout(300_000);
    await rightClick.moveUpLowerChildAndAssertOrder();
  });

  test('Child — Move To opens then cancels; child remains', async () => {
    test.setTimeout(300_000);
    await rightClick.openMoveToThenCancel();
  });

  test('Package — Search within hierarchy finds known child', async () => {
    test.setTimeout(300_000);
    await rightClick.searchWithinPackageForAlphaAndAssertHit();
  });

  test('Package — Arrange Alphabetically orders Alpha before Zeta', async () => {
    test.setTimeout(300_000);
    await rightClick.arrangePackageAlphabeticallyAndAssertOrder();
  });

  test('Package — drag-and-drop onto folder moves package under folder', async () => {
    test.setTimeout(300_000);
    await rightClick.dragPackageOntoFolderAndAssertMoved();
  });
});

test.describe('Right-click Indent — User Story hierarchy', () => {
  const baseData = loadTestData();

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await rightClick.openSession({ browser, baseData });
    await rightClick.prepareUserStoryIndentScenario();
  });

  test.afterEach(async ({}, testInfo) => {
    await rightClick.recoverUi();
    await rightClick.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    await rightClick.goToKitchenSink().catch(() => {});
    await rightClick.closeSession();
  });

  test('User Story — Indent Right makes record child of upper sibling', async () => {
    test.setTimeout(300_000);
    await rightClick.indentRightUserStoryAndAssertChildOfAbove();
  });

  test('User Story — Indent Left removes record as child of parent', async () => {
    test.setTimeout(300_000);
    await rightClick.indentLeftUserStoryAndAssertLeftParent();
  });
});
