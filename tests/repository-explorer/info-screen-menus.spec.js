/**
 * TC-210080 — Info Screen menu/trigger presence per node (not WCAG accessibility).
 * Spec = select/create that node → verify that node only. Shared session; workers=1.
 *
 * ChangeId : 2026-12-12-23-45-00
 * Changed Dt : 12-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Always-new data; Kitchen-Sink block then Project Group → Component
 *  - No create flags / reuse; Component record uses in-memory project from prior test
 *  - Drop serial so one node failure does not skip the rest (tests stay independent)
 *  - Clarify: "accessibility" filename was wrong; this means Info Screen menus (TC-210080), not WCAG
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */

const { test } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const {
  infoScreen,
} = require('../../helpers/repository-explorer/infoScreenActions');

test.describe('TC-210080 Verify Info Screen actions on Repository Explorer nodes', () => {
  const baseData = loadTestData();

  test.beforeAll(async ({ browser }) => {
    await infoScreen.openSharedSession({ browser, baseData });
  });

  test.afterEach(async ({}, testInfo) => {
    await infoScreen.failIfScriptError(testInfo);
    await infoScreen.dismissConfigureDialogIfOpen().catch(() => {});
  });

  test.afterAll(async () => {
    await infoScreen.closeSharedSession();
  });

  test('Project node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectProject();
    await infoScreen.verifyInfoScreenActionsWhenProjectIsSelected();
  });

  test('Ideas package node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectIdeasPackage();
    await infoScreen.verifyInfoScreenActionsWhenIdeasPackageIsSelected();
  });

  test('Mind Map package node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.createAndSelectMindMapPackage();
    await infoScreen.verifyInfoScreenActionsWhenMindMapPackageIsSelected();
  });

  test('OneView Document node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.createAndSelectOneViewDocument();
    await infoScreen.verifyInfoScreenActionsWhenOneViewDocumentIsSelected();
  });

  test('Folder node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.createAndSelectFolder();
    await infoScreen.verifyInfoScreenActionsWhenFolderIsSelected();
  });

  test('Group node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.createAndSelectGroupUnderMindMapPackage();
    await infoScreen.verifyInfoScreenActionsWhenGroupIsSelected();
  });

  test('Quality Assurance node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectQualityAssurance();
    await infoScreen.verifyInfoScreenActionsWhenQualityAssuranceIsSelected();
  });

  test('Defects node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectDefects();
    await infoScreen.verifyInfoScreenActionsWhenDefectsIsSelected();
  });

  test('Project Group node — Info Screen actions', async () => {
    test.setTimeout(600_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectProjectGroup();
    await infoScreen.verifyInfoScreenActionsWhenProjectGroupIsSelected();
  });

  test('Component project node — Info Screen actions', async () => {
    test.setTimeout(900_000);
    await infoScreen.beginNodeTest();
    const componentName = await infoScreen.selectComponentProject();
    await infoScreen.verifySelectedProject(componentName);
    await infoScreen.verifyInfoScreenActionsWhenComponentProjectIsSelected();
  });

  test('Component record node — Info Screen actions', async () => {
    test.setTimeout(900_000);
    await infoScreen.beginNodeTest();
    await infoScreen.selectComponentRecord();
    await infoScreen.verifyInfoScreenActionsWhenComponentRecordIsSelected();
  });
});
