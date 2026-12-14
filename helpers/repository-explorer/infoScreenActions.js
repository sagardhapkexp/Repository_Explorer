/**
 * TC-210080 Info Screen menu actions — public runner (setup + assert).
 *
 * ChangeId : 2026-12-12-23-45-00
 * Changed Dt : 12-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Always-create a11y data; remove reuse/search/optional-create branching
 *  - Split into infoScreenSetup.js + infoScreenAssert.js; this file keeps public infoScreen API
 *  - selectDefects: Review via data-qtip/title (icon-only); land proved by Open Defects List + New
 *  - selectProjectGroup: wait for header after create; no Switch Project dialog
 *  - selectProjectGroup: after Finish expect header = new group (no Switch dialog)
 *  - OneView: create path refreshes then Search Name/Title (see wizardCreates)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { env } = require('../../shared');
const {
  resolveNodeName,
} = require('./infoScreenMenus');
const {
  session,
  contextById,
  projectNameOf,
  nextSuffix,
  ALL_COMPONENT_FEATURES,
  persistUniqueData,
  clearCreateTargetUniqueDataOnce,
  runSwitchProject,
  resetToProject,
  ensureComponentProjectRootSelected,
  selectPrimaryComponentRecord,
  ensureConfigureWizardClosed,
  selectProjectNodeOnly,
  clearTreeSearch,
  isCaptionSelected,
  nodeExists,
  selectExistingNode,
  createAndSelectInKitchenSink,
  landOnNewComponentProject,
} = require('./infoScreenSetup');
const {
  verifyInfoScreenActions,
  runVerifyToolbarAction,
} = require('./infoScreenAssert');

const infoScreen = {
  async openSharedSession({ browser, baseData }) {
    await session.open({ browser, baseData });
    clearCreateTargetUniqueDataOnce();
    return { page: session.page, repo: session.repo };
  },

  async closeSharedSession() {
    await session.close();
  },

  async failIfScriptError(testInfo) {
    await session.failIfScriptError(testInfo);
  },

  /** Start of each independent node test — clear leftover Details/Configure. */
  async beginNodeTest() {
    await this.dismissConfigureDialogIfOpen();
  },

  async selectProject() {
    await resetToProject(projectNameOf());
    persistUniqueData();
  },

  /**
   * Close leftover Configure Package wizard or Project Details dialog.
   * a11y verify often leaves Details (`Name [PRJ-…]`) open — blocks later selects.
   * No forceCloseAllWindows.
   */
  async dismissConfigureDialogIfOpen() {
    const packageWizard = session.repo.visibleDialog(
      /Configure Package|Action Summary/i,
    );
    if (await packageWizard.isVisible().catch(() => false)) {
      await ensureConfigureWizardClosed(packageWizard);
    }
    const details = session.page
      .getByRole('dialog')
      .filter({ visible: true })
      .filter({ hasText: /\[PRJ-|Project Name:/i })
      .first();
    if (!(await details.isVisible().catch(() => false))) return;
    const x = details
      .locator('a.x-tool-close, .x-tool-close')
      .filter({ visible: true })
      .first();
    if (await x.isVisible().catch(() => false)) {
      await x.click();
    } else {
      await session.page.keyboard.press('Escape');
    }
    await session.repo.waitForMaskToDisappear().catch(() => {});
    await expect(details).toBeHidden({ timeout: 20000 });
  },

  /**
   * Switch Project (header link + Select a Project dialog). Never RE tree search.
   * Asserts the selected project name afterward.
   * @param {string} projectName
   */
  async switchProject(projectName) {
    await runSwitchProject(projectName);
    persistUniqueData();
  },

  /** @returns {Promise<string>} */
  async getSelectedProjectName() {
    return session.repo.getSelectedProjectName();
  },

  /**
   * Assert currently set project via system header only (not dialog / tree).
   * @param {string} expectedName
   */
  async verifySelectedProject(expectedName) {
    await session.repo.verifySelectedProject(expectedName);
  },

  /**
   * Always create a new Project Group under Kitchen-Sink.
   * Product switches header to the new group after Finish — select that root
   * (no Switch Project dialog). Info Screen is verified on the group.
   * @returns {Promise<string>}
   */
  async selectProjectGroup() {
    const kitchenSink = projectNameOf();
    await resetToProject(kitchenSink);
    await selectProjectNodeOnly(kitchenSink);
    const name = `ProjectGroup_${nextSuffix()}`;
    await session.repo.createProjectGroup(name);
    session.uniqueData.project_group_node = name;
    await session.repo.verifySelectedProject(name);
    await selectProjectNodeOnly(name);
    persistUniqueData();
    return name;
  },

  /**
   * Always create a new Component under this run's Project Group (current header),
   * then Switch Project to the Component (Component is a real project).
   * @returns {Promise<string>} component project name
   */
  async selectComponentProject() {
    delete session.uniqueData.component_record_node;
    const kitchenSink = projectNameOf();
    const groupName = session.uniqueData.project_group_node;
    if (groupName) {
      const header = await session.repo.getSelectedProjectName().catch(() => '');
      if (header !== groupName) {
        await resetToProject(groupName).catch(async () => {
          await resetToProject(kitchenSink);
          await selectExistingNode(groupName);
        });
      }
      await selectProjectNodeOnly(groupName);
    } else {
      await resetToProject(kitchenSink);
      await selectProjectNodeOnly(kitchenSink);
    }

    const caption = `Component_${nextSuffix()}`;
    const adminName = String(env.displayName || '').trim();
    if (!adminName) {
      throw new Error(
        'TOPTEAM_DISPLAY_NAME is missing in .env — required as Project Administrator for Component create.',
      );
    }
    await session.repo.createComponentProject(
      caption,
      'Block [BLOCK]',
      adminName,
      ALL_COMPONENT_FEATURES,
      'Accessibility component project',
    );
    session.uniqueData.component_project_node = caption;
    persistUniqueData();
    await landOnNewComponentProject(caption);
    persistUniqueData();
    return caption;
  },

  /**
   * Primary Component record (aria-level=2) under this run's Component project.
   * Creates the Component project when missing so the test stays independent.
   * Does not Configure-rename — openContextMenuOnNode keeps level-2 when captions match.
   * @returns {Promise<string>}
   */
  async selectComponentRecord() {
    let projectName = session.uniqueData.component_project_node;
    if (!projectName) {
      projectName = await this.selectComponentProject();
    } else {
      await resetToProject(projectName).catch(async () => {
        await runSwitchProject(projectName);
      });
      await ensureComponentProjectRootSelected(projectName);
    }
    const caption = await selectPrimaryComponentRecord(projectName);
    persistUniqueData();
    return caption;
  },

  async verifyToolbarAction(contextId, checkId) {
    await runVerifyToolbarAction(contextId, checkId);
  },

  /**
   * Create Mind Map via page helper createSingleRecordPackage only, then select it.
   */
  async createAndSelectMindMapPackage() {
    return createAndSelectInKitchenSink('package_node', async () => {
      const caption = `Single_ETP_Package_${nextSuffix()}`;
      await session.repo.createSingleRecordPackage(caption, 'Mind Map');
      return caption;
    });
  },

  /** Navigate to Ideas under Kitchen-Sink (no create). */
  async selectIdeasPackage() {
    const kitchenSink = projectNameOf();
    await resetToProject(kitchenSink);
    await selectProjectNodeOnly(kitchenSink);
    await clearTreeSearch().catch(() => {});
    const context = contextById('system_package');
    const name =
      session.uniqueData.system_package_node ||
      context.node?.defaultName ||
      'Ideas';
    session.uniqueData.system_package_node = name;
    if (!(await nodeExists(name))) {
      throw new Error(
        `System package "${name}" not found in Repository Explorer (cannot create).`,
      );
    }
    await selectExistingNode(name);
    // Record toolbar must be up before New/Review/More menu opens.
    await session.repo.recordActionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
    await session.repo.recordActionToolbar
      .getByRole('button', { name: 'New', exact: true })
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
    persistUniqueData();
  },

  /** Always create a new OneView document under Kitchen-Sink and select it. */
  async createAndSelectOneViewDocument() {
    await createAndSelectInKitchenSink('oneview_document_node', async () => {
      const caption = `OneView_${nextSuffix()}`;
      // createOneViewDocument: Finish → Refresh Explorer → Search Name/Title.
      await session.repo.createOneViewDocument(caption);
      return caption;
    });
  },

  /** Always create a new Folder under Kitchen-Sink and select it. */
  async createAndSelectFolder() {
    await createAndSelectInKitchenSink('folder_node', async () => {
      const caption = `Folder_${nextSuffix()}`;
      await session.repo.createNewFolder(caption);
      return caption;
    });
  },

  /**
   * Always create a new Group under this run's Mind Map package (create package if missing).
   */
  async createAndSelectGroupUnderMindMapPackage() {
    const kitchenSink = projectNameOf();
    await resetToProject(kitchenSink);
    let pkg = session.uniqueData.package_node;
    if (!pkg) {
      await selectProjectNodeOnly(kitchenSink);
      pkg = `Single_ETP_Package_${nextSuffix()}`;
      await session.repo.createSingleRecordPackage(pkg, 'Mind Map');
      session.uniqueData.package_node = pkg;
    }
    session.uniqueData.groups_package_node = pkg;
    await selectExistingNode(pkg);
    const name = `Group_${nextSuffix()}`;
    // createGroupUnderPackage already selects the new group.
    await session.repo.createGroupUnderPackage(pkg, name);
    session.uniqueData.groups_node = name;
    if (!(await isCaptionSelected(name))) {
      await selectExistingNode(name, { parentName: pkg });
    }
    persistUniqueData();
  },

  async selectQualityAssurance() {
    await resetToProject(projectNameOf());
    const context = contextById('quality_assurance');
    const nodeName = resolveNodeName(context, session.uniqueData);
    if (!nodeName) {
      throw new Error(
        `Empty name for quality_assurance (need session.uniqueData.${context.node?.nameKey})`,
      );
    }
    if (!(await nodeExists(nodeName))) {
      throw new Error(
        `Node "${nodeName}" for quality_assurance not found (cannot create).`,
      );
    }
    await selectExistingNode(nodeName);
    persistUniqueData();
  },

  async selectDefects() {
    const kitchenSink = projectNameOf();
    await resetToProject(kitchenSink);
    await selectProjectNodeOnly(kitchenSink);
    await clearTreeSearch().catch(() => {});
    const context = contextById('defects');
    const nodeName = resolveNodeName(context, session.uniqueData);
    if (!nodeName) {
      throw new Error(
        `Empty name for defects (need session.uniqueData.${context.node?.nameKey})`,
      );
    }
    if (!(await nodeExists(nodeName))) {
      throw new Error(
        `Node "${nodeName}" for defects not found under "${kitchenSink}" (cannot create).`,
      );
    }
    await selectExistingNode(nodeName);
    // Prove Info Screen is the Defects system package (not project/QA toolbar).
    const openList = session.repo.recordActionToolbar
      .getByRole('button', { name: /Open Defects List/i })
      .filter({ visible: true })
      .first();
    try {
      await openList.waitFor({ state: 'visible', timeout: 20000 });
    } catch (e) {
      throw new Error(
        `Expected Defects Info Screen (Open Defects List) after selecting "${nodeName}". ` +
          `Reason: ${e.message || e}`,
      );
    }
    const newBtn = session.repo.recordActionToolbar
      .getByRole('button', { name: 'New', exact: true })
      .filter({ visible: true })
      .first();
    await newBtn.waitFor({ state: 'visible', timeout: 15000 });
    // Review is often icon-only (no accessible name) — match qtip/title when present.
    const reviewBtn = session.repo.recordActionToolbar
      .getByRole('button', { name: 'Review', exact: true })
      .or(
        session.repo.recordActionToolbar.locator(
          '.x-btn[data-qtip*="Review"], .x-btn[title*="Review"]',
        ),
      )
      .filter({ visible: true })
      .first();
    if (await reviewBtn.isVisible().catch(() => false)) {
      await reviewBtn.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
    }
    // Open Defects List + New already prove Defects Info Screen land.
    persistUniqueData();
  },

  async verifyInfoScreenActionsWhenProjectIsSelected() {
    await verifyInfoScreenActions('project');
  },

  async verifyInfoScreenActionsWhenProjectGroupIsSelected() {
    await verifyInfoScreenActions('project_group');
  },

  async verifyInfoScreenActionsWhenComponentProjectIsSelected() {
    await verifyInfoScreenActions('component_project');
  },

  async verifyInfoScreenActionsWhenComponentRecordIsSelected() {
    await verifyInfoScreenActions('component_record');
  },

  async verifyInfoScreenActionsWhenMindMapPackageIsSelected() {
    await verifyInfoScreenActions('package');
  },

  async verifyInfoScreenActionsWhenIdeasPackageIsSelected() {
    await verifyInfoScreenActions('system_package');
  },

  async verifyInfoScreenActionsWhenOneViewDocumentIsSelected() {
    await verifyInfoScreenActions('oneview_document');
  },

  async verifyInfoScreenActionsWhenFolderIsSelected() {
    await verifyInfoScreenActions('folder');
  },

  async verifyInfoScreenActionsWhenGroupIsSelected() {
    await verifyInfoScreenActions('groups');
  },

  async verifyInfoScreenActionsWhenQualityAssuranceIsSelected() {
    await verifyInfoScreenActions('quality_assurance');
  },

  async verifyInfoScreenActionsWhenDefectsIsSelected() {
    await verifyInfoScreenActions('defects');
  },
};


module.exports = {
  infoScreen,
};
