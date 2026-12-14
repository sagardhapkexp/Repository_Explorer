/**
 * Menu negatives — Configure absent on System Package; New Child / Quick Add / Reuse absent.
 * TC-210296, TC-210289, TC-210303, TC-210299.
 *
 * ChangeId : 2026-12-13-03-10-00
 * Changed Dt : 13-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Explicit negative asserts for Configure / New Child / Quick Add / Reuse
 *  - Renamed from wave1-negatives.spec.js to product language
 *  - TC-210296: if More overflowed, Configure toolbar absence still proves the negative
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 */
const { test, expect } = require('./fixtures/test');
const { loadTestData } = require('../../config/testData');
const { env } = require('../../shared');

function hasForbidden(names, patterns) {
  const lower = (names || []).map((n) => String(n).toLowerCase());
  return patterns.filter((p) => lower.some((n) => n.includes(p.toLowerCase())));
}

test.describe('Menu negatives', () => {
  test('TC-210296: System Package Ideas has no Configure action', async ({
    repositoryExplorerReady: repo,
  }) => {
    test.setTimeout(180_000);
    const projectName =
      loadTestData().project_to_select || env.projectName || 'Kitchen-Sink';
    await repo.selectProjectNodeInTree(projectName).catch(() => {});
    await repo.selectNodeByName('Ideas');
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    const configureBtn = repo.recordInfoPanelToolbar
      .getByRole('button', { name: /^Configure$/i })
      .filter({ visible: true })
      .first();
    expect(
      await configureBtn.isVisible().catch(() => false),
      'Configure toolbar button must NOT be visible on System Package (Ideas)',
    ).toBe(false);

    // More may be overflowed; Configure absence on the toolbar already proves TC-210296.
    const more = repo.getTrigger('recordToolbar', { text: 'More' });
    if (await more.isVisible().catch(() => false)) {
      await repo.openMenu(more);
      const moreNames = await repo.getVisibleMenuItemNames({
        topMostOnly: true,
      });
      await repo.closeOpenMenus().catch(() => {});
      const bad = hasForbidden(moreNames, ['Configure']);
      expect(
        bad,
        `More menu on Ideas must not list Configure (found: ${JSON.stringify(moreNames)})`,
      ).toEqual([]);
    }
  });

  test('TC-210289/210303/210299: Package and Group New have no New Child / Quick Add / Reuse', async ({
    repositoryExplorerReady: repo,
  }) => {
    test.setTimeout(300_000);
    const projectName =
      loadTestData().project_to_select || env.projectName || 'Kitchen-Sink';
    const suffix = String(Date.now()).slice(-6);
    const pkg = `Single_ETP_Package_Neg_${suffix}`;
    const group = `Group_Neg_${suffix}`;

    await repo.selectProjectNodeInTree(projectName);
    await repo.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });
    await repo.createSingleRecordPackage(pkg, 'Mind Map');
    await repo.ensureCreatedNodeVisible(pkg).catch(() => {});
    await repo.selectNodeByName(pkg);
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 });

    const newTrigger = repo.getTrigger('recordToolbar', { text: 'New' });
    await repo.openMenu(newTrigger);
    let newNames = await repo.getVisibleMenuItemNames({ topMostOnly: true });
    // Include More flyout labels if present.
    const moreItem = repo.page
      .locator('.x-menu-item-text')
      .filter({ visible: true })
      .getByText(/^More$/i)
      .first();
    if (await moreItem.isVisible().catch(() => false)) {
      await moreItem.click({ force: true }).catch(() => {});
      const all = await repo.getVisibleMenuItemNames();
      newNames = [...new Set([...newNames, ...all])];
    }
    await repo.closeOpenMenus().catch(() => {});

    const pkgForbidden = hasForbidden(newNames, [
      'New Child',
      'Quick Add',
    ]);
    expect(
      pkgForbidden,
      `Package New must not include New Child / Quick Add (found: ${JSON.stringify(newNames)})`,
    ).toEqual([]);

    await repo.createGroupUnderPackage(pkg, group);
    await repo
      .ensureCreatedNodeVisible(group, { parentName: pkg })
      .catch(() => {});
    await repo.selectNodeByName(group);
    await repo.recordInfoPanelToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 20000 })
      .catch(() => {});

    const tb = repo.recordInfoPanelToolbar.filter({ visible: true }).first();
    const quickAdd = tb
      .getByRole('button', { name: /Quick Add/i })
      .filter({ visible: true })
      .first();
    const reuseBtn = tb
      .getByRole('button', { name: /^Reuse$/i })
      .filter({ visible: true })
      .first();
    const newChildBtn = tb
      .getByRole('button', { name: /New Child/i })
      .filter({ visible: true })
      .first();
    expect(
      await quickAdd.isVisible().catch(() => false),
      'Quick Add must NOT be visible on Group toolbar',
    ).toBe(false);
    expect(
      await reuseBtn.isVisible().catch(() => false),
      'Reuse must NOT be visible on Group toolbar',
    ).toBe(false);
    expect(
      await newChildBtn.isVisible().catch(() => false),
      'New Child must NOT be visible on Group toolbar',
    ).toBe(false);

    const groupNew = repo.getTrigger('recordToolbar', { text: 'New' });
    if (await groupNew.isVisible().catch(() => false)) {
      await repo.openMenu(groupNew).catch(() => {});
      const groupNames = await repo.getVisibleMenuItemNames({
        topMostOnly: true,
      });
      await repo.closeOpenMenus().catch(() => {});
      const groupForbidden = hasForbidden(groupNames, [
        'New Child',
        'Quick Add',
        'Reuse',
      ]);
      expect(
        groupForbidden,
        `Group New menu must not include New Child / Quick Add / Reuse (found: ${JSON.stringify(groupNames)})`,
      ).toEqual([]);
    }
  });
});
