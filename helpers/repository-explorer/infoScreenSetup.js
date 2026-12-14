/**
 * Info Screen setup: session, select/create nodes for TC-210080.
 *
 * ChangeId : 2026-12-13-14-45-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split setup/create from infoScreenActions god helper
 *  - selectPrimaryComponentRecord accepts [BLOCK-n] / [COMP-n] / [TYPE-n] level-2
 *  - landOnNewComponentProject: Switch/refresh until tree root matches header
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const path = require('path');
const { expect } = require('@playwright/test');
const { env } = require('../../shared');
const {
  INFO_SCREEN_CONTEXTS,
  resolveNodeName,
} = require('./infoScreenMenus');
const { createReSession } = require('./reSession');
const { selectNode } = require('./selectNode');

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const UNIQUE_DATA_PATH = path.join(
  process.cwd(),
  'tests',
  'repository-explorer',
  '.info-screen-unique.json',
);

const session = createReSession({
  uniqueDataPath: UNIQUE_DATA_PATH,
  sessionLabel: 'infoScreenMenus',
});

function contextById(id) {
  const context = INFO_SCREEN_CONTEXTS.find((c) => c.id === id);
  if (!context) {
    throw new Error(`Unknown Info Screen context id: ${id}`);
  }
  return context;
}

function projectNameOf() {
  return session.uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

/** Component create wizard feature labels (enable only if not already checked). */
const ALL_COMPONENT_FEATURES = [
  'Requirements Management',
  'Business Process Modeling',
  'Use Case Authoring and Modeling',
  'Wireframes',
  'Unified Modeling (UML Diagrams)',
  'System Modeling (SysML Diagrams)',
  'Agile',
  'Quality Assurance - Author Test Cases',
  'Quality Assurance - Test Execution',
  'Configuration Management - Engineering Change Request',
  'AI Files',
];

function persistUniqueData() {
  session.persistUniqueData();
}

/** Create-targets must not reuse captions from a prior run. */
const CREATE_TARGET_KEYS = [
  'project_group_node',
  'component_project_node',
  'component_record_node',
  'component_package_node',
  'package_node',
  'oneview_document_node',
  'folder_node',
  'groups_node',
  'groups_package_node',
];

/** Once per process — ignore prior-run create captions; same-run handoff stays intact. */
let createTargetsClearedForProcess = false;

function clearCreateTargetUniqueDataOnce() {
  if (createTargetsClearedForProcess) return;
  createTargetsClearedForProcess = true;
  for (const key of CREATE_TARGET_KEYS) {
    delete session.uniqueData[key];
  }
  persistUniqueData();
}

/**
 * Header Switch Project → Select a Project dialog (never RE tree search).
 * Also covers the Switch Project TC path.
 */
async function runSwitchProject(projectName) {
  await session.repo.switchProject(projectName, { refreshFirst: true });
}

async function resetToProject(projectName) {
  const current = await session.repo.getSelectedProjectName().catch(() => '');
  if (current === projectName) return;
  await runSwitchProject(projectName);
}

/**
 * Once Component (or any project) is selected in the app header: full browser
 * refresh, re-open RE, Switch Project if header did not restore that project,
 * then require header and tree root names to match before toolbar verification.
 * @param {string} projectName
 */
async function refreshBrowserAndConfirmProject(projectName) {
  // Only refresh after a real project context (header and tree already match).
  await session.repo.verifyHeaderMatchesTreeProject(projectName);
  await session.repo.refreshExplorer();
  await session.repo.verifyHeaderMatchesTreeProject(projectName);
  // Product often focuses Wiki after load — force project root before toolbar checks.
  await ensureComponentProjectRootSelected(projectName);
}

/**
 * Exact-select Component project root and assert Wiki is not the selected tree node.
 * @param {string} projectName
 */
async function ensureComponentProjectRootSelected(projectName) {
  // selectProjectNodeInTree already waits for the project toolbar.
  await session.repo.selectProjectNodeInTree(projectName, 20000);
  if (!(await isCaptionSelected(projectName))) {
    throw new Error(
      `Expected tree selection "${projectName}" (project root), but another node is selected (often Wiki).`,
    );
  }
}

/**
 * Find and select the primary Component record under the project.
 * Catalog projects often use the same caption as the project at aria-level=2
 * (no [COMP-…] suffix). Some trees use "Name [COMP-#####]" or "Name [BLOCK-n]".
 * @param {string} projectName
 * @returns {Promise<string>} selected caption
 */
async function selectPrimaryComponentRecord(projectName) {
  let caption = session.uniqueData.component_record_node;
  let usedLevel2Click = false;

  // Prefer a level-2 row: same name as project, or any [TYPE-n] caption.
  const level2SameName = session.page
    .locator(
      '.x-tree-view [role="row"][aria-level="2"], .tsIntroExplorerTree [role="row"][aria-level="2"]',
    )
    .filter({
      has: session.page.getByRole('gridcell', {
        name: projectName,
        exact: true,
      }),
    })
    .filter({ visible: true })
    .first();

  const level2TypedId = session.page
    .locator(
      '.x-tree-view [role="row"][aria-level="2"], .tsIntroExplorerTree [role="row"][aria-level="2"]',
    )
    .filter({ hasText: /\[(?:COMP|BLOCK|[A-Z]+)-\d+\]/i })
    .filter({ visible: true })
    .first();

  const level2StartsWithProject = session.page
    .locator(
      '.x-tree-view [role="row"][aria-level="2"], .tsIntroExplorerTree [role="row"][aria-level="2"]',
    )
    .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(projectName)}\\b`) })
    .filter({ visible: true })
    .first();

  if (await level2SameName.isVisible().catch(() => false)) {
    caption = projectName;
    await level2SameName.click();
    usedLevel2Click = true;
  } else if (await level2TypedId.isVisible().catch(() => false)) {
    caption = (await level2TypedId.innerText()).replace(/\s+/g, ' ').trim();
    await level2TypedId.click();
    usedLevel2Click = true;
  } else if (await level2StartsWithProject.isVisible().catch(() => false)) {
    caption = (await level2StartsWithProject.innerText())
      .replace(/\s+/g, ' ')
      .trim();
    await level2StartsWithProject.click();
    usedLevel2Click = true;
  } else if (caption && (await session.repo.isTreeNodeVisible(caption))) {
    // selectNodeByName already waits for record/project toolbar.
    await session.repo.selectNodeByName(caption, 20000);
  } else {
    throw new Error(
      `No primary Component record found under project "${projectName}" ` +
        `(expected level-2 "${projectName}", [COMP-…], or [BLOCK-…] node).`,
    );
  }

  session.uniqueData.component_record_node = caption;
  await session.repo.waitForMaskToDisappear().catch(() => {});
  // Level-2 opens Detail Editor — dismiss help tour once if present.
  await session.repo.dismissIntroTourIfPresent();
  // Level-2 click bypasses selectNodeByName — wait hard for either toolbar.
  if (usedLevel2Click) {
    const recordTb = session.repo.recordActionToolbar
      .filter({ visible: true })
      .first();
    const projectTb = session.repo.actionToolbar
      .filter({ visible: true })
      .first();
    await recordTb
      .or(projectTb)
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
  }
  return caption;
}

/**
 * After Configure Package Save: wait for dialog hidden; Exit or X if still open.
 * Never forceCloseAllWindows — that races Ext and leaves Switch Project blocked.
 * @param {import('@playwright/test').Locator} dialog
 */
async function ensureConfigureWizardClosed(dialog) {
  if (!(await dialog.isVisible().catch(() => false))) return;
  const hidden = await dialog
    .waitFor({ state: 'hidden', timeout: 45000 })
    .then(() => true)
    .catch(() => false);
  if (hidden) return;
  const exit = dialog
    .getByRole('button', { name: /^(Exit|Cancel|Close)$/i })
    .filter({ visible: true })
    .first();
  if (await exit.isVisible().catch(() => false)) {
    await exit.click({ force: true });
  } else {
    const x = dialog
      .locator('a.x-tool-close, .x-tool-close')
      .filter({ visible: true })
      .first();
    if (await x.isVisible().catch(() => false)) {
      await x.click();
    } else {
      throw new Error(
        'Configure Package wizard still open after Save — no Exit/X (not force-closing)',
      );
    }
  }
  await session.repo.waitForMaskToDisappear().catch(() => {});
  await expect(dialog).toBeHidden({ timeout: 20000 });
}

/**
 * Ensure project root is the selected tree node (project New toolbar).
 * Header project alone is not enough — a child record leaves the record toolbar up.
 */
async function selectProjectNodeOnly(projectName) {
  if (await isCaptionSelected(projectName)) return;
  if (await isProjectContextActive(projectName)) {
    await session.repo.selectProjectNodeInTree(projectName, 15000);
    return;
  }
  await runSwitchProject(projectName);
}


async function clearTreeSearch() {
  const search = session.repo.page
    .getByPlaceholder(/Search Name\/Title/i)
    .filter({ visible: true })
    .first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('');
    await session.repo.page.keyboard.press('Escape').catch(() => {});
  }
}

async function isCaptionSelected(caption) {
  const selected = session.repo.page
    .locator(
      '.x-tree-view .x-grid-item-selected span.x-tree-node-text, .tsIntroExplorerTree .x-grid-item-selected span.x-tree-node-text',
    )
    .filter({ visible: true });
  const texts = (await selected.allInnerTexts().catch(() => [])).map((t) =>
    t.trim(),
  );
  return texts.includes(caption);
}

/**
 * True when the named project is the active RE context (tree selection or header title).
 * After Component create, header often switches even if tree selection lags.
 */
async function isProjectContextActive(projectName) {
  if (!projectName) return false;
  if (await isCaptionSelected(projectName)) return true;
  if (await session.repo.isTreeNodeVisible(projectName)) {
    // Root project node present in current explorer tree.
    const root = session.page
      .locator('span.x-tree-node-text')
      .getByText(projectName, { exact: true })
      .filter({ visible: true })
      .first();
    if (await root.isVisible().catch(() => false)) {
      // Prefer selecting it in-tree when visible (no Switch Project needed).
      return true;
    }
  }
  const switchLink = session.page
    .getByRole('link', { name: 'Switch Project', exact: true })
    .filter({ visible: true })
    .first();
  if (!(await switchLink.isVisible().catch(() => false))) return false;
  const headerChunk = switchLink.locator('xpath=ancestor::*[contains(@class,"x-box-inner") or contains(@class,"header") or self::div][1]');
  const nearby = await headerChunk.innerText().catch(() => '');
  if (nearby && nearby.includes(projectName)) return true;
  // Fallback: any visible heading/title with exact project name near Switch Project
  const title = session.page
    .getByText(projectName, { exact: true })
    .filter({ visible: true })
    .first();
  return title.isVisible().catch(() => false);
}

async function nodeExists(nodeName) {
  if (!nodeName) return false;
  if (await session.repo.isTreeNodeVisible(nodeName)) return true;
  try {
    return await session.repo.treeSearchHasHit(nodeName);
  } catch {
    await clearTreeSearch().catch(() => {});
    return false;
  }
}

async function selectExistingNode(nodeName, opts = {}) {
  if (await isCaptionSelected(nodeName)) return;
  await selectNode(session.repo, nodeName, {
    allowSearch: true,
    parentName: opts.parentName,
  });
}

/**
 * Always create a new node under Kitchen-Sink, select it, store caption.
 * Selects project root first so New uses .tsIntroActionsToolbar (not record toolbar).
 * @param {string} dataKey
 * @param {() => Promise<string>} createFn
 * @param {{ parentName?: string }} [selectOpts]
 * @returns {Promise<string>}
 */
async function createAndSelectInKitchenSink(dataKey, createFn, selectOpts = {}) {
  const projectName = projectNameOf();
  await resetToProject(projectName);
  await selectProjectNodeOnly(projectName);
  const created = await createFn();
  session.uniqueData[dataKey] = created;
  // create* page helpers already call ensureCreatedNodeVisible / select.
  if (!(await isCaptionSelected(created))) {
    await selectExistingNode(created, selectOpts);
  }
  persistUniqueData();
  return created;
}

/**
 * After Component create: header often switches first while the RE tree still
 * shows the previous project root. Sync tree via refresh/Switch, then select root.
 * @param {string} name
 */
async function landOnNewComponentProject(name) {
  await session.repo.verifySelectedProject(name);
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    const treeRoot = await session.repo.getTreeRootProjectName().catch(() => '');
    if (treeRoot === name) {
      lastErr = null;
      break;
    }
    try {
      if (attempt === 0) {
        await session.repo.refreshExplorer().catch(() => {});
      }
      await session.repo.switchProject(name, { refreshFirst: attempt > 0 });
      lastErr = null;
    } catch (e) {
      lastErr = e;
      await session.repo.page.waitForTimeout(1500);
    }
  }
  const treeRoot = await session.repo.getTreeRootProjectName().catch(() => '');
  if (treeRoot !== name) {
    throw lastErr ||
      new Error(
        `Component Project '${name}' was created but not loaded in Repository Explorer. ` +
          `Header="${await session.repo.getSelectedProjectName().catch(() => '')}", ` +
          `tree root="${treeRoot}". Expected tree root project "${name}"`,
      );
  }
  await session.repo.verifyHeaderMatchesTreeProject(name);
  await ensureComponentProjectRootSelected(name);
}

async function recover() {
  try {
    await session.repo.closeOpenMenus();
  } catch {
    // ignore
  }
  try {
    await session.repo.forceCloseAllWindows();
    await session.repo.waitForMaskToDisappear();
    await session.repo.dismissIntroTourIfPresent();
  } catch {
    // ignore
  }
}


module.exports = {
  session,
  UNIQUE_DATA_PATH,
  contextById,
  projectNameOf,
  nextSuffix,
  ALL_COMPONENT_FEATURES,
  persistUniqueData,
  clearCreateTargetUniqueDataOnce,
  runSwitchProject,
  resetToProject,
  refreshBrowserAndConfirmProject,
  ensureComponentProjectRootSelected,
  selectPrimaryComponentRecord,
  ensureConfigureWizardClosed,
  selectProjectNodeOnly,
  clearTreeSearch,
  isCaptionSelected,
  isProjectContextActive,
  nodeExists,
  selectExistingNode,
  createAndSelectInKitchenSink,
  landOnNewComponentProject,
  recover,
};
