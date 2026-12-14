/**
 * User Story indent pair under Group (hierarchy-capable).
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extracted indent fixture from rightClickActions
 *  - Inline createUserStoryUnderSelected (was separate one-consumer module)
 *  - Use shared createUserStoryByName helper
 *  - After group create: select via allowSearch (virtualized tree detach)
 *  - Create US A/B: select group via allowSearch (not bare selectNodeByName)
 *  - If B already nested under A: Indent Left; if still nested, fresh group+A+B
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { env } = require('../../../shared');
const { selectNode } = require('../selectNode');
const { createUserStoryByName } = require('../createUserStory');
const { indentLeft } = require('../rightClick/moveIndent');

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

/**
 * @param {object} args
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} args.repo
 * @param {Record<string, string>} args.uniqueData
 * @param {() => void} args.persist
 */
async function ensureIndentScenario({ repo, uniqueData, persist }) {
  const projectName =
    uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
  const current = await repo.getSelectedProjectName().catch(() => '');
  if (current !== projectName) {
    await repo.switchProject(projectName, { refreshFirst: true });
  }

  const suffix = uniqueData.rc_indent_suffix || nextSuffix();
  uniqueData.rc_indent_suffix = suffix;

  const packageName =
    uniqueData.rc_indent_package || uniqueData.package_name || 'User Stories';
  uniqueData.rc_indent_package = packageName;

  await repo.verifySelectedProject(projectName);
  await selectNode(repo, packageName, { allowSearch: false });
  await repo.expandTreeNode(packageName).catch(() => {});

  let groupName = uniqueData.rc_indent_group;
  if (groupName) {
    await repo.expandTreeNode(packageName).catch(() => {});
    await repo.scrollTreeUntilCaption(groupName, 10000).catch(() => {});
  }
  if (!groupName || !(await repo.isTreeCaptionInDom(groupName))) {
    groupName = `US_Indent_Group_RC_${suffix}`;
    await repo.createGroupUnderPackage(packageName, groupName);
    uniqueData.rc_indent_group = groupName;
    persist();
  }

  await repo.expandTreeNode(groupName).catch(() => {});
  await selectNode(repo, groupName, {
    parentName: packageName,
    allowSearch: true,
  });

  let usA = uniqueData.rc_indent_us_a;
  if (usA) {
    await repo.expandTreeNode(groupName).catch(() => {});
    await repo.scrollTreeUntilCaption(usA, 10000).catch(() => {});
  }
  if (!usA || !(await repo.isTreeCaptionInDom(usA))) {
    usA = `US_Indent_A_RC_${suffix}`;
    await selectNode(repo, groupName, {
      parentName: packageName,
      allowSearch: true,
    });
    await createUserStoryByName(repo, usA);
    await repo.ensureCreatedNodeVisible(usA, { parentName: groupName });
    uniqueData.rc_indent_us_a = usA;
    persist();
  }

  let usB = uniqueData.rc_indent_us_b;
  if (usB) {
    await repo.expandTreeNode(groupName).catch(() => {});
    await repo.scrollTreeUntilCaption(usB, 10000).catch(() => {});
  }
  if (!usB || !(await repo.isTreeCaptionInDom(usB))) {
    usB = `US_Indent_B_RC_${suffix}`;
    await selectNode(repo, groupName, {
      parentName: packageName,
      allowSearch: true,
    });
    await createUserStoryByName(repo, usB);
    await repo.ensureCreatedNodeVisible(usB, { parentName: groupName });
    uniqueData.rc_indent_us_b = usB;
    persist();
  }

  // Indent Right needs A and B as siblings under the group.
  await repo.expandTreeNode(groupName).catch(() => {});
  await repo.expandTreeNode(usA).catch(() => {});
  if (await repo.isTreeNodeUnderParent(usB, usA, { expandParent: true })) {
    try {
      await indentLeft(repo, usB, { parentName: usA, allowSearch: true });
      await repo.expandTreeNode(groupName).catch(() => {});
    } catch {
      // Fall through to fresh pair.
    }
  }

  if (await repo.isTreeNodeUnderParent(usB, usA, { expandParent: true })) {
    const fresh = nextSuffix();
    uniqueData.rc_indent_suffix = fresh;
    groupName = `US_Indent_Group_RC_${fresh}`;
    await selectNode(repo, packageName, { allowSearch: true });
    await repo.createGroupUnderPackage(packageName, groupName);
    uniqueData.rc_indent_group = groupName;
    await selectNode(repo, groupName, {
      parentName: packageName,
      allowSearch: true,
    });
    usA = `US_Indent_A_RC_${fresh}`;
    await createUserStoryByName(repo, usA);
    await repo.ensureCreatedNodeVisible(usA, { parentName: groupName });
    uniqueData.rc_indent_us_a = usA;
    await selectNode(repo, groupName, {
      parentName: packageName,
      allowSearch: true,
    });
    usB = `US_Indent_B_RC_${fresh}`;
    await createUserStoryByName(repo, usB);
    await repo.ensureCreatedNodeVisible(usB, { parentName: groupName });
    uniqueData.rc_indent_us_b = usB;
    persist();
  }

  persist();
  await repo.expandTreeNode(groupName).catch(() => {});
  await selectNode(repo, usB, { parentName: groupName, allowSearch: true });
  return { packageName, groupName, usA, usB };
}

module.exports = { ensureIndentScenario };
