/**
 * Right-click Indent — User Story hierarchy.
 *
 * ChangeId : 2026-12-13-14-10-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Split from right-click-actions.spec.js
 *  - Indent Right: allowSearch true for virtualized US select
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
  indentRight,
  indentLeft,
} = require('../../helpers/repository-explorer/rightClick');
const {
  ensureIndentScenario,
} = require('../../helpers/repository-explorer/testData/indentScenario');

test.describe('Right-click Indent — User Story hierarchy', () => {
  const baseData = loadTestData();
  const session = createReSession({
    uniqueDataPath: UNIQUE_DATA_PATH,
    sessionLabel: 'rightClickIndent',
  });
  /** @type {{ packageName: string, groupName: string, usA: string, usB: string }} */
  let indent;

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(900_000);
    await session.open({ browser, baseData });
    indent = await ensureIndentScenario({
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
    await session.close();
  });

  test('User Story — Indent Right makes record child of upper sibling', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    const { newParent } = await indentRight(repo, indent.usB, {
      parentName: indent.groupName,
      allowSearch: true,
    });
    await expect
      .poll(
        async () =>
          repo.isTreeNodeUnderParent(indent.usB, newParent, {
            expandParent: true,
          }),
        {
          timeout: 25000,
          message: `Expected "${indent.usB}" under "${newParent}" after Indent Right`,
        },
      )
      .toBe(true);
  });

  test('User Story — Indent Left removes record as child of parent', async () => {
    test.setTimeout(300_000);
    const repo = session.repo;
    await repo.expandTreeNode(indent.groupName).catch(() => {});
    await repo.expandTreeNode(indent.usA).catch(() => {});

    const underA = await repo.isTreeNodeUnderParent(indent.usB, indent.usA, {
      expandParent: true,
    });
    let leftParent;
    if (underA) {
      leftParent = indent.usA;
      await indentLeft(repo, indent.usB, {
        parentName: indent.usA,
        allowSearch: false,
      });
    } else if (
      await repo.isTreeNodeUnderParent(indent.usB, indent.groupName, {
        expandParent: true,
      })
    ) {
      leftParent = indent.groupName;
      await indentLeft(repo, indent.usB, {
        parentName: indent.groupName,
        allowSearch: false,
      });
    } else {
      throw new Error(
        `Indent Left pre-condition: "${indent.usB}" neither under "${indent.usA}" nor "${indent.groupName}"`,
      );
    }

    await expect
      .poll(
        async () =>
          !(await repo.isTreeNodeUnderParent(indent.usB, leftParent, {
            expandParent: true,
          })),
        {
          timeout: 25000,
          message: `Expected "${indent.usB}" no longer under "${leftParent}"`,
        },
      )
      .toBe(true);

    // After Indent Left from under usA, usB should sit under the group again.
    if (leftParent === indent.usA) {
      await expect
        .poll(
          async () =>
            repo.isTreeNodeUnderParent(indent.usB, indent.groupName, {
              expandParent: true,
            }),
          {
            timeout: 25000,
            message: `Expected "${indent.usB}" under "${indent.groupName}" after Indent Left`,
          },
        )
        .toBe(true);
    }
  });
});
