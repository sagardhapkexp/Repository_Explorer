/**
 * TC-210305 — Info Panel vs Detail Editor (Project + Project Group + Mind Map package).
 *
 * ChangeId : 2026-12-13-03-10-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Project Group: Info Panel yes, Detail Editor / Package Properties no
 *  - Mind Map package: Package Properties + Record Types Allowed visible (positive proof)
 *  - Ideas kept only as Detail Editor body contrast (not Package Properties proof)
 *  - Project Group: after create wait for header load; no Switch Project dialog
 *  - Project Group: tree-select under Kitchen-Sink; header stays Kitchen-Sink
 *  - Project Group: after Finish header becomes the new group (product-correct)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test, expect } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env } = require('../../shared');

test.describe('Info Panel vs Detail Editor', () => {
  test('TC-210305: Project/Project Group no Detail Editor; Mind Map package shows Package Properties', async ({
    repositoryExplorerReady: repo,
  }) => {
    test.setTimeout(300_000);
    const projectName =
      loadTestData().project_to_select || env.projectName || 'Kitchen-Sink';

    // Project: Info Panel yes, Detail Editor / Package Properties no.
    await repo.selectProjectNodeInTree(projectName);
    await repo.projectInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    expect(
      await repo.isInfoPanelVisible(),
      'Info Panel actions must be visible on Project',
    ).toBe(true);
    expect(
      await repo.projectInfoPanelToolbar.isVisible(),
      'Project Info Panel .tsIntroActionsToolbar must be visible',
    ).toBe(true);
    expect(
      await repo.recordInfoPanelToolbar.isVisible().catch(() => false),
      'Record toolbar .tsIntroDetailedEditorActionToolBar must NOT be visible on Project',
    ).toBe(false);
    expect(
      await repo.isDetailEditorVisible(),
      'Detail Editor .tsIntroDetailedEditorFieldArea must NOT be visible on Project',
    ).toBe(false);
    expect(
      await repo.isPackagePropertiesVisible(),
      'Package Properties must NOT be visible on Project',
    ).toBe(false);
    await expect(repo.newButton).toBeVisible();
    await expect(repo.configureProjectButton).toBeVisible();

    // Project Group: create under Kitchen-Sink; Finish switches header to the new group.
    const groupName = `ProjectGroup_DE_${String(Date.now()).slice(-6)}`;
    await repo.selectProjectNodeInTree(projectName);
    await repo.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
    await repo.createProjectGroup(groupName);
    await repo.verifySelectedProject(groupName);
    await repo.selectProjectNodeInTree(groupName);
    await repo.projectInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    expect(
      await repo.isInfoPanelVisible(),
      'Info Panel must be visible on Project Group',
    ).toBe(true);
    expect(
      await repo.projectInfoPanelToolbar.isVisible(),
      'Project toolbar must be visible on Project Group',
    ).toBe(true);
    expect(
      await repo.isDetailEditorVisible(),
      'Detail Editor must NOT be visible on Project Group',
    ).toBe(false);
    expect(
      await repo.isPackagePropertiesVisible(),
      'Package Properties must NOT be visible on Project Group',
    ).toBe(false);

    // Mind Map package under Kitchen-Sink: Package Properties positive proof.
    const headerNow = await repo.getSelectedProjectName().catch(() => '');
    if (headerNow !== projectName) {
      await repo.switchProject(projectName, { refreshFirst: true });
    }
    await repo.selectProjectNodeInTree(projectName);
    await repo.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    const pkgName = `Single_ETP_Package_PP_${String(Date.now()).slice(-6)}`;
    await repo.createSingleRecordPackage(pkgName, 'Mind Map');
    await repo.ensureCreatedNodeVisible(pkgName).catch(() => {});
    await repo.selectNodeByName(pkgName);
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
    await repo.detailEditorFieldArea
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 })
      .catch(() => {});

    expect(
      await repo.isInfoPanelVisible(),
      'Record Info Panel must be visible on Mind Map package',
    ).toBe(true);
    expect(
      await repo.isDetailEditorVisible(),
      'Detail Editor field area must be visible on Mind Map package',
    ).toBe(true);
    expect(
      await repo.isPackagePropertiesVisible(),
      'Package Properties section must be visible on Mind Map package',
    ).toBe(true);

    const recordTypesAllowed = repo.page
      .getByText(/Record Types Allowed in This Package/i)
      .filter({ visible: true })
      .first();
    await expect(
      recordTypesAllowed,
      'Record Types Allowed in This Package must be visible under Package Properties',
    ).toBeVisible({ timeout: 15000 });

    // Ideas: Detail Editor body contrast only (not Package Properties proof).
    await repo
      .selectNodeByName('Ideas')
      .catch(() => repo.selectNodeViaSearch('Ideas', { waitForEditor: false }));
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    expect(
      await repo.isInfoPanelVisible(),
      'Record Info Panel must be visible on Ideas',
    ).toBe(true);
    expect(
      await repo.isDetailEditorVisible(),
      'Detail Editor field area must be visible on Ideas',
    ).toBe(true);
  });
});
