/**
 * Right-click action helpers — reusable on any node; scenario wrappers for fixture.
 *
 * ChangeId : 2026-12-11-00-16-14
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Reusable tryRun generics for all rClick actions; not-applicable when missing
 *  - Move Up/Down prove via sibling upper+lower before/after (calculated expect)
 *  - Indent Right/Left on User Story under Group (not Mind Map / Ideas)
 *  - openSession: loginAndSelectProject then RE ready (blank+storageState was not landing)
 *  - Session page/repo/uniqueData via createReSession (no module-level sharedPage)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const path = require('path');
const { expect } = require('@playwright/test');
const { env } = require('../../shared');
const { runAction, tryRunAction } = require('./repositoryActions');
const { createReSession } = require('./reSession');

const UNIQUE_DATA_PATH = path.join(
  process.cwd(),
  'tests',
  'repository-explorer',
  '.right-click-unique.json',
);

const session = createReSession({
  uniqueDataPath: UNIQUE_DATA_PATH,
  sessionLabel: 'rightClick',
});

/** @type {{ packageName: string, qaNode: string, childZeta: string, childAlpha: string, moveTargetFolder: string }|null} */
let scenario = null;
/** @type {{ packageName: string, groupName: string, usA: string, usB: string }|null} */
let indentScenario = null;
/** Last node selected for right-click actions */
let selectedNode = '';

function kitchenSinkName() {
  return session.uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

function persistUniqueData() {
  session.persistUniqueData();
}

function requireRepo() {
  return session.requireRepo();
}

function requireScenario() {
  if (!scenario) {
    throw new Error(
      'Scenario not ready — call rightClick.prepareRightClickScenario first',
    );
  }
  return scenario;
}

/**
 * @param {{ applicable: boolean, reason?: string }} out
 */
function requireApplicable(out) {
  if (!out.applicable) {
    throw new Error(out.reason || 'Action is not applicable on selected node');
  }
  return out;
}

async function selectTreeNode(nodeName, opts = {}) {
  const pageRepo = requireRepo();
  if (await pageRepo.isTreeNodeVisible(nodeName)) {
    await pageRepo.selectNodeByName(nodeName, 8000, { waitForEditor: false });
  } else {
    await pageRepo.selectNodeViaSearch(nodeName, {
      waitForEditor: false,
      parentName: opts.parentName || scenario?.packageName,
    });
  }
  selectedNode = nodeName;
}

async function ensureNodeUnderParent(name, parentName) {
  const pageRepo = requireRepo();
  await pageRepo.clearTreeSearch().catch(() => {});
  await pageRepo.verifySelectedProject(kitchenSinkName());
  await pageRepo
    .selectNodeByName(parentName, 8000, { waitForEditor: false })
    .catch(() => {});
  await pageRepo.expandTreeNode(parentName).catch(() => {});
  await pageRepo.expandTreeNode('Quality Assurance').catch(() => {});
  if (await pageRepo.isTreeNodeUnderParent(name, parentName)) return true;
  await pageRepo.expandTreeNode(parentName).catch(() => {});
  return pageRepo.isTreeNodeUnderParent(name, parentName);
}

function expectMoveDown(before) {
  if (!before.lower) {
    return {
      applicable: false,
      reason: `Action "Move Down" is not applicable on selected node "${before.node}" (no lower sibling)`,
    };
  }
  return {
    applicable: true,
    expected: {
      upper: before.upper,
      node: before.node,
      lower: before.lower,
      // after down: former lower is above node
      afterUpper: before.lower,
      afterLower: null, // recomputed from order
      orderHint: `swap "${before.node}" with lower "${before.lower}"`,
    },
  };
}

function expectMoveUp(before) {
  if (!before.upper) {
    return {
      applicable: false,
      reason: `Action "Move Up" is not applicable on selected node "${before.node}" (no upper sibling)`,
    };
  }
  return {
    applicable: true,
    expected: {
      upper: before.upper,
      node: before.node,
      lower: before.lower,
      afterUpper: null,
      afterLower: before.upper,
      orderHint: `swap "${before.node}" with upper "${before.upper}"`,
    },
  };
}

const rightClick = {
  async openSession({ browser, baseData }) {
    // Same land path as auth.setup via reSession (cookies → project → RE).
    await session.open({ browser, baseData });
    selectedNode = '';
    scenario = null;
    indentScenario = null;
    return { page: session.page, repo: session.repo };
  },

  async closeSession() {
    await session.close();
    selectedNode = '';
    scenario = null;
    indentScenario = null;
  },

  async recoverUi() {
    await session.recoverUi();
  },

  async failIfScriptError(testInfo) {
    await session.failIfScriptError(testInfo);
  },

  async goToKitchenSink() {
    const pageRepo = requireRepo();
    const name = kitchenSinkName();
    const current = await pageRepo.getSelectedProjectName().catch(() => '');
    if (current !== name) {
      await pageRepo.switchProject(name, { refreshFirst: true });
    }
    selectedNode = '';
    persistUniqueData();
  },

  getScenario() {
    return requireScenario();
  },

  getIndentScenario() {
    if (!indentScenario) {
      throw new Error(
        'Indent scenario not ready — call prepareUserStoryIndentScenario first',
      );
    }
    return indentScenario;
  },

  async selectNode(nodeName, opts = {}) {
    await selectTreeNode(nodeName, opts);
    return nodeName;
  },

  /**
   * Run catalog action if present; else { applicable:false, reason }.
   * @param {string} actionId
   * @param {{ nodeName: string } & Record<string, unknown>} params
   */
  async tryAction(actionId, params) {
    const pageRepo = requireRepo();
    await selectTreeNode(params.nodeName, {
      parentName: params.parentName,
    });
    return tryRunAction(pageRepo, actionId, params);
  },

  /**
   * Same as tryAction but throws the not-applicable reason (fail open).
   */
  async runActionRequired(actionId, params) {
    return requireApplicable(await this.tryAction(actionId, params));
  },

  // --- Generic actions (any node) ---

  async expandTo(nodeName, level = '1X') {
    const idMap = {
      '1X': 'rClick.expand.1X',
      '1': 'rClick.expand.1X',
      '2X': 'rClick.expand.2X',
      '2': 'rClick.expand.2X',
      '3X': 'rClick.expand.3X',
      '3': 'rClick.expand.3X',
      'Expand All': 'rClick.expand.expandAll',
      ExpandAll: 'rClick.expand.expandAll',
    };
    const actionId = idMap[level] || 'rClick.expand.1X';
    return this.runActionRequired(actionId, { nodeName });
  },

  async collapseAll(nodeName) {
    return this.runActionRequired('rClick.expand.collapseAll', { nodeName });
  },

  async refreshChildRecords(nodeName) {
    return this.runActionRequired('rClick.refreshChildRecords', { nodeName });
  },

  async copy(nodeName) {
    return this.runActionRequired('rClick.copy', { nodeName });
  },

  async delete(nodeName, opts = {}) {
    return this.runActionRequired('rClick.delete', {
      nodeName,
      confirm: opts.confirm === true,
    });
  },

  async otherTopic(nodeName, opts = {}) {
    return this.runActionRequired('rClick.otherTopic', {
      nodeName,
      dismiss: opts.dismiss !== false,
    });
  },

  async configurePackage(nodeName) {
    return this.runActionRequired('rClick.configurePackage', {
      nodeName,
      confirm: true,
    });
  },

  async switchProject(nodeName, opts = {}) {
    return this.runActionRequired('rClick.switchProject', {
      nodeName,
      dismiss: opts.dismiss !== false,
    });
  },

  async configureProject(nodeName, opts = {}) {
    return this.runActionRequired('rClick.configureProject', {
      nodeName,
      dismiss: opts.dismiss !== false,
    });
  },

  async reorganiseProject(nodeName, opts = {}) {
    return this.runActionRequired('rClick.reorganiseProject', {
      nodeName,
      dismiss: opts.dismiss !== false,
    });
  },

  async refreshExplorer(nodeName) {
    return this.runActionRequired('rClick.refreshExplorer', { nodeName });
  },

  async searchWithinHierarchy(nodeName, query) {
    const pageRepo = requireRepo();
    await this.runActionRequired('rClick.searchWithinHierarchy', { nodeName });
    const search = pageRepo.page
      .getByPlaceholder(/Search|Name|Title/i)
      .filter({ visible: true })
      .first()
      .or(
        pageRepo.page
          .locator('input[type="text"]')
          .filter({ visible: true })
          .first(),
      );
    await expect(
      search,
      'Expected search field after Search within hierarchy',
    ).toBeVisible({ timeout: 15000 });
    if (query) {
      await search.fill(query);
      await pageRepo.page.keyboard.press('Enter').catch(() => {});
      await pageRepo.waitForMaskToDisappear().catch(() => {});
    }
    return { applicable: true };
  },

  async arrangeAlphabetically(nodeName, opts = {}) {
    const pageRepo = requireRepo();
    await this.runActionRequired('rClick.arrangeAlphabetically', { nodeName });
    await pageRepo.waitForMaskToDisappear();

    const dialog = pageRepo.visibleDialog(/Arrange/i);
    if (await dialog.isVisible().catch(() => false)) {
      const yesBox = dialog
        .getByRole('textbox')
        .filter({ visible: true })
        .first()
        .or(
          dialog.locator('input[type="text"]').filter({ visible: true }).first(),
        );
      if (await yesBox.isVisible().catch(() => false)) {
        await yesBox.fill('Yes');
        await dialog
          .getByRole('button', { name: 'OK', exact: true })
          .filter({ visible: true })
          .first()
          .click({ force: true });
        await pageRepo.waitForMaskToDisappear();
      }
    }

    if (opts.arrangeChildPackages !== false) {
      const childPkgDialog = pageRepo.visibleDialog(
        /child packages|alphabetically/i,
      );
      if (await childPkgDialog.isVisible().catch(() => false)) {
        await childPkgDialog
          .getByRole('button', { name: /^Yes/i })
          .filter({ visible: true })
          .first()
          .click({ force: true });
        await pageRepo.waitForMaskToDisappear();
      }
    }
    return { applicable: true };
  },

  async moveTo(nodeName, opts = {}) {
    const pageRepo = requireRepo();
    await selectTreeNode(nodeName, { parentName: opts.parentName });
    await pageRepo.closeOpenMenus().catch(() => {});
    await pageRepo.openContextMenuOnNode(nodeName);
    try {
      await pageRepo.clickContextMenuHorizontalTool('Move To');
    } catch {
      await pageRepo.closeOpenMenus().catch(() => {});
      const tried = await tryRunAction(pageRepo, 'rClick.moveTo', { nodeName });
      if (!tried.applicable) {
        await pageRepo.runRightClickAction(nodeName, 'Move').catch(() => {});
      }
    }
    const dialog = pageRepo.visibleDialog(/Move/i);
    if (opts.cancel !== false) {
      if (await dialog.isVisible().catch(() => false)) {
        await pageRepo.confirmVisibleDialog({ accept: false });
      }
      await pageRepo.forceCloseAllWindows().catch(() => {});
      await pageRepo.closeOpenMenus().catch(() => {});
    }
    await pageRepo.waitForMaskToDisappear();
    return { applicable: true };
  },

  async dragOnto(nodeName, targetName) {
    const pageRepo = requireRepo();
    await selectTreeNode(nodeName);
    await pageRepo.dragTreeNodeOntoNode(nodeName, targetName);
    return { applicable: true };
  },

  /**
   * Move Down with upper/lower sibling proof. Fail loud if order wrong.
   * @param {string} nodeName
   * @param {{ parentName: string }} opts
   */
  async moveDown(nodeName, opts) {
    const pageRepo = requireRepo();
    const parentName = opts.parentName;
    await pageRepo.expandTreeNode(parentName).catch(() => {});
    await selectTreeNode(nodeName, { parentName });

    const before = await pageRepo.getSiblingTriplet(parentName, nodeName);
    const plan = expectMoveDown(before);
    if (!plan.applicable) {
      throw new Error(plan.reason);
    }

    await this.runActionRequired('rClick.moveDown', { nodeName });
    await pageRepo.waitForMaskToDisappear();
    await pageRepo.expandTreeNode(parentName).catch(() => {});

    await expect
      .poll(
        async () => {
          const after = await pageRepo.getSiblingTriplet(parentName, nodeName);
          // After Move Down: former lower should now be above node.
          return after.upper === before.lower;
        },
        {
          timeout: 20000,
          message:
            `Move Down failed for "${nodeName}" under "${parentName}". ` +
            `Before=${JSON.stringify(before)}. Expected upper after = "${before.lower}".`,
        },
      )
      .toBe(true);

    return { applicable: true, before };
  },

  /**
   * Move Up with upper/lower sibling proof. Fail loud if order wrong.
   * @param {string} nodeName
   * @param {{ parentName: string }} opts
   */
  async moveUp(nodeName, opts) {
    const pageRepo = requireRepo();
    const parentName = opts.parentName;
    await pageRepo.expandTreeNode(parentName).catch(() => {});
    await selectTreeNode(nodeName, { parentName });

    const before = await pageRepo.getSiblingTriplet(parentName, nodeName);
    const plan = expectMoveUp(before);
    if (!plan.applicable) {
      throw new Error(plan.reason);
    }

    await this.runActionRequired('rClick.moveUp', { nodeName });
    await pageRepo.waitForMaskToDisappear();
    await pageRepo.expandTreeNode(parentName).catch(() => {});

    await expect
      .poll(
        async () => {
          const after = await pageRepo.getSiblingTriplet(parentName, nodeName);
          // After Move Up: former upper should now be below node.
          return after.lower === before.upper;
        },
        {
          timeout: 20000,
          message:
            `Move Up failed for "${nodeName}" under "${parentName}". ` +
            `Before=${JSON.stringify(before)}. Expected lower after = "${before.upper}".`,
        },
      )
      .toBe(true);

    return { applicable: true, before };
  },

  /**
   * Right Indent — N becomes child of upper sibling.
   * Hierarchy-capable types only (User Story). Mind Map / Ideas → not applicable.
   * Proof: tree under-parent (primary); Links Children (secondary).
   */
  async indentRight(nodeName, opts) {
    const pageRepo = requireRepo();
    const parentName = opts.parentName;
    await pageRepo.expandTreeNode(parentName).catch(() => {});
    await selectTreeNode(nodeName, { parentName });

    const before = await pageRepo.getSiblingTriplet(parentName, nodeName);
    if (!before.upper) {
      throw new Error(
        `Action "Indent Right" is not applicable on selected node "${nodeName}" (no upper sibling)`,
      );
    }
    const upper = before.upper;
    const nestedBefore = await pageRepo.isTreeNodeUnderParent(
      nodeName,
      upper,
      { expandParent: true },
    );
    if (nestedBefore) {
      throw new Error(
        `Indent Right pre-condition failed: "${nodeName}" is already under "${upper}"`,
      );
    }

    const out = await this.tryAction('rClick.indentRight', { nodeName });
    requireApplicable(out);
    await pageRepo.waitForMaskToDisappear();
    await pageRepo.expandTreeNode(upper).catch(() => {});

    await expect
      .poll(
        async () =>
          pageRepo.isTreeNodeUnderParent(nodeName, upper, {
            expandParent: true,
          }),
        {
          timeout: 25000,
          message:
            `Indent Right failed: expected tree child "${nodeName}" under "${upper}". ` +
            `Before siblings=${JSON.stringify(before)}`,
        },
      )
      .toBe(true);

    return { applicable: true, newParent: upper, before };
  },

  /**
   * Left Indent — N leaves current parent (e.g. nested US → Group, or Group → package).
   * Proof: tree under-parent becomes false (fail loud if still nested).
   */
  async indentLeft(nodeName, opts) {
    const pageRepo = requireRepo();
    const parentName = opts.parentName;
    await pageRepo.expandTreeNode(parentName).catch(() => {});
    const wasChild = await pageRepo.isTreeNodeUnderParent(nodeName, parentName, {
      expandParent: true,
    });
    if (!wasChild) {
      throw new Error(
        `Action "Indent Left" is not applicable on selected node "${nodeName}" ` +
          `(not under parent "${parentName}" in tree)`,
      );
    }

    await selectTreeNode(nodeName, { parentName });
    const out = await this.tryAction('rClick.indentLeft', { nodeName });
    requireApplicable(out);
    await pageRepo.waitForMaskToDisappear();
    await pageRepo.expandTreeNode(parentName).catch(() => {});

    await expect
      .poll(
        async () =>
          !(await pageRepo.isTreeNodeUnderParent(nodeName, parentName, {
            expandParent: true,
          })),
        {
          timeout: 25000,
          message:
            `Indent Left failed: expected "${nodeName}" no longer under "${parentName}" in tree`,
        },
      )
      .toBe(true);

    return { applicable: true, leftParent: parentName };
  },

  // --- Mind Map package scenario (fixture) ---

  async expandPackageTreeForChildren() {
    const pageRepo = requireRepo();
    const { packageName, qaNode } = requireScenario();
    await pageRepo.expandTreeNode(packageName).catch(() => {});
    try {
      await pageRepo.selectNodeViaSearch(qaNode, {
        parentName: packageName,
        waitForEditor: false,
      });
    } catch {
      await pageRepo.expandTreeNode(qaNode).catch(() => {});
    }
    await pageRepo.expandTreeNode(qaNode).catch(() => {});
  },

  async prepareRightClickScenario() {
    const pageRepo = requireRepo();
    await this.goToKitchenSink();

    const suffix = session.uniqueData.rc_suffix || nextSuffix();
    session.uniqueData.rc_suffix = suffix;
    const qaNode = 'Quality Assurance';

    let packageName = session.uniqueData.rc_package_node;
    await pageRepo.verifySelectedProject(kitchenSinkName());

    if (!packageName || !(await pageRepo.isTreeNodeVisible(packageName))) {
      packageName = `Single_ETP_Package_RC_${suffix}`;
      await pageRepo.createSingleRecordPackage(packageName, 'Mind Map');
      session.uniqueData.rc_package_node = packageName;
      persistUniqueData();
    }

    await pageRepo.expandTreeNode(packageName).catch(() => {});

    let childZeta = session.uniqueData.rc_child_zeta;
    if (!childZeta || !(await ensureNodeUnderParent(childZeta, packageName))) {
      childZeta = `RC_Child_Zeta_${suffix}`;
      await pageRepo.createChildRecordUnderPackage(
        packageName,
        childZeta,
        'Group',
      );
      session.uniqueData.rc_child_zeta = childZeta;
      persistUniqueData();
    }
    scenario = {
      packageName,
      qaNode,
      childZeta,
      childAlpha: session.uniqueData.rc_child_alpha || '',
      moveTargetFolder: session.uniqueData.rc_move_folder || '',
    };

    await this.assertIsChildOfScenarioPackage(childZeta);

    let childAlpha = session.uniqueData.rc_child_alpha;
    if (!childAlpha || !(await ensureNodeUnderParent(childAlpha, packageName))) {
      childAlpha = `RC_Child_Alpha_${suffix}`;
      await pageRepo.createChildRecordUnderPackage(
        packageName,
        childAlpha,
        'Group',
      );
      session.uniqueData.rc_child_alpha = childAlpha;
      persistUniqueData();
    }
    scenario.childAlpha = childAlpha;
    await this.assertIsChildOfScenarioPackage(childAlpha);

    let moveTargetFolder = session.uniqueData.rc_move_folder;
    if (
      !moveTargetFolder ||
      !(await pageRepo.isTreeNodeVisible(moveTargetFolder))
    ) {
      moveTargetFolder = `Folder_RC_MoveTarget_${suffix}`;
      await pageRepo.returnToRepositoryExplorer().catch(() => {});
      await pageRepo.selectNodeByName(kitchenSinkName(), 15000, {
        waitForEditor: false,
      });
      await pageRepo.createNewFolder(moveTargetFolder);
      session.uniqueData.rc_move_folder = moveTargetFolder;
      persistUniqueData();
    }

    scenario = {
      packageName,
      qaNode,
      childZeta,
      childAlpha,
      moveTargetFolder,
    };
    session.uniqueData.rc_package_node = packageName;
    session.uniqueData.rc_child_zeta = childZeta;
    session.uniqueData.rc_child_alpha = childAlpha;
    session.uniqueData.rc_move_folder = moveTargetFolder;
    persistUniqueData();

    await this.expandPackageTreeForChildren();
    await selectTreeNode(packageName);
    return scenario;
  },

  /**
   * Create a named User Story under an already-selected parent (Group / package).
   * Uses New → User Story + name field (hierarchy-capable type).
   */
  async _createUserStoryUnderSelected(name) {
    const pageRepo = requireRepo();
    await pageRepo.selectRecordNewMenuOption('User Story');
    await pageRepo.waitForMaskToDisappear();
    const nameInput = pageRepo.page
      .getByPlaceholder(/Enter a Name for the User Story/i)
      .filter({ visible: true })
      .first()
      .or(
        pageRepo.page
          .getByRole('textbox', { name: /Name/i })
          .filter({ visible: true })
          .first(),
      );
    await nameInput.waitFor({ state: 'visible', timeout: 15000 });
    await nameInput.fill(name);
    // Prefer detail-editor Save (qtip), not unrelated OK buttons.
    const save = pageRepo.page
      .locator('.x-btn[data-qtip*="Save"]')
      .filter({ visible: true })
      .first()
      .or(
        pageRepo.page
          .getByRole('button', { name: 'Save', exact: true })
          .filter({ visible: true })
          .first(),
      );
    await save.click({ force: true });
    await pageRepo.waitForMaskToDisappear();
    await pageRepo.forceCloseAllWindows().catch(() => {});
    await pageRepo.returnToRepositoryExplorer().catch(() => {});
  },

  /**
   * User Story indent fixture (hierarchy supported). Not Mind Map / Ideas.
   * Uses Kitchen-Sink system package "User Stories" + disposable Group + two US.
   */
  async prepareUserStoryIndentScenario() {
    const pageRepo = requireRepo();
    await this.goToKitchenSink();
    const suffix = session.uniqueData.rc_indent_suffix || nextSuffix();
    session.uniqueData.rc_indent_suffix = suffix;

    // System package already supports User Story hierarchy (not a new Mind Map pkg).
    const packageName =
      session.uniqueData.rc_indent_package ||
      session.uniqueData.package_name ||
      'User Stories';
    session.uniqueData.rc_indent_package = packageName;
    await pageRepo.verifySelectedProject(kitchenSinkName());
    await selectTreeNode(packageName);
    await pageRepo.expandTreeNode(packageName).catch(() => {});

    let groupName = session.uniqueData.rc_indent_group;
    if (!groupName || !(await pageRepo.isTreeNodeVisible(groupName))) {
      groupName = `US_Indent_Group_RC_${suffix}`;
      await pageRepo.createChildRecordUnderPackage(
        packageName,
        groupName,
        'Group',
      );
      session.uniqueData.rc_indent_group = groupName;
      persistUniqueData();
    }

    await pageRepo.expandTreeNode(groupName).catch(() => {});
    await selectTreeNode(groupName, { parentName: packageName });

    let usA = session.uniqueData.rc_indent_us_a;
    if (!usA || !(await pageRepo.isTreeNodeVisible(usA))) {
      usA = `US_Indent_A_RC_${suffix}`;
      await selectTreeNode(groupName, { parentName: packageName });
      await this._createUserStoryUnderSelected(usA);
      session.uniqueData.rc_indent_us_a = usA;
      persistUniqueData();
    }

    let usB = session.uniqueData.rc_indent_us_b;
    if (!usB || !(await pageRepo.isTreeNodeVisible(usB))) {
      usB = `US_Indent_B_RC_${suffix}`;
      await selectTreeNode(groupName, { parentName: packageName });
      await this._createUserStoryUnderSelected(usB);
      session.uniqueData.rc_indent_us_b = usB;
      persistUniqueData();
    }

    indentScenario = { packageName, groupName, usA, usB };
    persistUniqueData();
    await pageRepo.expandTreeNode(groupName).catch(() => {});
    await selectTreeNode(usB, { parentName: groupName });
    return indentScenario;
  },

  async selectScenarioPackage() {
    const { packageName } = requireScenario();
    await this.goToKitchenSink();
    await selectTreeNode(packageName);
    return packageName;
  },

  async assertIsChildOfScenarioPackage(childName) {
    const pageRepo = requireRepo();
    const { packageName, qaNode } = requireScenario();
    await pageRepo.clearTreeSearch().catch(() => {});
    await pageRepo.verifySelectedProject(kitchenSinkName());
    await selectTreeNode(packageName);
    await pageRepo.openNonTraceLinksPanel();

    const listedOnPackage = await pageRepo.isChildInNonTraceLinks(childName);
    if (listedOnPackage) return;

    const qaListed = await pageRepo.isChildInNonTraceLinks(qaNode);
    if (qaListed) {
      await pageRepo.selectNodeViaSearch(qaNode, {
        parentName: packageName,
        waitForEditor: false,
      });
      await pageRepo.openNonTraceLinksPanel();
      await expect
        .poll(async () => pageRepo.isChildInNonTraceLinks(childName), {
          timeout: 20000,
          message:
            `Expected "${childName}" in Non-Trace Links Children of "${qaNode}" ` +
            `under package "${packageName}" (project ${kitchenSinkName()})`,
        })
        .toBe(true);
      return;
    }

    throw new Error(
      `Child "${childName}" not in Non-Trace Links Children of package ` +
        `"${packageName}" (nor under its Quality Assurance). Project=${kitchenSinkName()}`,
    );
  },

  async selectScenarioChild(which) {
    const sc = requireScenario();
    const name = which === 'alpha' ? sc.childAlpha : sc.childZeta;
    await this.goToKitchenSink();
    await this.expandPackageTreeForChildren();
    await selectTreeNode(name);
    return name;
  },

  // --- Scenario wrappers (thin) ---

  async expandPackageOneLevelAndAssertChildren() {
    const pageRepo = requireRepo();
    const { packageName, qaNode, childZeta, childAlpha } = requireScenario();
    await this.expandTo(packageName, '1X');
    await pageRepo.waitForMaskToDisappear().catch(() => {});

    await expect
      .poll(async () => pageRepo.getTreeNodeExpandedState(packageName), {
        timeout: 15000,
        message: `Expected package "${packageName}" aria-expanded true after Expand 1X`,
      })
      .toBe('true');

    await expect
      .poll(async () => pageRepo.isTreeNodeVisible(qaNode), {
        timeout: 15000,
        message: `Expected "${qaNode}" visible under package after Expand 1X`,
      })
      .toBe(true);

    await this.expandTo(packageName, 'Expand All');
    await pageRepo.waitForMaskToDisappear().catch(() => {});
    await this.assertIsChildOfScenarioPackage(childZeta);
    await this.assertIsChildOfScenarioPackage(childAlpha);
  },

  async collapsePackageAllAndAssertChildrenHidden() {
    const pageRepo = requireRepo();
    const { packageName, qaNode, childZeta, childAlpha } = requireScenario();
    await pageRepo.clearTreeSearch().catch(() => {});
    await this.collapseAll(packageName);
    await pageRepo.waitForMaskToDisappear().catch(() => {});

    await expect
      .poll(async () => pageRepo.getTreeNodeExpandedState(packageName), {
        timeout: 15000,
        message: `Expected package "${packageName}" collapsed after Collapse All`,
      })
      .not.toBe('true');

    const underCollapsed = { expandParent: false };
    expect(
      await pageRepo.isTreeNodeUnderParent(qaNode, packageName, underCollapsed),
      `Expected "${qaNode}" not under collapsed package "${packageName}"`,
    ).toBe(false);
    expect(
      await pageRepo.isTreeNodeUnderParent(
        childZeta,
        packageName,
        underCollapsed,
      ),
      `Expected "${childZeta}" not under collapsed package "${packageName}"`,
    ).toBe(false);
    expect(
      await pageRepo.isTreeNodeUnderParent(
        childAlpha,
        packageName,
        underCollapsed,
      ),
      `Expected "${childAlpha}" not under collapsed package "${packageName}"`,
    ).toBe(false);
  },

  async refreshPackageAndAssertChildrenStillFindable() {
    const { packageName, childZeta, childAlpha } = requireScenario();
    await this.refreshChildRecords(packageName);
    await this.expandPackageTreeForChildren();
    await this.assertIsChildOfScenarioPackage(childZeta);
    await this.assertIsChildOfScenarioPackage(childAlpha);
  },

  async openConfigurePackageThenDismiss() {
    const pageRepo = requireRepo();
    const { packageName } = requireScenario();
    await selectTreeNode(packageName);
    await pageRepo.runRightClickAction(packageName, 'Configure Package');
    const dialog = pageRepo.visibleDialog(/Configure|Package/i);
    await expect(
      dialog,
      'Expected Configure Package dialog/window visible',
    ).toBeVisible({ timeout: 15000 });
    const exit = dialog
      .getByRole('button', { name: /^(Exit|Cancel|Close)$/i })
      .filter({ visible: true })
      .first();
    if (await exit.isVisible().catch(() => false)) {
      await exit.click({ force: true });
    } else {
      await pageRepo.closeDialog('Exit').catch(() => {});
      await pageRepo.forceCloseAllWindows().catch(() => {});
    }
    await pageRepo.waitForMaskToDisappear().catch(() => {});
    await expect(
      dialog,
      'Expected Configure dialog gone after dismiss',
    ).toBeHidden({ timeout: 15000 });
  },

  async _findConfigurePackageCodeField(pageRepo) {
    const codeField = () =>
      pageRepo.page
        .locator('.x-window')
        .filter({ visible: true })
        .getByRole('textbox', { name: /Package Code/i })
        .filter({ visible: true })
        .first()
        .or(
          pageRepo.page
            .locator('.x-window')
            .filter({ visible: true })
            .getByPlaceholder(/Package Code/i)
            .filter({ visible: true })
            .first(),
        );

    for (let i = 0; i < 14; i++) {
      if (await codeField().isVisible().catch(() => false)) return codeField();

      const dialog = pageRepo.visibleDialog(/Configure|Package|Action Summary/i);
      const save = dialog
        .getByRole('button', { name: /^Save$/i })
        .filter({ visible: true })
        .first();
      const back = dialog
        .getByRole('button', { name: /^Back/i })
        .or(dialog.locator('a.x-btn').filter({ hasText: /Back/i }))
        .filter({ visible: true })
        .first();
      const next = dialog
        .getByRole('button', { name: /^Next/i })
        .or(dialog.locator('a.x-btn').filter({ hasText: /^Next/i }))
        .filter({ visible: true })
        .first();

      if (
        (await save.isVisible().catch(() => false)) &&
        (await back.isVisible().catch(() => false))
      ) {
        await back.click({ force: true });
        await pageRepo.waitForMaskToDisappear().catch(() => {});
        continue;
      }
      if (await next.isVisible().catch(() => false)) {
        await next.click({ force: true });
        await pageRepo.waitForMaskToDisappear().catch(() => {});
        continue;
      }
      break;
    }
    if (await codeField().isVisible().catch(() => false)) return codeField();
    throw new Error(
      'Configure Package wizard: Package Code field not found via Next/Back',
    );
  },

  async _finishConfigureWizard(pageRepo) {
    for (let i = 0; i < 10; i++) {
      const dialog = pageRepo.visibleDialog(/Configure|Package|Action Summary/i);
      const save = dialog
        .getByRole('button', { name: /^(Save|Finish|Create)$/i })
        .filter({ visible: true })
        .first();
      if (await save.isVisible().catch(() => false)) {
        await save.click({ force: true });
        await pageRepo.waitForMaskToDisappear();
        return;
      }
      const next = dialog
        .getByRole('button', { name: /^Next/i })
        .or(dialog.locator('a.x-btn').filter({ hasText: /^Next/i }))
        .filter({ visible: true })
        .first();
      if (await next.isVisible().catch(() => false)) {
        await next.click({ force: true });
        await pageRepo.waitForMaskToDisappear().catch(() => {});
        continue;
      }
      break;
    }
    throw new Error('Configure Package wizard: Save/Finish never appeared');
  },

  async saveConfigurePackageCodeAndReopen() {
    const pageRepo = requireRepo();
    const { packageName } = requireScenario();
    const marker = `RC${Date.now().toString().slice(-8)}`;
    await selectTreeNode(packageName);
    await pageRepo.runRightClickAction(packageName, 'Configure Package');
    await expect(pageRepo.visibleDialog(/Configure|Package/i)).toBeVisible({
      timeout: 15000,
    });

    let code = await this._findConfigurePackageCodeField(pageRepo);
    await code.click();
    await code.fill(marker);
    await this._finishConfigureWizard(pageRepo);
    await pageRepo.forceCloseAllWindows().catch(() => {});

    await selectTreeNode(packageName);
    await pageRepo.runRightClickAction(packageName, 'Configure Package');
    await expect(pageRepo.visibleDialog(/Configure|Package/i)).toBeVisible({
      timeout: 15000,
    });
    code = await this._findConfigurePackageCodeField(pageRepo);
    const value = ((await code.inputValue().catch(() => '')) || '').trim();
    expect(
      value,
      `Expected Package Code "${marker}" after Configure save/reopen; got "${value}"`,
    ).toBe(marker);

    await code.fill('');
    await this._finishConfigureWizard(pageRepo);
    await pageRepo.forceCloseAllWindows().catch(() => {});
  },

  async moveDownUpperChildAndAssertOrder() {
    const { qaNode, childZeta, childAlpha } = requireScenario();
    await this.expandPackageTreeForChildren();
    const pageRepo = requireRepo();
    await pageRepo.expandTreeNode(qaNode).catch(() => {});
    const tZ = await pageRepo.getSiblingTriplet(qaNode, childZeta);
    const tA = await pageRepo.getSiblingTriplet(qaNode, childAlpha);
    let target = childZeta;
    if (tZ.lower) target = childZeta;
    else if (tA.lower) target = childAlpha;
    else {
      throw new Error(
        `Move Down not applicable: neither "${childZeta}" nor "${childAlpha}" has a lower sibling under "${qaNode}". ` +
          `tZ=${JSON.stringify(tZ)} tA=${JSON.stringify(tA)}`,
      );
    }
    await this.moveDown(target, { parentName: qaNode });
  },

  async moveUpLowerChildAndAssertOrder() {
    const { qaNode, childZeta, childAlpha } = requireScenario();
    await this.expandPackageTreeForChildren();
    const pageRepo = requireRepo();
    await pageRepo.expandTreeNode(qaNode).catch(() => {});
    const tZ = await pageRepo.getSiblingTriplet(qaNode, childZeta);
    const tA = await pageRepo.getSiblingTriplet(qaNode, childAlpha);
    let target = childZeta;
    if (tZ.upper) target = childZeta;
    else if (tA.upper) target = childAlpha;
    await this.moveUp(target, { parentName: qaNode });
  },

  async openMoveToThenCancel() {
    const { packageName, childAlpha } = requireScenario();
    await this.expandPackageTreeForChildren();
    await this.moveTo(childAlpha, { cancel: true });
    await this.assertIsChildOfScenarioPackage(childAlpha);
    expect(
      await ensureNodeUnderParent(childAlpha, packageName),
      `Expected "${childAlpha}" still under "${packageName}" after Move To cancel`,
    ).toBe(true);
  },

  async dragPackageOntoFolderAndAssertMoved() {
    const pageRepo = requireRepo();
    const { packageName, moveTargetFolder } = requireScenario();
    await this.goToKitchenSink();
    await pageRepo.ensureCreatedNodeVisible(packageName).catch(() => {});
    await pageRepo.ensureCreatedNodeVisible(moveTargetFolder).catch(() => {});
    await this.dragOnto(packageName, moveTargetFolder);

    await pageRepo.expandTreeNode(moveTargetFolder).catch(() => {});
    await pageRepo.verifySelectedProject(kitchenSinkName());
    await expect
      .poll(
        async () => ensureNodeUnderParent(packageName, moveTargetFolder),
        {
          timeout: 30000,
          message: `Expected package "${packageName}" under folder "${moveTargetFolder}" in ${kitchenSinkName()} after drag-and-drop`,
        },
      )
      .toBe(true);

    const { childAlpha, childZeta } = requireScenario();
    await selectTreeNode(packageName);
    await this.assertIsChildOfScenarioPackage(childAlpha);
    if (session.uniqueData.rc_child_zeta_moved !== 'true') {
      await this.assertIsChildOfScenarioPackage(childZeta);
    }

    session.uniqueData.rc_package_moved_to_folder = moveTargetFolder;
    persistUniqueData();
  },

  async searchWithinPackageForAlphaAndAssertHit() {
    const { packageName, childAlpha } = requireScenario();
    await this.searchWithinHierarchy(packageName, childAlpha);
    const pageRepo = requireRepo();
    await pageRepo.clearTreeSearch().catch(() => {});
    await pageRepo.closeOpenMenus().catch(() => {});
    await pageRepo.forceCloseAllWindows().catch(() => {});
    await this.assertIsChildOfScenarioPackage(childAlpha);
  },

  async arrangePackageAlphabeticallyAndAssertOrder() {
    const pageRepo = requireRepo();
    const { packageName, childAlpha, childZeta } = requireScenario();
    await this.expandPackageTreeForChildren();
    await this.arrangeAlphabetically(packageName);
    await this.expandPackageTreeForChildren();
    await this.assertIsChildOfScenarioPackage(childAlpha);
    await this.assertIsChildOfScenarioPackage(childZeta);

    await selectTreeNode(packageName);
    await pageRepo.openNonTraceLinksPanel();
    await expect
      .poll(
        async () => {
          const kids = await pageRepo.getNonTraceChildrenCaptions();
          const norm = (s) =>
            String(s)
              .toLowerCase()
              .replace(/\s*\[[^\]]+\]\s*$/, '')
              .trim();
          const a = kids.findIndex((k) => norm(k).includes(norm(childAlpha)));
          const z = kids.findIndex((k) => norm(k).includes(norm(childZeta)));
          return a >= 0 && z >= 0 && a < z;
        },
        {
          timeout: 20000,
          message: `Expected Links Children order "${childAlpha}" before "${childZeta}" after Arrange`,
        },
      )
      .toBe(true);
  },

  async indentRightUserStoryAndAssertChildOfAbove() {
    const { groupName, usB } = this.getIndentScenario();
    await this.indentRight(usB, { parentName: groupName });
  },

  async indentLeftUserStoryAndAssertLeftParent() {
    const ind = this.getIndentScenario();
    const pageRepo = requireRepo();
    await pageRepo.expandTreeNode(ind.groupName).catch(() => {});
    await pageRepo.expandTreeNode(ind.usA).catch(() => {});
    const underA = await pageRepo.isTreeNodeUnderParent(ind.usB, ind.usA, {
      expandParent: true,
    });
    if (underA) {
      await this.indentLeft(ind.usB, { parentName: ind.usA });
      return;
    }
    const underGroup = await pageRepo.isTreeNodeUnderParent(
      ind.usB,
      ind.groupName,
      { expandParent: true },
    );
    if (underGroup) {
      await this.indentLeft(ind.usB, { parentName: ind.groupName });
      return;
    }
    throw new Error(
      `Indent Left pre-condition: "${ind.usB}" is neither under "${ind.usA}" nor "${ind.groupName}"`,
    );
  },
};

module.exports = {
  rightClick,
};
