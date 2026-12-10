/**
 * Per-context prepare for accessibility: select or create only the node about to be verified.
 *
 * ChangeId : 2026-12-10-11-15-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD    
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Reuse existing unique packages/folder/OneView/group when still in the tree
 *  - Verify each reused node after search; clear search so later lookups stay reliable
 *  - Create package as Mind Map Diagram Package to match inventory New/More menus
 *  - Existence checks use treeSearchHasHit (popup only) — no selectNodeViaSearch hop tour
 *  - prepareContextNode: lazy per-context select/create (Project first, then one node at a time)
 *  - resolveOrCreateCaption: prefer saved/default if in tree, else create; Group ensures parent package
 *  - Package: prefer Mind Maps / our Mind Map package_node; never SysML Diagrams from testData
 *  - Group: reuse groups_node if present; else create under Mind Map package_node (not Ideas)
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 *
 * ChangeId : 2026-12-09-17-50-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Create single/multi package, folder, OneView from project; Group under Ideas package
 * Status : Pending
 * Review Dt :
 */
const { resolveNodeName } = require('./accessibilityMenus');
const { env } = require('../../shared');

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} projectName
 */
async function resetToProject(repo, projectName) {
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.waitForMaskToDisappear();
  await repo.dismissIntroTourIfPresent();
  await repo.selectProjectNodeInTree(projectName);
  await repo.actionToolbar
    .filter({ visible: true })
    .first()
    .waitFor({ state: 'visible', timeout: 15000 });
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 */
async function clearTreeSearch(repo) {
  const search = repo.page
    .getByPlaceholder(/Search Name\/Title/i)
    .filter({ visible: true })
    .first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill('');
    await repo.page.keyboard.press('Escape').catch(() => {});
  }
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} caption
 */
async function isCaptionSelected(repo, caption) {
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

async function nodeExists(repo, nodeName) {
  if (!nodeName) return false;
  if (await repo.isTreeNodeVisible(nodeName)) return true;
  try {
    return await repo.treeSearchHasHit(nodeName);
  } catch {
    await clearTreeSearch(repo).catch(() => {});
    return false;
  }
}

/**
 * Select an existing caption once: skip if already selected; visible click; else one Search locate.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ parentName?: string }} [opts]
 */
async function selectExistingNode(repo, nodeName, opts = {}) {
  if (await isCaptionSelected(repo, nodeName)) return;
  const selectOpts = { waitForEditor: false, parentName: opts.parentName };
  if (await repo.isTreeNodeVisible(nodeName)) {
    await repo.selectNodeByName(nodeName, 8000, selectOpts);
    return;
  }
  await repo.selectNodeViaSearch(nodeName, selectOpts);
}

function projectNameOf(uniqueData = {}) {
  return uniqueData.project_to_select || env.projectName || 'Kitchen-Sink';
}

function nextSuffix() {
  return String(Date.now()).slice(-6);
}

/**
 * Prefer remembered/default captions that still exist; otherwise create.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {object} uniqueData
 * @param {object} opts
 * @param {string} opts.dataKey uniqueData key to read/write
 * @param {string[]} [opts.candidates] extra captions to try (e.g. defaultName)
 * @param {string} opts.projectName
 * @param {() => Promise<string>} opts.create async factory returning the new caption
 * @param {{ parentName?: string }} [opts.selectOpts]
 */
async function resolveOrCreateCaption(repo, uniqueData, opts) {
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
    if (await nodeExists(repo, name)) {
      uniqueData[dataKey] = name;
      await selectExistingNode(repo, name, selectOpts);
      return name;
    }
  }

  // Stale remembered name — drop before create.
  if (remembered) delete uniqueData[dataKey];

  await resetToProject(repo, projectName);
  const created = await create();
  uniqueData[dataKey] = created;
  await repo
    .ensureCreatedNodeVisible(created, { parentName: selectOpts.parentName })
    .catch(async () => {
      await selectExistingNode(repo, created, selectOpts);
    });
  if (!(await isCaptionSelected(repo, created))) {
    await selectExistingNode(repo, created, selectOpts);
  }
  return created;
}

/**
 * Ensure Mind Map package exists for Group create: groups_package_node → package_node → create.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {object} uniqueData
 * @param {string} projectName
 */
async function ensureGroupParentPackage(repo, uniqueData, projectName) {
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
    if (await nodeExists(repo, name)) {
      uniqueData.groups_package_node = name;
      if (!uniqueData.package_node || !isMindMapCaption) {
        uniqueData.package_node = name;
      }
      return name;
    }
  }

  const created = `Single_ETP_Package_${nextSuffix()}`;
  await resetToProject(repo, projectName);
  await repo.createSingleRecordPackage(created, 'Mind Map');
  uniqueData.package_node = created;
  uniqueData.groups_package_node = created;
  await repo.ensureCreatedNodeVisible(created).catch(() => {});
  return created;
}

/**
 * Prepare only the node for this accessibility context. Mutates uniqueData in place when creating.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {object} context
 * @param {object} uniqueData
 * @returns {Promise<{ nodeName: string }>}
 */
async function prepareContextNode(repo, context, uniqueData = {}) {
  const projectName = projectNameOf(uniqueData);
  const id = context.id;

  if (id === 'project' || context.node?.nameKey === 'project_to_select') {
    await resetToProject(repo, projectName);
    return { nodeName: projectName };
  }

  if (id === 'package') {
    // Mind Map package only. testData.json may inject SysML Diagrams — ignore it.
    const remembered = uniqueData.package_node;
    const isMindMapCaption =
      remembered === 'Mind Maps' ||
      (remembered && /^Single_ETP_Package_/.test(remembered));
    if (remembered && !isMindMapCaption) {
      delete uniqueData.package_node;
    }
    const name = await resolveOrCreateCaption(repo, uniqueData, {
      dataKey: 'package_node',
      candidates: ['Mind Maps'],
      projectName,
      create: async () => {
        const caption = `Single_ETP_Package_${nextSuffix()}`;
        await repo.createSingleRecordPackage(caption, 'Mind Map');
        return caption;
      },
    });
    return { nodeName: name };
  }

  if (id === 'system_package') {
    const name =
      uniqueData.system_package_node ||
      context.node?.defaultName ||
      'Ideas';
    uniqueData.system_package_node = name;
    if (!(await nodeExists(repo, name))) {
      throw new Error(
        `System package "${name}" not found in Repository Explorer (cannot create).`,
      );
    }
    await selectExistingNode(repo, name);
    return { nodeName: name };
  }

  if (id === 'oneview_document') {
    const name = await resolveOrCreateCaption(repo, uniqueData, {
      dataKey: 'oneview_document_node',
      candidates: [context.node?.defaultName].filter(Boolean),
      projectName,
      create: async () => {
        const caption = `OneView_${nextSuffix()}`;
        await repo.createOneViewDocument(caption);
        return caption;
      },
    });
    return { nodeName: name };
  }

  if (id === 'folder') {
    const name = await resolveOrCreateCaption(repo, uniqueData, {
      dataKey: 'folder_node',
      candidates: [],
      projectName,
      create: async () => {
        const caption = `Folder_${nextSuffix()}`;
        await repo.createNewFolder(caption);
        return caption;
      },
    });
    return { nodeName: name };
  }

  if (id === 'groups') {
    const rememberedGroup = uniqueData.groups_node;
    if (rememberedGroup && (await nodeExists(repo, rememberedGroup))) {
      await selectExistingNode(repo, rememberedGroup, {
        parentName: uniqueData.groups_package_node || uniqueData.package_node,
      });
      return { nodeName: rememberedGroup };
    }

    const pkg = await ensureGroupParentPackage(repo, uniqueData, projectName);
    await selectExistingNode(repo, pkg);
    const name = `Group_${nextSuffix()}`;
    await repo.createGroupUnderPackage(pkg, name);
    uniqueData.groups_node = name;
    await repo
      .ensureCreatedNodeVisible(name, { parentName: pkg })
      .catch(async () => {
        await selectExistingNode(repo, name, { parentName: pkg });
      });
    if (!(await isCaptionSelected(repo, name))) {
      await selectExistingNode(repo, name, { parentName: pkg });
    }
    return { nodeName: name };
  }

  // quality_assurance / defects / any other named context — select existing only.
  const nodeName = resolveNodeName(context, uniqueData);
  if (!nodeName) {
    throw new Error(
      `prepareContextNode: empty name for '${id}' (need testData.${context.node?.nameKey})`,
    );
  }
  if (!(await nodeExists(repo, nodeName))) {
    throw new Error(
      `Node "${nodeName}" for '${id}' not found in Repository Explorer (cannot create).`,
    );
  }
  await selectExistingNode(repo, nodeName);
  return { nodeName };
}

module.exports = {
  resetToProject,
  prepareContextNode,
  selectExistingNode,
  isCaptionSelected,
  nodeExists,
  clearTreeSearch,
  resolveOrCreateCaption,
  ensureGroupParentPackage,
};
