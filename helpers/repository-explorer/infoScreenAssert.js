/**
 * Info Screen menu assert: check menus/triggers for TC-210080.
 *
 * ChangeId : 2026-12-13-14-45-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split menu-assert from infoScreenActions god helper
 *  - formatReport: FAILED lines first so Playwright truncation shows real cause
 *  - isLastSiblingInTree: prefer selected row; match Disp.Id caption suffix
 *  - project_group ensure: tree selectExistingNode (not selectProjectNodeOnly / Switch)
 *  - project_group: header is the group after create; select project root in tree
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { resolveNodeName } = require('./infoScreenMenus');
const {
  session,
  contextById,
  projectNameOf,
  isCaptionSelected,
  selectProjectNodeOnly,
  ensureComponentProjectRootSelected,
  selectPrimaryComponentRecord,
  selectExistingNode,
  recover,
} = require('./infoScreenSetup');

function splitVisible(expected, actual) {
  const visible = [];
  const notVisible = [];
  for (const item of expected || []) {
    const { missing } = session.repo.compareMenuOptions([item], actual);
    if (missing.length) notVisible.push(item);
    else visible.push(item);
  }
  return { visible, notVisible };
}

function findUnexpected(expected, actual) {
  const unexpected = [];
  for (const item of actual || []) {
    const { missing } = session.repo.compareMenuOptions([item], expected || []);
    if (missing.length) unexpected.push(item);
  }
  return unexpected;
}

/**
 * Match bare caption or caption with RE Disp.Id suffix.
 * @param {string} nodeName
 * @returns {RegExp}
 */
function captionMatch(nodeName) {
  const escaped = String(nodeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (/\[[^\]]+\]\s*$/.test(String(nodeName))) {
    return new RegExp(`^${escaped}$`);
  }
  return new RegExp(`^${escaped}(?:\\s*\\[[^\\]]+\\])?$`);
}

/**
 * True when nodeName's tree row has no following sibling at the same aria-level
 * (next row is deeper, a lower level, or end of tree) — Move Down is disabled then.
 * Prefers the currently selected row (Disp.Id suffixes break exact caption match).
 * @param {string} nodeName
 */
async function isLastSiblingInTree(nodeName) {
  const rows = session.page
    .locator(
      '.x-tree-view [role="row"], .tsIntroExplorerTree [role="row"]',
    )
    .filter({ visible: true });
  const count = await rows.count();
  let idx = -1;
  let level = 0;
  const match = captionMatch(nodeName);

  for (let i = 0; i < count; i++) {
    const row = rows.nth(i);
    const selected =
      (await row.getAttribute('aria-selected').catch(() => '')) === 'true' ||
      (await row
        .evaluate((el) => el.classList.contains('x-grid-item-selected'))
        .catch(() => false));
    if (selected) {
      idx = i;
      level = Number(
        (await row.getAttribute('aria-level').catch(() => null)) || 0,
      );
      break;
    }
  }

  if (idx < 0) {
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      const cell = row.getByRole('gridcell', { name: match });
      if (!(await cell.isVisible().catch(() => false))) continue;
      idx = i;
      level = Number(
        (await row.getAttribute('aria-level').catch(() => null)) || 0,
      );
      break;
    }
  }
  if (idx < 0) return false;

  for (let j = idx + 1; j < count; j++) {
    const nextLevel = Number(
      (await rows.nth(j).getAttribute('aria-level').catch(() => null)) || 0,
    );
    if (nextLevel < level) break;
    if (nextLevel === level) return false;
  }
  return true;
}

/** Drop Move Down from expected when the node is last among siblings. */
async function expectedHorizontalToolsForNode(nodeName, expected) {
  const list = [...(expected || [])];
  if (!(await isLastSiblingInTree(nodeName))) {
    return { expected: list, skippedMoveDown: false };
  }
  const filtered = list.filter(
    (item) => session.repo.normalizeMenuLabel(item) !== 'move down',
  );
  return {
    expected: filtered,
    skippedMoveDown: filtered.length !== list.length,
  };
}

/**
 * @param {Record<string, string[]>} submenus
 * @param {boolean} [softExpected]
 * @param {(() => Promise<void>)|null} [reopenParentMenu] reopen New/context menu before each parent (tester reopens if a click dismissed it)
 */
async function checkSubmenus(submenus, softExpected, reopenParentMenu = null) {
  const notVisible = [];
  const warnings = [];
  if (!submenus || typeof submenus !== 'object') {
    return { notVisible, warnings };
  }

  let submenuIndex = 0;
  for (const [parentKey, childExpected] of Object.entries(submenus)) {
    if (!childExpected || !childExpected.length) continue;
    const parentCandidates = String(parentKey)
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    let openedParent = '';
    let lastError = null;

    // Later submenus always reopen. First submenu: try current menu, then reopen once.
    if (submenuIndex > 0 && typeof reopenParentMenu === 'function') {
      try {
        await reopenParentMenu();
      } catch (e) {
        const detail =
          `Could not reopen parent menu before submenu "${parentCandidates.join(' | ')}". ` +
          `Expected children: ${childExpected.join(', ')}. Reason: ${e.message || e}`;
        if (softExpected) {
          warnings.push(`${detail} softExpected=true so this does not fail.`);
        } else {
          notVisible.push(
            `${parentCandidates[0]} submenu did not open (parent menu closed)`,
          );
          warnings.push(detail);
        }
        submenuIndex += 1;
        continue;
      }
    }
    submenuIndex += 1;

    for (const parentLabel of parentCandidates) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await session.repo.hoverMenuItem(parentLabel);
          openedParent = parentLabel;
          lastError = null;
          break;
        } catch (e) {
          lastError = e;
          // Parent menu often auto-closes before the flyout click — reopen and retry.
          if (attempt === 0 && typeof reopenParentMenu === 'function') {
            await reopenParentMenu().catch(() => {});
            continue;
          }
        }
        break;
      }
      if (openedParent) break;
    }

    if (!openedParent) {
      const detail =
        `Submenu under "${parentCandidates.join(' | ')}" did not open. ` +
        `Expected children: ${childExpected.join(', ')}. ` +
        `${lastError?.message || lastError || 'parent not found / flyout missing'}`;
      if (softExpected) {
        warnings.push(`${detail} softExpected=true so this does not fail.`);
      } else {
        notVisible.push(
          `${parentCandidates[0]} submenu did not open — see warning for labels shown`,
        );
        warnings.push(detail);
      }
      continue;
    }

    try {
      const subActual = await session.repo.getVisibleMenuItemNames({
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
    // openContextMenuOnNode already closes open menus first.
    await session.repo.openContextMenuOnNode(nodeName);
    const actual =
      id === 'right_click_horizontal_tools'
        ? await session.repo.getVisibleContextMenuHorizontalToolNames()
        : await session.repo.getVisibleMenuItemNames();

    let expectedForCompare = expected || [];
    if (id === 'right_click_horizontal_tools') {
      const adj = await expectedHorizontalToolsForNode(
        nodeName,
        expectedForCompare,
      );
      expectedForCompare = adj.expected;
      if (adj.skippedMoveDown) {
        warnings.push(
          `Move Down not required — "${nodeName}" is the last sibling in the tree.`,
        );
      }
    }

    const split = splitVisible(expectedForCompare, actual);
    const unexpected = findUnexpected(expectedForCompare, actual);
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
        : await checkSubmenus(submenus, softExpected, async () => {
            await session.repo.closeOpenMenus();
            await session.repo.openContextMenuOnNode(nodeName);
          });
    warnings.push(...subResult.warnings);
    const notVisible = [...split.notVisible, ...subResult.notVisible];

    await session.repo.closeOpenMenus();
    return {
      id,
      visible: split.visible,
      notVisible,
      unexpected,
      warnings,
      failed: notVisible.length > 0 && !softExpected,
    };
  }

  const triggerLocator = session.repo.getTrigger(surface, trigger || {});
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
    await session.repo.openMenu(triggerLocator);
    actual = await session.repo.getVisibleMenuItemNames();
  } catch (e) {
    await session.repo.closeOpenMenus().catch(() => {});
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

  const subResult = await checkSubmenus(submenus, softExpected, async () => {
    await session.repo.openMenu(triggerLocator);
  });
  warnings.push(...subResult.warnings);
  const notVisible = [...split.notVisible, ...subResult.notVisible];

  await session.repo.closeOpenMenus();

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
  const nodeName = resolveNodeName(context, session.uniqueData);
  if (!nodeName) {
    throw new Error(
      `Node name is empty for '${context.id}' ` +
        `(setup must provide session.uniqueData.${context.node?.nameKey}).`,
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
    return { nodeName: session.uniqueData.component_record_node || nodeName, warnings };
  }

  if (context.id === 'component_package') {
    await selectExistingNode(nodeName);
    return { nodeName, warnings };
  }

  if (context.id === 'project_group') {
    // After create, header is already the Project Group — select its project root.
    await selectProjectNodeOnly(nodeName);
    return { nodeName, warnings };
  }

  try {
    await selectExistingNode(nodeName);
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
        await session.repo.assertNodeType(context.node.reviewTypeHint);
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
      // selectProjectNodeInTree already waits for the project toolbar.
      await session.repo.selectProjectNodeInTree(projectName);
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
      await session.repo.closeOpenMenus();
    } catch {
      // ignore
    }
  }

  const failedChecks = checkResults.filter((r) => r.failed);
  const failures = [];
  for (const r of failedChecks) {
    if (r.notVisible?.length) {
      for (const action of r.notVisible) {
        failures.push(formatFailureLine(context.id, r.id, action));
      }
    } else {
      failures.push(
        formatFailureLine(
          context.id,
          r.id,
          r.warnings?.[0] || 'check failed',
        ),
      );
    }
  }
  return { failures, checkResults, warnings };
}

/**
 * @param {string} contextId
 * @param {string} menu
 * @param {string} action
 */
function formatFailureLine(contextId, menu, action) {
  const detail = /submenu did not open \(automation\)/i.test(action)
    ? action
    : `${action} not visible`;
  return `${contextId} — ${menu} — ${detail}`;
}

function formatReport(contextId, result) {
  // FAILED lines first — Playwright truncates long expect messages from the end.
  const reportLines = [`Accessibility report for '${contextId}'`, ''];

  if (result.failures?.length) {
    reportLines.push('FAILED lines:');
    for (const line of result.failures) {
      reportLines.push(`  - ${line}`);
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

  return reportLines.join('\n');
}

/**
 * Run Info Screen checks for one node and hard-fail this test if anything is missing.
 * @param {string} nodeKindId internal INFO_SCREEN_CONTEXTS id (e.g. project, defects)
 */
async function verifyInfoScreenActions(nodeKindId) {
  const context = contextById(nodeKindId);
  const result = await runAccessibilityContext(context);
  const failures = [];
  for (const f of result.failures || []) {
    if (typeof f === 'string' && f.includes(' — ')) {
      failures.push(f);
    } else {
      failures.push(formatFailureLine(nodeKindId, 'setup', String(f)));
    }
  }
  if (failures.length) {
    await recover().catch(() => {});
  }
  expect(failures, formatReport(nodeKindId, result)).toEqual([]);
  return result;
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
  await session.repo.closeOpenMenus().catch(() => {});
  expect(result.failed, formatSingleCheck(contextId, result)).toBeFalsy();
}


module.exports = {
  splitVisible,
  findUnexpected,
  isLastSiblingInTree,
  expectedHorizontalToolsForNode,
  checkSubmenus,
  runOneCheck,
  ensureAccessibilityNode,
  runAccessibilityContext,
  formatFailureLine,
  formatReport,
  verifyInfoScreenActions,
  formatSingleCheck,
  runVerifyToolbarAction,
};
