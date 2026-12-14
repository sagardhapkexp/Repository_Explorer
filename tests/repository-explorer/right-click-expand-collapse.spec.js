/**
 * Right-click Expand/Collapse + search chrome proofs.
 *
 * ChangeId : 2026-12-13-14-10-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split from right-click-actions.spec.js; inline search chrome assert
 *  - Import selectNode for Collapse All pre-select (was ReferenceError)
 *  - Expand To notInDom: scope absence under EC group (not whole Ideas tree)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const path = require('path');
const { expect } = require('@playwright/test');
const { test } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env } = require('../../shared');
const { createReSession } = require('../../helpers/repository-explorer/reSession');

const UNIQUE_DATA_PATH = path.join(
  process.cwd(),
  'tests',
  'repository-explorer',
  '.right-click-unique.json',
);

function projectNameOf(uniqueData) {
  return uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

test.describe.configure({ mode: 'serial' });

const {
  selectNode,
  expandTo,
  collapseAll,
  resetPackageCollapsed,
  assertCaptionsInDocumentOrder,
  expectCaptionInDom,
  expectCaptionNotInDom,
  assertSearchWithinHierarchyHint,
} = require('../../helpers/repository-explorer/rightClick');
const {
  ensureExpandHierarchy,
} = require('../../helpers/repository-explorer/testData/expandHierarchy');

async function assertExplorerSearchVisibleAboveHierarchy(repo) {
  await repo.returnToRepositoryExplorer();
  const search = repo.explorerTreeSearchBox();
  await expect(
    search,
    'Expected Repository Explorer Search Name/Title, Id control visible',
  ).toBeVisible({ timeout: 15000 });
  const tree = repo.page
    .locator(
      '[role="tree"], [role="treegrid"], .x-tree-view, .x-grid-item-container',
    )
    .filter({ visible: true })
    .first();
  await expect(tree, 'Expected records hierarchy tree visible').toBeVisible({
    timeout: 15000,
  });
  const searchBox = await search.boundingBox();
  const treeBox = await tree.boundingBox();
  expect(searchBox, 'Search box bounding box').toBeTruthy();
  expect(treeBox, 'Tree bounding box').toBeTruthy();
  expect(
    searchBox.y + searchBox.height,
    'Expected Search Name/Title, Id above the records hierarchy',
  ).toBeLessThanOrEqual(treeBox.y + 2);
}


test.describe('Right-click Expand/Collapse — multi-level hierarchy', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickExpand',
  });
  /** @type {{ packageName: string, groupName: string, r1: string, r2: string, r3: string }} */
  let fixture;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await session.open({ browser, baseData });
    fixture = await ensureExpandHierarchy({
      repo: session.repo,
      uniqueData: session.uniqueData,
      persist: () => session.persistUniqueData(),
    });
  });

  test.afterEach(async ({}, testInfo) => {
    await session.recoverUi();
    await session.failIfScriptError(testInfo);
  });

  test.afterAll(async () => {
    const repo = session.repo;
    if (repo) {
      const name = projectNameOf(session.uniqueData);
      const current = await repo.getSelectedProjectName().catch(() => '');
      if (current !== name) {
        await repo.switchProject(name, { refreshFirst: true }).catch(() => {});
      }
    }
    await session.close();
  });

  async function expandLevelAndCheck(level) {
    const repo = session.repo;
    const { packageName, groupName, r1, r2, r3 } = fixture;
    const projectName = projectNameOf(session.uniqueData);

    await session.recoverUi().catch(() => {});
    await resetPackageCollapsed(repo, packageName, projectName);
    await expandTo(repo, packageName, level);
    await repo.waitForMaskToDisappear().catch(() => {});

    /** @type {{ inDom: string[], notInDom: string[] }} */
    let expectDom;
    if (level === '1X' || level === '1') {
      expectDom = { inDom: [groupName], notInDom: [r1, r2, r3] };
    } else if (level === '2X' || level === '2') {
      expectDom = { inDom: [groupName, r1], notInDom: [r2, r3] };
    } else if (level === '3X' || level === '3') {
      expectDom = { inDom: [groupName, r1, r2], notInDom: [r3] };
    } else {
      expectDom = { inDom: [groupName, r1, r2, r3], notInDom: [] };
    }

    for (const name of expectDom.inDom) {
      await expectCaptionInDom(repo, name, packageName, level);
    }

    await expect
      .poll(async () => repo.getTreeNodeExpandedState(packageName), {
        timeout: 15000,
        message: `Expected package "${packageName}" aria-expanded true after Expand To ${level}`,
      })
      .toBe('true');

    for (const name of expectDom.notInDom) {
      // Scope to EC group — other Ideas descendants must not poison absence checks.
      await expectCaptionNotInDom(repo, name, packageName, level, {
        underAncestor: groupName,
      });
    }

    await assertCaptionsInDocumentOrder(
      repo,
      [packageName, ...expectDom.inDom],
      packageName,
    );

    if (level === 'Expand All' || level === 'ExpandAll') {
      const chain = [packageName, groupName, r1, r2, r3];
      /** @type {Record<string, number>} */
      const levels = {};
      for (const name of chain) {
        if (!(await repo.isTreeCaptionInDom(name))) {
          await repo.scrollTreeUntilCaption(name, 10000);
        }
        const aria = await repo.getTreeNodeAriaLevel(name);
        expect(aria, `Missing aria-level for "${name}"`).toBeGreaterThan(0);
        levels[name] = aria;
      }
      expect(
        levels[groupName] === levels[packageName] + 1 &&
          levels[r1] === levels[groupName] + 1 &&
          levels[r2] === levels[r1] + 1 &&
          levels[r3] === levels[r2] + 1,
        `aria-level chain failed: ${JSON.stringify(levels)}`,
      ).toBe(true);

      for (const [child, parent] of [
        [groupName, packageName],
        [r1, groupName],
        [r2, r1],
        [r3, r2],
      ]) {
        if (!(await repo.isTreeCaptionInDom(parent))) {
          await repo.scrollTreeUntilCaption(parent, 10000);
        }
        if (!(await repo.isTreeCaptionInDom(child))) {
          await repo.scrollTreeUntilCaption(child, 10000);
        }
        expect(
          await repo.isTreeNodeUnderParent(child, parent, {
            expandParent: false,
          }),
          `Expected "${child}" under "${parent}"`,
        ).toBe(true);
      }
    }
  }

  test('Expand To 1X shows Group only; deeper records not in DOM', async () => {
    test.setTimeout(300_000);
    await expandLevelAndCheck('1X');
  });

  test('Expand To 2X shows through Record1; Record2/3 not in DOM', async () => {
    test.setTimeout(300_000);
    await expandLevelAndCheck('2X');
  });

  test('Expand To 3X shows through Record2; Record3 not in DOM', async () => {
    test.setTimeout(300_000);
    await expandLevelAndCheck('3X');
  });

  test('Expand All shows full L01–L04 chain in document order and aria-level', async () => {
    test.setTimeout(300_000);
    await expandLevelAndCheck('Expand All');
  });

  test('Collapse All unloads L01–L04 from tree DOM under package', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const { packageName, groupName, r1, r2, r3 } = fixture;
    const projectName = projectNameOf(session.uniqueData);

    // Precondition only: Expand All once — do not re-run full Expand All asserts.
    await session.recoverUi().catch(() => {});
    await resetPackageCollapsed(repo, packageName, projectName);
    await expandTo(repo, packageName, 'Expand All');
    await repo.waitForMaskToDisappear().catch(() => {});

    await expect
      .poll(async () => repo.getTreeNodeExpandedState(packageName), {
        timeout: 15000,
        message: `Expected package "${packageName}" expanded before Collapse All`,
      })
      .toBe('true');
    if (!(await repo.isTreeCaptionInDom(r3))) {
      await repo.scrollTreeUntilCaption(r3, 8000);
    }
    await expect
      .poll(async () => repo.isTreeCaptionInDom(r3), {
        timeout: 12000,
        message: `Expected deepest child "${r3}" in tree DOM before Collapse All`,
      })
      .toBe(true);

    await selectNode(repo, packageName, { allowSearch: false });
    await collapseAll(repo, packageName);
    await repo.waitForMaskToDisappear().catch(() => {});

    await expect
      .poll(async () => repo.getTreeNodeExpandedState(packageName), {
        timeout: 15000,
        message: `Expected package "${packageName}" not expanded after Collapse All`,
      })
      .not.toBe('true');

    for (const name of [groupName, r1, r2, r3]) {
      await expect
        .poll(async () => repo.isTreeCaptionInDom(name), {
          timeout: 15000,
          message: `Expected "${name}" absent from tree DOM after Collapse All`,
        })
        .toBe(false);
    }
  });

  test('TC-210422 / TC-281921: Search Name/Title, Id visible above records hierarchy', async () => {
    test.setTimeout(120_000);
    const repo = session.repo;
    await session.recoverUi().catch(() => {});
    await repo.verifySelectedProject(projectNameOf(session.uniqueData));
    await assertExplorerSearchVisibleAboveHierarchy(repo);
  });

  test('TC-281872: package, group, parent record magnifier hint includes Ctrl+Shift+F', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const { packageName, groupName, r1 } = fixture;
    const projectName = projectNameOf(session.uniqueData);

    await session.recoverUi().catch(() => {});
    await resetPackageCollapsed(repo, packageName, projectName);
    await expandTo(repo, packageName, 'Expand All');
    await repo.waitForMaskToDisappear().catch(() => {});

    // Nodes with children (Search within available): package, group, parent record.
    await assertSearchWithinHierarchyHint(repo, packageName);
    await assertSearchWithinHierarchyHint(repo, groupName);
    await assertSearchWithinHierarchyHint(repo, r1);
  });
});
