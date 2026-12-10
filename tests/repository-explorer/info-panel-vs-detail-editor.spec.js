
const { test, expect } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env } = require('../../shared');

test.describe('Info Panel vs Detail Editor', () => {
  test('TC-210305: Project shows Info Panel, not Detail Editor', async ({
    repositoryExplorerReady: repo,
  }) => {
    const projectName =
      loadTestData().project_to_select || env.projectName || 'Kitchen-Sink';

    // Project: Info Panel yes, Detail Editor no.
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

    // Contrast on same session: package shows Detail Editor body.
    await repo.selectNodeByName('Ideas');
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    expect(
      await repo.isInfoPanelVisible(),
      'Record Info Panel .tsIntroDetailedEditorActionToolBar must be visible on package',
    ).toBe(true);
    expect(
      await repo.isDetailEditorVisible(),
      'Detail Editor field area must be visible on package',
    ).toBe(true);
  });
});
