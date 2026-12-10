
/**
 * Run accessibility menu checks and format Visible / Not visible / WARNING results.
 *
 * ChangeId : 2026-12-10-11-20-00
 * Changed Dt : 10-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Select nodes without waiting for package Detail Editor; fail-fast missing submenu parents
 *  - Project context selects via project tree helper when nameKey is project_to_select
 *  - ensureAccessibilityNode skips Search when caption already selected; visible click before Search
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 *
 * ChangeId : 2026-12-09-17-50-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Select nodes by unique setup names only (no createIfMissing / hardcoded Acc_*)
 *  - Right-click submenus hard-fail when missing; report unexpected extras
 * Status : Pending
 * Review Dt :
 */

const { env } = require('../../shared');
const { resolveNodeName } = require('./accessibilityMenus');
const { isCaptionSelected, selectExistingNode } = require('./accessibilitySetup');

/**
 * Best-effort recovery between checks.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
async function recover(repo) {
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

/**
 * @param {string[]} expected
 * @param {string[]} actual
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
function splitVisible(expected, actual, repo) {
  const visible = [];
  const notVisible = [];
  for (const item of expected || []) {
    const { missing } = repo.compareMenuOptions([item], actual);
    if (missing.length) notVisible.push(item);
    else visible.push(item);
  }
  return { visible, notVisible };
}

/**
 * Labels present in the UI but not in the expected list.
 * @param {string[]} expected
 * @param {string[]} actual
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 */
function findUnexpected(expected, actual, repo) {
  const unexpected = [];
  for (const item of actual || []) {
    const { missing } = repo.compareMenuOptions([item], expected || []);
    if (missing.length) unexpected.push(item);
  }
  return unexpected;
}

/**
 * Open each expected submenu and assert child labels.
 * @returns {Promise<{ notVisible: string[], warnings: string[] }>}
 */
async function checkSubmenus(repo, submenus, softExpected) {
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
      const subSplit = splitVisible(childExpected, subActual, repo);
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

/**
 * Format one check result for the assertion message.
 * @param {object} checkResult
 */
function formatCheckResult(checkResult) {
  const lines = [`Check '${checkResult.id}':`];
  if (checkResult.triggerOnly) {
    if (checkResult.notVisible.length) {
      lines.push(
        `  Not visible (expected trigger): ${checkResult.notVisible.join(', ')}`,
      );
    } else {
      lines.push(
        `  Visible (expected trigger): ${checkResult.visible.join(', ')}`,
      );
    }
  } else {
    lines.push(
      `  Visible (in expected and present): ` +
        `${checkResult.visible.join(', ') || '(none)'}`,
    );
    lines.push(
      `  Not visible (in expected but missing): ` +
        `${checkResult.notVisible.join(', ') || '(none)'}`,
    );
  }
  for (const warning of checkResult.warnings || []) {
    lines.push(`  WARNING: ${warning}`);
  }
  return lines.join('\n');
}

/**
 * Run one check definition against an open RE page.
 * @returns {Promise<object>} structured check result
 */
async function runOneCheck(repo, check, nodeName = '') {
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
    const actual = await repo.getVisibleMenuItemNames();
    const split = splitVisible(expected || [], actual, repo);
    const unexpected = findUnexpected(expected || [], actual, repo);
    if (unexpected.length) {
      warnings.push(
        `Unexpected context-menu options (present but not in expected): ` +
          `${unexpected.join(', ')}`,
      );
    }

    const subResult = await checkSubmenus(repo, submenus, softExpected);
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
  const split = splitVisible(expected, actual, repo);
  const unexpected = findUnexpected(expected, actual, repo);
  if (unexpected.length) {
    warnings.push(
      `Unexpected options (present but not in expected): ` +
        `${unexpected.join(', ')}`,
    );
  }

  const subResult = await checkSubmenus(repo, submenus, softExpected);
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

/**
 * Select the node named by unique setup / testData for this context.
 * @returns {Promise<{ nodeName: string, warnings: string[] }>}
 */
async function ensureAccessibilityNode(repo, context, testData = {}) {
  const warnings = [];
  const nodeName = resolveNodeName(context, testData);
  if (!nodeName) {
    throw new Error(
      `Node name is empty for '${context.id}' ` +
        `(setup must provide testData.${context.node?.nameKey}).`,
    );
  }

  if (context.node?.nameKey === 'project_to_select') {
    if (!(await isCaptionSelected(repo, nodeName))) {
      await repo.selectProjectNodeInTree(nodeName);
    }
    return { nodeName, warnings };
  }

  try {
    await selectExistingNode(repo, nodeName);
  } catch (e) {
    throw new Error(
      `Node "${nodeName}" was not found in the tree for '${context.id}'. ` +
        `Reason: ${e.message || e}`,
    );
  }

  return { nodeName, warnings };
}

/**
 * Run all checks for one accessibility context.
 * @returns {Promise<{ failures: string[], checkResults: object[], warnings: string[] }>}
 */
async function runAccessibilityContext(repo, context, testData = {}) {
  const checkResults = [];
  const warnings = [];
  let nodeName = '';

  if (context.node) {
    try {
      const ensured = await ensureAccessibilityNode(repo, context, testData);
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
    const projectName =
      testData.project_to_select || env.projectName || 'Kitchen-Sink';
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
      const result = await runOneCheck(repo, check, nodeName);
      checkResults.push(result);
      warnings.push(...(result.warnings || []).map((w) => `${result.id}: ${w}`));
    } catch (e) {
      checkResults.push({
        id: check.id,
        visible: [],
        notVisible: check.expected || [check.trigger?.text || check.id],
        warnings: [`Unexpected error. Reason: ${e.message || e}`],
        failed: true,
      });
      warnings.push(`${check.id}: Unexpected error. Reason: ${e.message || e}`);
      await recover(repo);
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

/**
 * Legacy single project-toolbar check used by e2e phaseSteps.
 */
async function runAccessibilityCheck(repo, check) {
  const [checkId, buttonProp, methodName, expectedItems] = check;
  const trigger = repo[buttonProp];
  const triggerVisible = trigger
    ? await trigger.isVisible().catch(() => false)
    : false;

  if (!triggerVisible) {
    throw new Error(
      `1 toolbar control not visible: ${buttonProp} ` +
        `(accessibility check '${checkId}').`,
    );
  }

  const fn = repo[methodName].bind(repo);
  if (expectedItems !== null) {
    await fn(expectedItems);
  } else {
    await fn();
  }
}

module.exports = {
  runAccessibilityContext,
  runAccessibilityCheck,
  runOneCheck,
  recover,
  formatCheckResult,
  ensureAccessibilityNode,
};
