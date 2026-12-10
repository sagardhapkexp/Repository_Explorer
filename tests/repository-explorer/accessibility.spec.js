/**
 * TC-210080 — Verify Info Screen actions on Repository Explorer nodes.
 * Spec shows the test-case flow only; implementation lives in accessibilityActions.
 *
 * ChangeId : 2026-12-10-15-05-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Explicit TC-210080 serial flow (select → verify) with no inline implementation
 *  - Project Group + Component Project (create: true); verifySelectedProject + Switch Project
 *  - Create leaves Kitchen-Sink selected; must Switch Project to Component before verify
 *  - Component project root (not Wiki) + Component record + package node verifies
 *  - Component: project + primary record only (no package More loop)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test, expect, ensureRepositoryExplorerReady } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const {
  accessibility,
} = require('../../helpers/repository-explorer/accessibilityActions');

test.describe.configure({ mode: 'serial' });

test.describe('TC-210080 Verify Info Screen actions on Repository Explorer nodes', () => {
  const baseData = loadTestData();

  test.beforeAll(async ({ browser }) => {
    await accessibility.openSharedSession({ browser, baseData });
  });

  test.afterEach(async ({}, testInfo) => {
    await accessibility.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    await accessibility.closeSharedSession();
  });

  test('Verify Info Screen actions when Project is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectProject();
    await accessibility.verifyInfoScreenActionsWhenProjectIsSelected();
  });

  test('Verify Info Screen actions when Project Group is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectProjectGroup({ create: true });
    await accessibility.verifyInfoScreenActionsWhenProjectGroupIsSelected();
  });

  test('Verify Info Screen actions when Component Project is selected', async () => {
    test.setTimeout(900_000);
    const componentName = await accessibility.selectComponentProject({
      create: true,
    });
    await accessibility.verifySelectedProject(componentName);
    // Project root toolbar + right-click (Publish hard-fail if missing)
    await accessibility.verifyInfoScreenActionsWhenComponentProjectIsSelected();
    // Primary Component record: New / Publish / More + right-click (not project root)
    await accessibility.selectComponentRecord();
    await accessibility.verifyInfoScreenActionsWhenComponentRecordIsSelected();
    // Switch Project back to Kitchen-Sink
    await accessibility.selectProject();
    await accessibility.verifySelectedProject(
      baseData.project_to_select || 'Kitchen-Sink',
    );
  });

  test('Verify Info Screen actions when Mind Map Package is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectOrCreateMindMapPackage();
    await accessibility.verifyInfoScreenActionsWhenMindMapPackageIsSelected();
  });

  test('Verify Info Screen actions when Ideas package is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectIdeasPackage();
    await accessibility.verifyInfoScreenActionsWhenIdeasPackageIsSelected();
  });

  test('Verify Info Screen actions when OneView Document is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectOrCreateOneViewDocument();
    await accessibility.verifyInfoScreenActionsWhenOneViewDocumentIsSelected();
  });

  test('Verify Info Screen actions when Folder is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectOrCreateFolder();
    await accessibility.verifyInfoScreenActionsWhenFolderIsSelected();
  });

  test('Verify Info Screen actions when Group is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectOrCreateGroupUnderMindMapPackage();
    await accessibility.verifyInfoScreenActionsWhenGroupIsSelected();
  });

  test('Verify Info Screen actions when Quality Assurance is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectQualityAssurance();
    await accessibility.verifyInfoScreenActionsWhenQualityAssuranceIsSelected();
  });

  test('Verify Info Screen actions when Defects is selected', async () => {
    test.setTimeout(600_000);
    await accessibility.selectDefects();
    await accessibility.verifyInfoScreenActionsWhenDefectsIsSelected();
  });
});
