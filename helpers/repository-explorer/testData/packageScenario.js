/**
 * Mind Map package + children for Refresh/Configure/Move/Search/Arrange/drag.
 *
 * ChangeId : 2026-12-11-12-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extracted package scenario fixture from rightClickActions
 *  - ensurePackageScenario: scroll/search before recreate; fresh suffix on recreate
 *  - Before Package create: readyProjectRootForCreate (project toolbar only)
 *  - assertChildInLinks: expand/select QA in tree (not Search) when child under QA
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { env } = require('../../../shared');
const { selectNode } = require('../selectNode');
const { readyProjectRootForCreate } = require('../readyProjectRootForCreate');

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} name
 * @param {string} parentName
 * @param {string} projectName
 */
async function ensureNodeUnderParent(repo, name, parentName, projectName) {
  await repo.clearTreeSearch().catch(() => {});
  await repo.verifySelectedProject(projectName);
  await repo
    .selectNodeByName(parentName, 8000, { waitForEditor: false })
    .catch(() => {});
  await repo.expandTreeNode(parentName).catch(() => {});
  await repo.expandTreeNode('Quality Assurance').catch(() => {});
  if (await repo.isTreeNodeUnderParent(name, parentName)) return true;
  await repo.expandTreeNode(parentName).catch(() => {});
  return repo.isTreeNodeUnderParent(name, parentName);
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} childName
 * @param {{ packageName: string, qaNode: string }} sc
 * @param {string} projectName
 */
async function assertChildInLinks(repo, childName, sc, projectName) {
  await repo.clearTreeSearch().catch(() => {});
  await repo.verifySelectedProject(projectName);
  await selectNode(repo, sc.packageName, { allowSearch: true });
  await repo.openNonTraceLinksPanel();

  if (await repo.isChildInNonTraceLinks(childName)) return;

  // Groups often sit under Quality Assurance — expand/select in tree (Search misses QA).
  await repo.expandTreeNode(sc.packageName).catch(() => {});
  await repo.expandTreeNode(sc.qaNode).catch(() => {});
  try {
    await selectNode(repo, sc.qaNode, {
      parentName: sc.packageName,
      allowSearch: true,
    });
  } catch {
    throw new Error(
      `Child "${childName}" not in Non-Trace Links of "${sc.packageName}" ` +
        `(and Quality Assurance under package could not be selected)`,
    );
  }
  await repo.openNonTraceLinksPanel();
  await expect
    .poll(async () => repo.isChildInNonTraceLinks(childName), {
      timeout: 20000,
      message: `Expected "${childName}" in Non-Trace Links under "${sc.qaNode}"`,
    })
    .toBe(true);
}

/**
 * Expand package + QA so children are reachable.
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {{ packageName: string, qaNode: string }} sc
 */
async function expandPackageTreeForChildren(repo, sc) {
  await repo.expandTreeNode(sc.packageName).catch(() => {});
  await repo.expandTreeNode(sc.qaNode).catch(() => {});
  try {
    await selectNode(repo, sc.qaNode, {
      parentName: sc.packageName,
      allowSearch: true,
    });
  } catch {
    // QA may be absent until children exist; expand is enough for tree reachability.
  }
  await repo.expandTreeNode(sc.qaNode).catch(() => {});
}

/**
 * @param {object} args
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} args.repo
 * @param {Record<string, string>} args.uniqueData
 * @param {() => void} args.persist
 */
async function ensurePackageScenario({ repo, uniqueData, persist }) {
  const projectName =
    uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
  const current = await repo.getSelectedProjectName().catch(() => '');
  if (current !== projectName) {
    await repo.switchProject(projectName, { refreshFirst: true });
  }

  let suffix = uniqueData.rc_suffix || nextSuffix();
  uniqueData.rc_suffix = suffix;
  const qaNode = 'Quality Assurance';

  let packageName = uniqueData.rc_package_node;
  await repo.verifySelectedProject(projectName);

  const packageExists = async (name) => {
    if (!name) return false;
    if (await repo.isTreeNodeVisible(name)) return true;
    if (await repo.scrollTreeUntilCaption(name, 12000).catch(() => false)) {
      return true;
    }
    // Search hit alone is not enough — must select and still see the caption.
    try {
      await repo.selectNodeViaSearch(name, { waitForEditor: false });
      return repo.isTreeNodeVisible(name);
    } catch {
      return false;
    }
  };

  const canSelectPackage = async (name) => {
    if (!name) return false;
    try {
      await selectNode(repo, name, { allowSearch: true });
      return true;
    } catch {
      return false;
    }
  };

  // Configure-rename leaves "..._Ren####" in unique data; children often missing under it.
  const renamedLeftover = /_Ren\d+$/i.test(String(packageName || ''));
  if (
    renamedLeftover ||
    !(await packageExists(packageName)) ||
    !(await canSelectPackage(packageName))
  ) {
    // Fresh suffix avoids colliding with a renamed leftover of the same base name.
    suffix = nextSuffix();
    uniqueData.rc_suffix = suffix;
    packageName = `Single_ETP_Package_RC_${suffix}`;
    await readyProjectRootForCreate(repo, projectName);
    await repo.createSingleRecordPackage(packageName, 'Mind Map');
    uniqueData.rc_package_node = packageName;
    uniqueData.rc_child_zeta = '';
    uniqueData.rc_child_alpha = '';
    uniqueData.rc_move_folder = '';
    persist();
  }

  await repo.expandTreeNode(packageName).catch(() => {});

  let childZeta = uniqueData.rc_child_zeta;
  if (
    !childZeta ||
    !(await ensureNodeUnderParent(repo, childZeta, packageName, projectName))
  ) {
    childZeta = `RC_Child_Zeta_${suffix}`;
    await repo.createChildRecordUnderPackage(packageName, childZeta, 'Group');
    uniqueData.rc_child_zeta = childZeta;
    persist();
  }

  let scenario = {
    packageName,
    qaNode,
    childZeta,
    childAlpha: uniqueData.rc_child_alpha || '',
    moveTargetFolder: uniqueData.rc_move_folder || '',
  };
  await assertChildInLinks(repo, childZeta, scenario, projectName);

  let childAlpha = uniqueData.rc_child_alpha;
  if (
    !childAlpha ||
    !(await ensureNodeUnderParent(repo, childAlpha, packageName, projectName))
  ) {
    childAlpha = `RC_Child_Alpha_${suffix}`;
    await repo.createChildRecordUnderPackage(packageName, childAlpha, 'Group');
    uniqueData.rc_child_alpha = childAlpha;
    persist();
  }
  scenario.childAlpha = childAlpha;
  await assertChildInLinks(repo, childAlpha, scenario, projectName);

  let moveTargetFolder = uniqueData.rc_move_folder;
  if (
    !moveTargetFolder ||
    !(await repo.isTreeNodeVisible(moveTargetFolder))
  ) {
    if (
      moveTargetFolder &&
      (await repo.scrollTreeUntilCaption(moveTargetFolder, 8000).catch(() => false))
    ) {
      // Folder exists off-screen.
    } else {
      moveTargetFolder = `Folder_RC_MoveTarget_${suffix}`;
      await repo.returnToRepositoryExplorer().catch(() => {});
      await readyProjectRootForCreate(repo, projectName);
      await repo.createNewFolder(moveTargetFolder);
      uniqueData.rc_move_folder = moveTargetFolder;
      persist();
    }
  }

  scenario = {
    packageName,
    qaNode,
    childZeta,
    childAlpha,
    moveTargetFolder,
  };
  uniqueData.rc_package_node = packageName;
  uniqueData.rc_child_zeta = childZeta;
  uniqueData.rc_child_alpha = childAlpha;
  uniqueData.rc_move_folder = moveTargetFolder;
  persist();

  await expandPackageTreeForChildren(repo, scenario);
  await selectNode(repo, packageName, { allowSearch: false });
  return scenario;
}

module.exports = {
  ensurePackageScenario,
  ensureNodeUnderParent,
  assertChildInLinks,
  expandPackageTreeForChildren,
};
