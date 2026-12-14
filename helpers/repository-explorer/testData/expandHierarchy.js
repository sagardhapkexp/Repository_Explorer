/**
 * Ensure Package > Group > R1 > R2 > R3 for Expand/Collapse tests.
 * Uses Ideas (system package) — New → More → Group is reliable there.
 * Nest by creating Group under the selected parent (no Indent / User Stories).
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extracted expand hierarchy fixture from rightClickActions
 *  - Ideas package + nested Groups (User Stories/Mind Map New→Group unreliable)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { env } = require('../../../shared');
const { selectNode } = require('../selectNode');

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

/**
 * Create a Group under the currently selected tree parent.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} groupName
 */
async function createGroupUnderSelected(repo, groupName) {
  await repo.selectRecordNewMenuOption('Group');
  await repo.waitForMaskToDisappear();

  const dialog = repo.visibleDialog();
  await dialog
    .getByText(/Create Group/i)
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {});
  const nameInput = dialog
    .getByPlaceholder(/Enter Name for Group/i)
    .filter({ visible: true })
    .first()
    .or(
      dialog
        .getByRole('textbox', { name: /Name/i })
        .filter({ visible: true })
        .first(),
    );
  await nameInput.waitFor({ state: 'visible', timeout: 10000 });
  await nameInput.fill(groupName);
  await dialog
    .getByRole('button', { name: 'OK', exact: true })
    .filter({ visible: true })
    .first()
    .click({ force: true });
  await repo.waitForMaskToDisappear();
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.returnToRepositoryExplorer().catch(() => {});
}

/**
 * @param {object} args
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} args.repo
 * @param {Record<string, string>} args.uniqueData
 * @param {() => void} args.persist
 * @returns {Promise<{ packageName: string, groupName: string, r1: string, r2: string, r3: string }>}
 */
async function ensureExpandHierarchy({ repo, uniqueData, persist }) {
  const projectName =
    uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
  const current = await repo.getSelectedProjectName().catch(() => '');
  if (current !== projectName) {
    await repo.switchProject(projectName, { refreshFirst: true });
  }

  const suffix = uniqueData.rc_expand_suffix || nextSuffix();
  uniqueData.rc_expand_suffix = suffix;

  // Ideas: documented New → More → Group path (avoid User Stories / MM hang).
  const packageName = 'Ideas';
  uniqueData.rc_expand_package = packageName;

  await repo.verifySelectedProject(projectName);
  await selectNode(repo, packageName, { allowSearch: false });
  await repo.expandTreeNode(packageName).catch(() => {});

  const ensureVisible = async (name, ancestors = []) => {
    await repo.expandTreeNode(packageName).catch(() => {});
    for (const a of ancestors) {
      await repo.expandTreeNode(a).catch(() => {});
    }
    if (await repo.isTreeCaptionInDom(name)) return true;
    return repo.scrollTreeUntilCaption(name, 12000);
  };

  let groupName = uniqueData.rc_expand_group;
  if (groupName) await ensureVisible(groupName);
  if (!groupName || !(await repo.isTreeCaptionInDom(groupName))) {
    groupName = `EC_Group_RC_${suffix}`;
    await repo.createGroupUnderPackage(packageName, groupName);
    uniqueData.rc_expand_group = groupName;
    persist();
  }

  let r1 = uniqueData.rc_expand_r1;
  if (r1) await ensureVisible(r1, [groupName]);
  if (!r1 || !(await repo.isTreeCaptionInDom(r1))) {
    r1 = `EC_R1_RC_${suffix}`;
    await repo.expandTreeNode(packageName).catch(() => {});
    await selectNode(repo, groupName, {
      parentName: packageName,
      allowSearch: false,
    });
    await createGroupUnderSelected(repo, r1);
    await repo.ensureCreatedNodeVisible(r1, { parentName: groupName });
    uniqueData.rc_expand_r1 = r1;
    persist();
  }

  let r2 = uniqueData.rc_expand_r2;
  if (r2) await ensureVisible(r2, [groupName, r1]);
  if (!r2 || !(await repo.isTreeCaptionInDom(r2))) {
    r2 = `EC_R2_RC_${suffix}`;
    await repo.expandTreeNode(groupName).catch(() => {});
    await selectNode(repo, r1, { parentName: groupName, allowSearch: false });
    await createGroupUnderSelected(repo, r2);
    await repo.ensureCreatedNodeVisible(r2, { parentName: r1 });
    uniqueData.rc_expand_r2 = r2;
    persist();
  }

  let r3 = uniqueData.rc_expand_r3;
  if (r3) await ensureVisible(r3, [groupName, r1, r2]);
  if (!r3 || !(await repo.isTreeCaptionInDom(r3))) {
    r3 = `EC_R3_RC_${suffix}`;
    await repo.expandTreeNode(r1).catch(() => {});
    await selectNode(repo, r2, { parentName: r1, allowSearch: false });
    await createGroupUnderSelected(repo, r3);
    await repo.ensureCreatedNodeVisible(r3, { parentName: r2 });
    uniqueData.rc_expand_r3 = r3;
    persist();
  }

  await repo.expandTreeNode(packageName).catch(() => {});
  await repo.expandTreeNode(groupName).catch(() => {});
  await repo.expandTreeNode(r1).catch(() => {});
  await repo.expandTreeNode(r2).catch(() => {});
  const chainOk =
    (await repo.isTreeNodeUnderParent(groupName, packageName, {
      expandParent: false,
    })) &&
    (await repo.isTreeNodeUnderParent(r1, groupName, { expandParent: false })) &&
    (await repo.isTreeNodeUnderParent(r2, r1, { expandParent: false })) &&
    (await repo.isTreeNodeUnderParent(r3, r2, { expandParent: false }));
  if (!chainOk) {
    const snap = await repo.getSubtreeDepthSnapshot(packageName);
    throw new Error(
      `Expand hierarchy not nested Package>Group>R1>R2>R3. Snapshot=${JSON.stringify(snap)}`,
    );
  }

  uniqueData.rc_expand_group = groupName;
  uniqueData.rc_expand_r1 = r1;
  uniqueData.rc_expand_r2 = r2;
  uniqueData.rc_expand_r3 = r3;
  persist();

  await repo.expandTreeNode(packageName).catch(() => {});
  await selectNode(repo, packageName, { allowSearch: false });
  return { packageName, groupName, r1, r2, r3 };
}

module.exports = { ensureExpandHierarchy };
