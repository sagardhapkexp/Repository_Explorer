/**
 * TC-aligned accessibility actions for Repository Explorer Info Screen checks.
 * Spec calls select and verify methods only; prepare, menu checks, and asserts live here.
 *
 * ChangeId : 2026-12-10-15-05-00
 * Changed Dt : 10-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Merged setup+runner into TC-named facade (select and verifyInfoScreenActions methods)
 *  - openSharedSession / closeSharedSession hide unique-file and auth wiring
 *  - selectProjectGroup/Component({ create }) + verifyToolbarAction; project nodes tree-only
 *  - switchProject + verifySelectedProject; after Component create always Switch Project
 *  - verifySelectedProject uses system header .tsHeader7 only (beside .tsIntroProjectLink)
 *  - After Component selected: full browser reload, then header+tree name must match
 *  - Reuse Component via trySwitchProject (one search); no 4x search if missing
 *  - After Component create: require list proof; Switch only if tree/header not already Component
 *  - Always re-select Component project root (not Wiki); component_record + package verifies
 *  - Component test skips package More loop; record right-click uses selected level-2 row
 *  - right_click_horizontal_tools reads context-menu toolbar qtips (not vertical items)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const fs = require('fs');
const path = require('path');
const { expect } = require('@playwright/test');
const { env, failIfScriptErrorPresent } = require('../../shared');
const {
  ACCESSIBILITY_CONTEXTS,
  resolveNodeName,
} = require('./accessibilityMenus');
const { AUTH_STATE_PATH } = require('./authState');
const {
  ensureRepositoryExplorerReady,
} = require('./repositoryExplorerReady');

const UNIQUE_DATA_PATH = path.join(
  process.cwd(),
  'tests',
  'repository-explorer',
  '.accessibility-unique.json',
);

/** @type {import('@playwright/test').Page|null} */
let sharedPage = null;
/** @type {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage|null} */
let repo = null;
/** @type {Record<string, string>} */
let uniqueData = {};

function contextById(id) {
  const context = ACCESSIBILITY_CONTEXTS.find((c) => c.id === id);
  if (!context) {
    throw new Error(`Unknown accessibility context id: ${id}`);
  }
  return context;
}

function projectNameOf() {
  return uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

function persistUniqueData() {
  fs.writeFileSync(UNIQUE_DATA_PATH, JSON.stringify(uniqueData, null, 2));
}

/**
 * Header Switch Project → Select a Project dialog (never RE tree search).
 * Also covers the Switch Project TC path.
 */
async function runSwitchProject(projectName) {
  await repo.switchProject(projectName, { refreshFirst: true });
}

async function resetToProject(projectName) {
  const current = await repo.getSelectedProjectName().catch(() => '');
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
  await repo.verifyHeaderMatchesTreeProject(projectName);
  await repo.refreshExplorer();
  await repo.verifyHeaderMatchesTreeProject(projectName);
  // Product often focuses Wiki after load — force project root before toolbar checks.
  await ensureComponentProjectRootSelected(projectName);
}

/**
 * Exact-select Component project root and assert Wiki is not the selected tree node.
 * @param {string} projectName
 */
async function ensureComponentProjectRootSelected(projectName) {
  await repo.selectProjectNodeInTree(projectName, 20000);
  await repo.actionToolbar
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  if (!(await isCaptionSelected(projectName))) {
    throw new Error(
      `Expected tree selection "${projectName}" (project root), but another node is selected (often Wiki).`,
    );
  }
}

/**
 * Find and select the primary Component record under the project.
 * Catalog projects often use the same caption as the project at aria-level=2
 * (no [COMP-…] suffix). Electric Scooter-style trees use "Name [COMP-#####]".
 * @param {string} projectName
 * @returns {Promise<string>} selected caption
 */
async function selectPrimaryComponentRecord(projectName) {
  let caption = uniqueData.component_record_node;

  // Prefer a level-2 row: same name as project, or any [COMP-…] caption.
  const level2SameName = sharedPage
    .locator(
      '.x-tree-view [role="row"][aria-level="2"], .tsIntroExplorerTree [role="row"][aria-level="2"]',
    )
    .filter({
      has: sharedPage.getByRole('gridcell', {
        name: projectName,
        exact: true,
      }),
    })
    .filter({ visible: true })
    .first();

  const level2CompId = sharedPage
    .locator(
      '.x-tree-view [role="row"][aria-level="2"], .tsIntroExplorerTree [role="row"][aria-level="2"]',
    )
    .filter({ hasText: /\[COMP-\d+\]/i })
    .filter({ visible: true })
    .first();

  if (await level2SameName.isVisible().catch(() => false)) {
    caption = projectName;
    await level2SameName.click();
  } else if (await level2CompId.isVisible().catch(() => false)) {
    caption = (await level2CompId.innerText()).replace(/\s+/g, ' ').trim();
    await level2CompId.click();
  } else if (caption && (await repo.isTreeNodeVisible(caption))) {
    await repo.selectNodeByName(caption, 20000);
  } else {
    throw new Error(
      `No primary Component record found under project "${projectName}" (expected level-2 "${projectName}" or [COMP-…] node).`,
    );
  }

  uniqueData.component_record_node = caption;
  await repo.waitForMaskToDisappear().catch(() => {});
  // Catalog Component child may show project or record toolbar (or settle slowly).
  const recordTb = repo.recordActionToolbar.filter({ visible: true }).first();
  const projectTb = repo.actionToolbar.filter({ visible: true }).first();
  await recordTb
    .or(projectTb)
    .first()
    .waitFor({ state: 'visible', timeout: 20000 })
    .catch(() => {});
  return caption;
}

/** If already active, no-op; if visible in tree, click it; else Switch Project. */
async function selectProjectNodeOnly(projectName) {
  if (await isProjectContextActive(projectName)) {
    if (
      (await repo.isTreeNodeVisible(projectName)) &&
      !(await isCaptionSelected(projectName))
    ) {
      await repo.selectProjectNodeInTree(projectName, 15000).catch(() => {});
    }
    return;
  }
  await runSwitchProject(projectName);
}


async function clearTreeSearch() {
  const search = repo.page
    .getByPlaceholder(/Search Name\/Title/i)
    .filter({ visible: true })
    .first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('');
    await repo.page.keyboard.press('Escape').catch(() => {});
  }
}

async function isCaptionSelected(caption) {
  const selected = repo.page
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
  if (await repo.isTreeNodeVisible(projectName)) {
    // Root project node present in current explorer tree.
    const root = sharedPage
      .locator('span.x-tree-node-text')
      .getByText(projectName, { exact: true })
      .filter({ visible: true })
      .first();
    if (await root.isVisible().catch(() => false)) {
      // Prefer selecting it in-tree when visible (no Switch Project needed).
      return true;
    }
  }
  const switchLink = sharedPage
    .getByRole('link', { name: 'Switch Project', exact: true })
    .filter({ visible: true })
    .first();
  if (!(await switchLink.isVisible().catch(() => false))) return false;
  const headerChunk = switchLink.locator('xpath=ancestor::*[contains(@class,"x-box-inner") or contains(@class,"header") or self::div][1]');
  const nearby = await headerChunk.innerText().catch(() => '');
  if (nearby && nearby.includes(projectName)) return true;
  // Fallback: any visible heading/title with exact project name near Switch Project
  const title = sharedPage
    .getByText(projectName, { exact: true })
    .filter({ visible: true })
    .first();
  return title.isVisible().catch(() => false);
}

async function nodeExists(nodeName) {
  if (!nodeName) return false;
  if (await repo.isTreeNodeVisible(nodeName)) return true;
  try {
    return await repo.treeSearchHasHit(nodeName);
  } catch {
    await clearTreeSearch().catch(() => {});
    return false;
  }
}

/** Project nodes: visible in current tree (Switch Project used when not). */
async function projectNodeExistsInTree(projectName) {
  if (!projectName) return false;
  return repo.isTreeNodeVisible(projectName);
}

async function selectExistingNode(nodeName, opts = {}) {
  if (await isCaptionSelected(nodeName)) return;
  const selectOpts = { waitForEditor: false, parentName: opts.parentName };
  if (await repo.isTreeNodeVisible(nodeName)) {
    await repo.selectNodeByName(nodeName, 8000, selectOpts);
    return;
  }
  await repo.selectNodeViaSearch(nodeName, selectOpts);
}

async function resolveOrCreateCaption(opts) {
  const {
    dataKey,
    candidates = [],
    projectName,
    create,
    selectOpts = {},
  } = opts;

  const tried = [];
  const remembered = uniqueData[dataKey];
  if (remembered) tried.push(remembered);
  for (const c of candidates) {
    if (c && !tried.includes(c)) tried.push(c);
  }

  for (const name of tried) {
    if (await nodeExists(name)) {
      uniqueData[dataKey] = name;
      await selectExistingNode(name, selectOpts);
      return name;
    }
  }

  if (remembered) delete uniqueData[dataKey];

  await resetToProject(projectName);
  const created = await create();
  uniqueData[dataKey] = created;
  await repo
    .ensureCreatedNodeVisible(created, { parentName: selectOpts.parentName })
    .catch(async () => {
      await selectExistingNode(created, selectOpts);
    });
  if (!(await isCaptionSelected(created))) {
    await selectExistingNode(created, selectOpts);
  }
  return created;
}

/**
 * Select by unique key; create only when opts.create === true and node missing.
 * @param {object} opts
 * @param {boolean} [opts.create=false]
 * @param {() => Promise<string>} opts.createFn
 * @param {'tree'|'any'} [opts.selectMode='any'] tree = project nodes (never search)
 */
async function resolveCaption(opts) {
  const {
    dataKey,
    candidates = [],
    projectName,
    create = false,
    createFn,
    selectMode = 'any',
    selectOpts = {},
  } = opts;

  const selectNode =
    selectMode === 'tree'
      ? async (name) => selectProjectNodeOnly(name)
      : async (name) => selectExistingNode(name, selectOpts);

  const tried = [];
  const remembered = uniqueData[dataKey];
  if (remembered) tried.push(remembered);
  for (const c of candidates) {
    if (c && !tried.includes(c)) tried.push(c);
  }

  for (const name of tried) {
    if (selectMode === 'tree') {
      // May be outside current Project Group tree — Switch Project, never RE search.
      try {
        await selectNode(name);
        uniqueData[dataKey] = name;
        return name;
      } catch {
        // try next / create
      }
      continue;
    }
    if (await nodeExists(name)) {
      uniqueData[dataKey] = name;
      await selectNode(name);
      return name;
    }
  }

  if (!create) {
    throw new Error(
      `Node for '${dataKey}' not found` +
        `${remembered ? ` (remembered "${remembered}")` : ''}. ` +
        `Pass { create: true } to create when missing.`,
    );
  }

  if (remembered) delete uniqueData[dataKey];
  // Prefer Kitchen-Sink; if still inside a Project Group, New→Component still works there.
  try {
    await resetToProject(projectName);
  } catch {
    // Stay on current node (e.g. Project Group) if Switch Project fails.
  }
  const created = await createFn();
  uniqueData[dataKey] = created;
  if (selectMode === 'tree') {
    await selectProjectNodeOnly(created);
  } else {
    await repo
      .ensureCreatedNodeVisible(created, { parentName: selectOpts.parentName })
      .catch(async () => {
        await selectExistingNode(created, selectOpts);
      });
    if (!(await isCaptionSelected(created))) {
      await selectExistingNode(created, selectOpts);
    }
  }
  return created;
}

async function ensureGroupParentPackage(projectName) {
  const rememberedPkg = uniqueData.package_node;
  const isMindMapCaption =
    rememberedPkg === 'Mind Maps' ||
    (rememberedPkg && /^Single_ETP_Package_/.test(rememberedPkg));
  const candidates = [
    uniqueData.groups_package_node,
    isMindMapCaption ? rememberedPkg : null,
    'Mind Maps',
  ].filter(Boolean);

  for (const name of candidates) {
    if (await nodeExists(name)) {
      uniqueData.groups_package_node = name;
      if (!uniqueData.package_node || !isMindMapCaption) {
        uniqueData.package_node = name;
      }
      return name;
    }
  }

  const created = `Single_ETP_Package_${nextSuffix()}`;
  await resetToProject(projectName);
  await repo.createSingleRecordPackage(created, 'Mind Map');
  uniqueData.package_node = created;
  uniqueData.groups_package_node = created;
  await repo.ensureCreatedNodeVisible(created).catch(() => {});
  return created;
}

async function recover() {
  try {
    await repo.closeOpenMenus();
  } catch {
    // ignore
  }
  try {
    await repo.forceCloseAllWindows();
    await repo.waitForMaskToDisappear();
    await repo.dismissIntroTourIfPresent();
  } catch {
    // ignore
  }
}

function splitVisible(expected, actual) {
  const visible = [];
  const notVisible = [];
  for (const item of expected || []) {
    const { missing } = repo.compareMenuOptions([item], actual);
    if (missing.length) notVisible.push(item);
    else visible.push(item);
  }
  return { visible, notVisible };
}

function findUnexpected(expected, actual) {
  const unexpected = [];
  for (const item of actual || []) {
    const { missing } = repo.compareMenuOptions([item], expected || []);
    if (missing.length) unexpected.push(item);
  }
  return unexpected;
}

async function checkSubmenus(submenus, softExpected) {
  const notVisible = [];
  const warnings = [];
  if (!submenus || typeof submenus !== 'object') {
    return { notVisible, warnings };
  }

  for (const [parentKey, childExpected] of Object.entries(submenus)) {
    if (!childExpected || !childExpected.length) continue;
    const parentCandidates = String(parentKey)
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    let openedParent = '';
    let lastError = null;

    for (const parentLabel of parentCandidates) {
      try {
        await repo.hoverMenuItem(parentLabel);
        openedParent = parentLabel;
        lastError = null;
        break;
      } catch (e) {
        lastError = e;
      }
    }

    if (!openedParent) {
      const detail =
        `Submenu under "${parentCandidates.join(' | ')}" could not be opened. ` +
        `Exact expected children: ${childExpected.join(', ')}. ` +
        `Reason: ${lastError?.message || lastError || 'parent not found'}`;
      if (softExpected) {
        warnings.push(`${detail} softExpected=true so this does not fail.`);
      } else {
        for (const child of childExpected) {
          notVisible.push(`${parentCandidates[0]} → ${child}`);
        }
        warnings.push(detail);
      }
      continue;
    }

    try {
      const subActual = await repo.getVisibleMenuItemNames({
        topMostOnly: true,
      });
      const subSplit = splitVisible(childExpected, subActual);
      if (subSplit.notVisible.length) {
        const detail =
          `Submenu under "${openedParent}" — expected but not visible: ` +
          `${subSplit.notVisible.join(', ')}. ` +
          `Visible in that menu: ${subSplit.visible.join(', ') || '(none)'}. ` +
          `All labels read: ${subActual.join(', ') || '(none)'}.`;
        if (softExpected) {
          warnings.push(
            `${detail} Reason: softExpected=true so this does not fail.`,
          );
        } else {
          for (const child of subSplit.notVisible) {
            notVisible.push(`${openedParent} → ${child}`);
          }
          warnings.push(detail);
        }
      }
    } catch (e) {
      const detail =
        `Submenu under "${openedParent}" could not be read. ` +
        `Exact expected children: ${childExpected.join(', ')}. ` +
        `Reason: ${e.message || e}`;
      if (softExpected) {
        warnings.push(`${detail} softExpected=true so this does not fail.`);
      } else {
        for (const child of childExpected) {
          notVisible.push(`${openedParent} → ${child}`);
        }
        warnings.push(detail);
      }
    }
  }

  return { notVisible, warnings };
}

async function runOneCheck(check, nodeName = '') {
  const { id, surface, trigger, expected, submenus, softExpected } = check;
  const warnings = [];
  const triggerLabel = trigger?.text || trigger?.qtip || 'trigger';

  if (surface === 'contextMenu') {
    if (!nodeName) {
      return {
        id,
        visible: [],
        notVisible: expected || [],
        unexpected: [],
        warnings: [
          `Context menu could not run: no tree node name was provided.`,
        ],
        failed: true,
      };
    }
    await repo.closeOpenMenus();
    await repo.openContextMenuOnNode(nodeName);
    const actual =
      id === 'right_click_horizontal_tools'
        ? await repo.getVisibleContextMenuHorizontalToolNames()
        : await repo.getVisibleMenuItemNames();
    const split = splitVisible(expected || [], actual);
    const unexpected = findUnexpected(expected || [], actual);
    if (unexpected.length) {
      warnings.push(
        id === 'right_click_horizontal_tools'
          ? `Unexpected horizontal-tool options (present but not in expected): ${unexpected.join(', ')}`
          : `Unexpected context-menu options (present but not in expected): ${unexpected.join(', ')}`,
      );
    }

    const subResult =
      id === 'right_click_horizontal_tools'
        ? { notVisible: [], warnings: [] }
        : await checkSubmenus(submenus, softExpected);
    warnings.push(...subResult.warnings);
    const notVisible = [...split.notVisible, ...subResult.notVisible];

    await repo.closeOpenMenus();
    return {
      id,
      visible: split.visible,
      notVisible,
      unexpected,
      warnings,
      failed: notVisible.length > 0 && !softExpected,
    };
  }

  const triggerLocator = repo.getTrigger(surface, trigger || {});
  const triggerVisible = await triggerLocator.isVisible().catch(() => false);

  if (expected === null || expected === undefined) {
    if (!triggerVisible) {
      if (softExpected) {
        warnings.push(
          `Trigger not visible on ${surface}. ` +
            `Exact trigger looked for: "${triggerLabel}". ` +
            `Reason: softExpected=true so this does not fail the check.`,
        );
        return {
          id,
          triggerOnly: true,
          visible: [],
          notVisible: [],
          unexpected: [],
          warnings,
          failed: false,
        };
      }
      return {
        id,
        triggerOnly: true,
        visible: [],
        notVisible: [triggerLabel],
        unexpected: [],
        warnings: [
          `Trigger not visible on ${surface}. ` +
            `Exact trigger looked for: "${triggerLabel}".`,
        ],
        failed: true,
      };
    }
    return {
      id,
      triggerOnly: true,
      visible: [triggerLabel],
      notVisible: [],
      unexpected: [],
      warnings,
      failed: false,
    };
  }

  if (!triggerVisible) {
    const msg =
      `Trigger not visible on ${surface}. ` +
      `Exact trigger looked for: "${triggerLabel}".`;
    if (softExpected) {
      warnings.push(`${msg} Reason: softExpected=true so this does not fail.`);
      return {
        id,
        visible: [],
        notVisible: [],
        unexpected: [],
        warnings,
        failed: false,
      };
    }
    return {
      id,
      visible: [],
      notVisible: expected,
      unexpected: [],
      warnings: [msg],
      failed: true,
    };
  }

  let actual = [];
  try {
    await repo.openMenu(triggerLocator);
    actual = await repo.getVisibleMenuItemNames();
  } catch (e) {
    await repo.closeOpenMenus().catch(() => {});
    return {
      id,
      visible: [],
      notVisible: expected,
      unexpected: [],
      warnings: [
        `Menu for trigger "${triggerLabel}" did not open. ` +
          `Exact expected options: ${expected.join(', ')}. ` +
          `Reason: ${e.message || e}`,
      ],
      failed: !softExpected,
    };
  }
  const split = splitVisible(expected, actual);
  const unexpected = findUnexpected(expected, actual);
  if (unexpected.length) {
    warnings.push(
      `Unexpected options (present but not in expected): ` +
        `${unexpected.join(', ')}`,
    );
  }

  const subResult = await checkSubmenus(submenus, softExpected);
  warnings.push(...subResult.warnings);
  const notVisible = [...split.notVisible, ...subResult.notVisible];

  await repo.closeOpenMenus();

  return {
    id,
    visible: split.visible,
    notVisible,
    unexpected,
    warnings,
    failed: notVisible.length > 0 && !softExpected,
  };
}

async function ensureAccessibilityNode(context) {
  const warnings = [];
  const nodeName = resolveNodeName(context, uniqueData);
  if (!nodeName) {
    throw new Error(
      `Node name is empty for '${context.id}' ` +
        `(setup must provide uniqueData.${context.node?.nameKey}).`,
    );
  }

  if (context.node?.nameKey === 'project_to_select') {
    if (!(await isCaptionSelected(nodeName))) {
      await selectProjectNodeOnly(nodeName);
    }
    return { nodeName, warnings };
  }

  if (context.id === 'component_project') {
    // Always re-select project root — Wiki may be focused after Switch/refresh.
    await ensureComponentProjectRootSelected(nodeName);
    return { nodeName, warnings };
  }

  if (context.id === 'component_record') {
    await selectPrimaryComponentRecord(nodeName);
    return { nodeName: uniqueData.component_record_node || nodeName, warnings };
  }

  if (context.id === 'component_package') {
    await selectExistingNode(nodeName);
    return { nodeName, warnings };
  }

  try {
    if (context.id === 'project_group') {
      await repo.selectNodeByName(nodeName, 20000, { waitForEditor: false });
    } else {
      await selectExistingNode(nodeName);
    }
  } catch (e) {
    throw new Error(
      `Node "${nodeName}" was not found in the tree for '${context.id}'. ` +
        `Reason: ${e.message || e}`,
    );
  }

  return { nodeName, warnings };
}

async function runAccessibilityContext(context) {
  const checkResults = [];
  const warnings = [];
  let nodeName = '';

  if (context.node) {
    try {
      const ensured = await ensureAccessibilityNode(context);
      nodeName = ensured.nodeName;
      warnings.push(...ensured.warnings);
    } catch (e) {
      return {
        failures: [
          `${context.id}: could not select/create node. Reason: ${e.message || e}`,
        ],
        checkResults: [],
        warnings,
      };
    }

    if (context.node.reviewTypeHint) {
      try {
        await repo.assertNodeType(context.node.reviewTypeHint);
      } catch (e) {
        warnings.push(
          `Node type tip check for "${context.node.reviewTypeHint}" did not match. ` +
            `Reason: ${e.message || e}. ` +
            `This is a WARNING only (Review button qtip may be hidden).`,
        );
      }
    }
  } else {
    const projectName = projectNameOf();
    try {
      await repo.selectProjectNodeInTree(projectName);
      await repo.actionToolbar
        .filter({ visible: true })
        .first()
        .waitFor({ state: 'visible', timeout: 15000 });
    } catch (e) {
      return {
        failures: [
          `${context.id}: project toolbar not visible after selecting ` +
            `"${projectName}". Reason: ${e.message || e}`,
        ],
        checkResults: [],
        warnings,
      };
    }
  }

  for (const check of context.checks || []) {
    try {
      const result = await runOneCheck(check, nodeName);
      checkResults.push(result);
      warnings.push(
        ...(result.warnings || []).map((w) => `${result.id}: ${w}`),
      );
    } catch (e) {
      checkResults.push({
        id: check.id,
        visible: [],
        notVisible: check.expected || [check.trigger?.text || check.id],
        warnings: [`Unexpected error. Reason: ${e.message || e}`],
        failed: true,
      });
      warnings.push(`${check.id}: Unexpected error. Reason: ${e.message || e}`);
      await recover();
    }
    try {
      await repo.closeOpenMenus();
    } catch {
      // ignore
    }
  }

  const failedChecks = checkResults.filter((r) => r.failed);
  const failures = failedChecks.map((r) => {
    const parts = [
      `Check '${r.id}' — Not visible (in expected but missing): ` +
        `${r.notVisible.join(', ') || '(none)'}`,
      `  Visible (in expected and present): ` +
        `${r.visible.join(', ') || '(none)'}`,
    ];
    for (const w of r.warnings || []) {
      parts.push(`  WARNING: ${w}`);
    }
    return parts.join('\n');
  });

  return { failures, checkResults, warnings };
}

function formatReport(contextId, result) {
  const reportLines = [`Accessibility report for '${contextId}'`, ''];

  for (const check of result.checkResults || []) {
    reportLines.push(`Check '${check.id}':`);
    if (check.triggerOnly) {
      reportLines.push(
        `  Visible (expected trigger present): ` +
          `${check.visible.join(', ') || '(none)'}`,
      );
      reportLines.push(
        `  Not visible (expected trigger missing): ` +
          `${check.notVisible.join(', ') || '(none)'}`,
      );
    } else {
      reportLines.push(
        `  Visible (in expected and present): ` +
          `${check.visible.join(', ') || '(none)'}`,
      );
      reportLines.push(
        `  Not visible (in expected but missing): ` +
          `${check.notVisible.join(', ') || '(none)'}`,
      );
      reportLines.push(
        `  Unexpected (present but not in expected): ` +
          `${(check.unexpected || []).join(', ') || '(none)'}`,
      );
    }
    for (const warning of check.warnings || []) {
      reportLines.push(`  WARNING: ${warning}`);
    }
    reportLines.push('');
  }

  if (result.warnings?.length) {
    reportLines.push('Context WARNINGS (exact reason):');
    for (const warning of result.warnings) {
      reportLines.push(`  - ${warning}`);
    }
    reportLines.push('');
  }

  const notVisibleSummary = (result.checkResults || [])
    .filter((c) => c.notVisible?.length)
    .map((c) => `'${c.id}': ${c.notVisible.join(', ')}`);

  if (result.failures.length) {
    reportLines.push(
      `FAILED — expected options not visible: ` +
        `${notVisibleSummary.join(' | ') || '(see checks above)'}`,
    );
  }

  return reportLines.join('\n');
}

async function verifyInfoScreenActions(contextId) {
  const context = contextById(contextId);
  const result = await runAccessibilityContext(context);
  const report = formatReport(contextId, result);
  if (result.failures.length) {
    await recover();
  }
  expect(result.failures, report).toEqual([]);
}

function formatSingleCheck(contextId, result) {
  return [
    `Accessibility check '${result.id}' on '${contextId}'`,
    `  Visible: ${(result.visible || []).join(', ') || '(none)'}`,
    `  Not visible: ${(result.notVisible || []).join(', ') || '(none)'}`,
    ...(result.warnings || []).map((w) => `  WARNING: ${w}`),
  ].join('\n');
}

/** One toolbar/menu check for any context (JSON resolves expected labels). */
async function runVerifyToolbarAction(contextId, checkId) {
  const context = contextById(contextId);
  const check = (context.checks || []).find((c) => c.id === checkId);
  if (!check) {
    throw new Error(`No check '${checkId}' on context '${contextId}'`);
  }
  const { nodeName } = await ensureAccessibilityNode(context);
  const result = await runOneCheck(check, nodeName);
  await repo.closeOpenMenus().catch(() => {});
  expect(result.failed, formatSingleCheck(contextId, result)).toBeFalsy();
}

/**
 * Legacy single project-toolbar check used by e2e phaseSteps.
 */
async function runAccessibilityCheck(repoPage, check) {
  const [checkId, buttonProp, methodName, expectedItems] = check;
  const trigger = repoPage[buttonProp];
  const triggerVisible = trigger
    ? await trigger.isVisible().catch(() => false)
    : false;

  if (!triggerVisible) {
    throw new Error(
      `1 toolbar control not visible: ${buttonProp} ` +
        `(accessibility check '${checkId}').`,
    );
  }

  const fn = repoPage[methodName].bind(repoPage);
  if (expectedItems !== null) {
    await fn(expectedItems);
  } else {
    await fn();
  }
}

const accessibility = {
  async openSharedSession({ browser, baseData }) {
    const projectName =
      baseData.project_to_select || env.projectName || 'Kitchen-Sink';
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATH,
    });
    sharedPage = await context.newPage();
    repo = await ensureRepositoryExplorerReady(sharedPage, baseData);
    uniqueData = fs.existsSync(UNIQUE_DATA_PATH)
      ? {
          ...baseData,
          ...JSON.parse(fs.readFileSync(UNIQUE_DATA_PATH, 'utf8')),
        }
      : { ...baseData, project_to_select: projectName };
    uniqueData.project_to_select = projectName;
    return { page: sharedPage, repo };
  },

  async closeSharedSession() {
    if (uniqueData) persistUniqueData();
    await sharedPage?.context()?.close();
    sharedPage = null;
    repo = null;
  },

  async failIfScriptError(testInfo) {
    if (sharedPage) {
      await failIfScriptErrorPresent(sharedPage, testInfo, {
        allowTimeoutError: true,
      });
    }
  },

  async selectProject() {
    await resetToProject(projectNameOf());
    persistUniqueData();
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
    return repo.getSelectedProjectName();
  },

  /**
   * Assert currently set project via system header only (not dialog / tree).
   * @param {string} expectedName
   */
  async verifySelectedProject(expectedName) {
    await repo.verifySelectedProject(expectedName);
  },

  /**
   * Select Project Group. Pass { create: true } to create when missing.
   * @param {{ create?: boolean }} [opts]
   */
  async selectProjectGroup({ create = false } = {}) {
    await resolveCaption({
      dataKey: 'project_group_node',
      candidates: [],
      projectName: projectNameOf(),
      create,
      createFn: async () => {
        const name = `ProjectGroup_${nextSuffix()}`;
        await repo.createProjectGroup(name);
        return name;
      },
      selectMode: 'any',
    });
    persistUniqueData();
  },

  /**
   * Create Component under the current (normal) project if needed, then
   * ALWAYS Switch Project to that Component (create does NOT change selection).
   * After Component is in the app header: full browser refresh, then require
   * header (.tsHeader7) and tree root to show the same name before continue.
   * Pass { create: true } to create when missing. Never uses RE tree search.
   * @param {{ create?: boolean }} [opts]
   * @returns {Promise<string>} component project name
   */
  async selectComponentProject({ create = false } = {}) {
    const kitchenSink = projectNameOf();
    // header = Kitchen-Sink before create
    await resetToProject(kitchenSink);
    await repo.verifySelectedProject(kitchenSink);

    let name = uniqueData.component_project_node;
    if (create) {
      let reused = false;
      if (name) {
        // One search only — do not refresh/search 4x for a stale remembered name.
        reused = await repo.trySwitchProject(name);
        if (!reused) {
          delete uniqueData.component_project_node;
          persistUniqueData();
          name = null;
        }
      }
      if (!reused) {
        await resetToProject(kitchenSink);
        await repo.verifySelectedProject(kitchenSink);
        const caption = `Component_${nextSuffix()}`;
        const code = `CP_${nextSuffix()}`;
        // Throws if wizard has no success UI or project is missing from Switch list.
        await repo.createComponentCatalogProject(
          caption,
          'Accessibility component project',
          code,
        );
        name = caption;
        uniqueData.component_project_node = name;
        persistUniqueData();
        // Create often already selects the Component in header + tree — check first.
        // Switch Project only when tree/header are not already on the new Component.
        const header = await repo.getSelectedProjectName().catch(() => '');
        const treeRoot = await repo.getTreeRootProjectName().catch(() => '');
        if (header === name && treeRoot === name) {
          await repo.verifyHeaderMatchesTreeProject(name);
        } else if (treeRoot === name) {
          await repo.selectProjectNodeInTree(name).catch(() => {});
          await repo.verifyHeaderMatchesTreeProject(name);
        } else {
          await runSwitchProject(name);
          await repo.verifyHeaderMatchesTreeProject(name);
        }
      } else {
        await ensureComponentProjectRootSelected(name);
      }
    } else {
      if (!name) {
        throw new Error(
          'component_project_node missing. Pass { create: true } to create.',
        );
      }
      await runSwitchProject(name);
      await repo.verifySelectedProject(name);
    }

    // Refresh explorer, then force project root (not Wiki) before callers verify.
    await refreshBrowserAndConfirmProject(name);
    persistUniqueData();
    return name;
  },

  /**
   * Select the primary Component record under the current Component project
   * (caption like "Name [COMP-#####]"). Remembers uniqueData.component_record_node.
   * @returns {Promise<string>}
   */
  async selectComponentRecord() {
    const projectName = uniqueData.component_project_node;
    if (!projectName) {
      throw new Error('component_project_node missing — select Component project first.');
    }
    await ensureComponentProjectRootSelected(projectName);
    const caption = await selectPrimaryComponentRecord(projectName);
    persistUniqueData();
    return caption;
  },

  /**
   * Verify Info Screen on visible package nodes under the Component project.
   * Skips captions that are not in the tree.
   */
  async verifyInfoScreenActionsWhenComponentPackagesAreSelected() {
    const projectName = uniqueData.component_project_node;
    if (!projectName) {
      throw new Error('component_project_node missing — select Component project first.');
    }
    await ensureComponentProjectRootSelected(projectName);

    const candidates = [
      'Components',
      'Ideas',
      'Glossary',
      'Wiki',
      'Defects',
      'Issues',
      'Backlogs',
      'Backlog',
      'Change Requests',
      'Action Items',
      'Actions',
      'Reviews',
      'Review Packages',
      'Requirements Artifacts',
      'System Breakdown Diagrams',
    ];

    const found = [];
    for (const caption of candidates) {
      if (await repo.isTreeNodeVisible(caption)) {
        found.push(caption);
      }
    }
    // Also pick visible [PKG-…] children under the tree.
    const pkgTexts = await sharedPage
      .locator('span.x-tree-node-text')
      .filter({ visible: true })
      .allInnerTexts()
      .catch(() => []);
    for (const raw of pkgTexts) {
      const t = String(raw || '').trim();
      if (/\[PKG-/i.test(t) && !found.includes(t)) found.push(t);
    }

    if (!found.length) {
      throw new Error(
        `No Component package nodes found under "${projectName}" to verify.`,
      );
    }

    for (const caption of found) {
      uniqueData.component_package_node = caption;
      persistUniqueData();
      await verifyInfoScreenActions('component_package');
    }
  },

  async verifyToolbarAction(contextId, checkId) {
    await runVerifyToolbarAction(contextId, checkId);
  },

  async selectOrCreateMindMapPackage() {
    const projectName = projectNameOf();
    const remembered = uniqueData.package_node;
    const isMindMapCaption =
      remembered === 'Mind Maps' ||
      (remembered && /^Single_ETP_Package_/.test(remembered));
    if (remembered && !isMindMapCaption) {
      delete uniqueData.package_node;
    }
    await resolveOrCreateCaption({
      dataKey: 'package_node',
      candidates: ['Mind Maps'],
      projectName,
      create: async () => {
        const caption = `Single_ETP_Package_${nextSuffix()}`;
        await repo.createSingleRecordPackage(caption, 'Mind Map');
        return caption;
      },
    });
    persistUniqueData();
  },

  async selectIdeasPackage() {
    const context = contextById('system_package');
    const name =
      uniqueData.system_package_node ||
      context.node?.defaultName ||
      'Ideas';
    uniqueData.system_package_node = name;
    if (!(await nodeExists(name))) {
      throw new Error(
        `System package "${name}" not found in Repository Explorer (cannot create).`,
      );
    }
    await selectExistingNode(name);
    persistUniqueData();
  },

  async selectOrCreateOneViewDocument() {
    const context = contextById('oneview_document');
    await resolveOrCreateCaption({
      dataKey: 'oneview_document_node',
      candidates: [context.node?.defaultName].filter(Boolean),
      projectName: projectNameOf(),
      create: async () => {
        const caption = `OneView_${nextSuffix()}`;
        await repo.createOneViewDocument(caption);
        return caption;
      },
    });
    persistUniqueData();
  },

  async selectOrCreateFolder() {
    await resolveOrCreateCaption({
      dataKey: 'folder_node',
      candidates: [],
      projectName: projectNameOf(),
      create: async () => {
        const caption = `Folder_${nextSuffix()}`;
        await repo.createNewFolder(caption);
        return caption;
      },
    });
    persistUniqueData();
  },

  async selectOrCreateGroupUnderMindMapPackage() {
    const projectName = projectNameOf();
    const rememberedGroup = uniqueData.groups_node;
    if (rememberedGroup && (await nodeExists(rememberedGroup))) {
      await selectExistingNode(rememberedGroup, {
        parentName: uniqueData.groups_package_node || uniqueData.package_node,
      });
      persistUniqueData();
      return;
    }

    const pkg = await ensureGroupParentPackage(projectName);
    await selectExistingNode(pkg);
    const name = `Group_${nextSuffix()}`;
    await repo.createGroupUnderPackage(pkg, name);
    uniqueData.groups_node = name;
    await repo
      .ensureCreatedNodeVisible(name, { parentName: pkg })
      .catch(async () => {
        await selectExistingNode(name, { parentName: pkg });
      });
    if (!(await isCaptionSelected(name))) {
      await selectExistingNode(name, { parentName: pkg });
    }
    persistUniqueData();
  },

  async selectQualityAssurance() {
    const context = contextById('quality_assurance');
    const nodeName = resolveNodeName(context, uniqueData);
    if (!nodeName) {
      throw new Error(
        `Empty name for quality_assurance (need uniqueData.${context.node?.nameKey})`,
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
    const context = contextById('defects');
    const nodeName = resolveNodeName(context, uniqueData);
    if (!nodeName) {
      throw new Error(
        `Empty name for defects (need uniqueData.${context.node?.nameKey})`,
      );
    }
    if (!(await nodeExists(nodeName))) {
      throw new Error(
        `Node "${nodeName}" for defects not found (cannot create).`,
      );
    }
    await selectExistingNode(nodeName);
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
  accessibility,
  runAccessibilityCheck,
};
