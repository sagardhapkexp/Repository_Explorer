/**
 * Accessibility menu checks for Repository Explorer.
 * One shared session: Project verify first, then each next node prepare → verify.
 *
 * ChangeId : 2026-12-10-13-35-00
 * Changed Dt : 10-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Lazy prepare-per-context (no upfront create-all); Project verification runs first
 *  - Create-if-missing via prepareContextNode when remembered/search captions are absent
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 *
 * ChangeId : 2026-12-10-11-15-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Serial shared page; reuse unique packages when they still exist
 *  - If reuse smoke fails, recreate fixtures instead of failing the suite
 *  - Smoke/existence uses treeSearchHasHit (no select); skip duplicate smoke when reused
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const { test, expect, ensureRepositoryExplorerReady } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env, failIfScriptErrorPresent } = require('../../shared');
const {
  ACCESSIBILITY_CONTEXTS,
} = require('../../helpers/repository-explorer/accessibilityMenus');
const {
  runAccessibilityContext,
  recover,
} = require('../../helpers/repository-explorer/accessibilityRunner');
const {
  prepareContextNode,
} = require('../../helpers/repository-explorer/accessibilitySetup');
const { AUTH_STATE_PATH } = require('../../helpers/repository-explorer/authState');
const fs = require('fs');
const path = require('path');

const UNIQUE_DATA_PATH = path.join(__dirname, '.accessibility-unique.json');

test.describe.configure({ mode: 'serial' });

test.describe('Repository Explorer accessibility menus', () => {
  const baseData = loadTestData();
  const projectName =
    baseData.project_to_select || env.projectName || 'Kitchen-Sink';

  /** @type {import('@playwright/test').Page} */
  let sharedPage;
  /** @type {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} */
  let repo;
  /** @type {Record<string, string>} */
  let uniqueData;

  test.beforeAll(async ({ browser }) => {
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
  });

  test.afterEach(async ({}, testInfo) => {
    if (sharedPage) {
      await failIfScriptErrorPresent(sharedPage, testInfo, {
        allowTimeoutError: true,
      });
    }
  });

  test.afterAll(async () => {
    if (uniqueData) {
      fs.writeFileSync(UNIQUE_DATA_PATH, JSON.stringify(uniqueData, null, 2));
    }
    await sharedPage?.context()?.close();
  });

  for (const context of ACCESSIBILITY_CONTEXTS) {
    test(`accessibility: ${context.id}`, async () => {
      test.setTimeout(600_000);

      await prepareContextNode(repo, context, uniqueData);
      fs.writeFileSync(UNIQUE_DATA_PATH, JSON.stringify(uniqueData, null, 2));

      const result = await runAccessibilityContext(repo, context, uniqueData);

      const reportLines = [
        `Accessibility report for '${context.id}'`,
        '',
      ];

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
        await recover(repo);
        reportLines.push(
          `FAILED — expected options not visible: ` +
            `${notVisibleSummary.join(' | ') || '(see checks above)'}`,
        );
      }

      expect(result.failures, reportLines.join('\n')).toEqual([]);
    });
  }
});
