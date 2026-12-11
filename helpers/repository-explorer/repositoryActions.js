/**
 * Repository Explorer action catalog — execute flows by id.
 * Visibility expected lists stay in accessibilityExpectedMenus.json.
 * Right-click ids use rClick.*; other ids keep original names (lock, create.*, …).
 *
 * ChangeId : 2026-12-10-12-10-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Full action registry + runAction; wraps RepositoryExpPage primitives/creates
 *  - Move/Search/Arrange rClick runners use horizontal context-menu toolbar tools
 *  - tryRunAction + indentRight/Left; not-applicable when menu tool missing
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */

/**
 * @typedef {object} ActionParams
 * @property {string} [nodeName]
 * @property {string} [name]
 * @property {string} [recordType]
 * @property {string[]} [recordTypes]
 * @property {string} [packageName]
 * @property {string} [projectName]
 * @property {string} [projectDesc]
 * @property {string} [projectCode]
 * @property {boolean} [confirm]
 * @property {boolean} [dismiss]
 * @property {string} [surface]
 */

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {ActionParams} params
 */
async function ensureNode(repo, params = {}) {
  const nodeName = params.nodeName || params.name;
  if (!nodeName) return;
  await repo.selectNodeByName(nodeName, 8000, { waitForEditor: false });
}

/**
 * @param {ActionParams} params
 * @param {boolean} [defaultConfirm]
 */
function shouldConfirm(params, defaultConfirm = false) {
  if (params.confirm === true) return true;
  if (params.confirm === false) return false;
  if (params.dismiss === true) return false;
  return defaultConfirm;
}

/**
 * Open a toolbar menu and click a child label.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {{ text?: string, qtip?: string, surface?: string }} trigger
 * @param {string} childLabel
 */
async function openToolbarMenuAndClick(repo, trigger, childLabel) {
  const surface = trigger.surface || 'recordToolbar';
  const locator = repo.getTrigger(surface, trigger);
  await repo.openMenu(locator);
  const item = repo.page
    .locator('.x-menu-item-text')
    .filter({ visible: true })
    .getByText(childLabel, { exact: true })
    .first();
  await item.waitFor({ state: 'visible', timeout: 5000 });
  await item.click();
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {ActionParams} params
 * @param {string} label
 * @param {{ submenuLabel?: string, confirmDefault?: boolean }} [opts]
 */
async function moreAction(repo, params, label, opts = {}) {
  await ensureNode(repo, params);
  await repo.runMoreMenuAction(label, { submenuLabel: opts.submenuLabel });
  await repo.confirmVisibleDialog({
    accept: shouldConfirm(params, opts.confirmDefault === true),
  });
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {ActionParams} params
 * @param {string} label
 * @param {{ submenuLabel?: string, confirmDefault?: boolean }} [opts]
 */
async function rClickAction(repo, params, label, opts = {}) {
  const nodeName = params.nodeName || params.name;
  if (!nodeName) {
    throw new Error(`rClick action "${label}" requires params.nodeName`);
  }
  await repo.runRightClickAction(nodeName, label, {
    submenuLabel: opts.submenuLabel,
  });
  await repo.confirmVisibleDialog({
    accept: shouldConfirm(params, opts.confirmDefault === true),
  });
}

/**
 * Right-click then click a horizontal toolbar tool (Move Down / Move To / Search…).
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {ActionParams} params
 * @param {string} label
 * @param {{ confirmDefault?: boolean, skipConfirm?: boolean }} [opts]
 */
async function rClickHorizontalAction(repo, params, label, opts = {}) {
  const nodeName = params.nodeName || params.name;
  if (!nodeName) {
    throw new Error(`rClick horizontal "${label}" requires params.nodeName`);
  }
  await repo.runRightClickHorizontalTool(nodeName, label);
  if (opts.skipConfirm) return;
  await repo.confirmVisibleDialog({
    accept: shouldConfirm(params, opts.confirmDefault === true),
  });
}

/** @type {Record<string, { id: string, label: string, surface: string, menuPath: string[], run: Function }>} */
const ACTIONS = {};

function define(id, def) {
  ACTIONS[id] = { id, ...def };
}

// --- Create (delegate to page wizards) ---
define('create.package.single', {
  label: 'Create Single Record Type Package',
  surface: 'newMenu',
  menuPath: ['New', 'Package'],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    const recordType = params.recordType || 'Mind Map';
    if (!name) throw new Error('create.package.single requires params.name');
    await repo.createSingleRecordPackage(name, recordType);
  },
});

define('create.package.multi', {
  label: 'Create Multiple Record Types Package',
  surface: 'newMenu',
  menuPath: ['New', 'Package'],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    const recordTypes = params.recordTypes || ['Wireframes'];
    if (!name) throw new Error('create.package.multi requires params.name');
    await repo.createMultipleRecordPackage(name, recordTypes);
  },
});

define('create.folder', {
  label: 'Create Folder',
  surface: 'newMenu',
  menuPath: ['New', 'Folder'],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    if (!name) throw new Error('create.folder requires params.name');
    await repo.createNewFolder(name);
  },
});

define('create.oneview', {
  label: 'Create OneView Document',
  surface: 'newMenu',
  menuPath: ['New', 'OneView Document'],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    if (!name) throw new Error('create.oneview requires params.name');
    await repo.createOneViewDocument(name);
  },
});

define('create.group', {
  label: 'Create Group',
  surface: 'newMenu',
  menuPath: ['New', 'More', 'Group'],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    const packageName = params.packageName || 'Ideas';
    if (!name) throw new Error('create.group requires params.name');
    await repo.createGroupUnderPackage(packageName, name);
  },
});

define('create.project', {
  label: 'Create Project',
  surface: 'newMenu',
  menuPath: ['New', 'Project'],
  run: async (repo, params) => {
    const name = params.name || params.projectName;
    if (!name) throw new Error('create.project requires params.name');
    await repo.createProject(
      name,
      params.projectDesc || '',
      params.projectCode || '',
    );
  },
});

// --- Tree / locate ---
define('locate.node', {
  label: 'Locate node',
  surface: 'tree',
  menuPath: [],
  run: async (repo, params) => {
    const name = params.name || params.nodeName;
    if (!name) throw new Error('locate.node requires params.name');
    await repo.ensureCreatedNodeVisible(name, {
      parentName: params.packageName || params.parentName,
    });
  },
});

define('refresh.explorer', {
  label: 'Refresh Explorer',
  surface: 'tree',
  menuPath: ['Refresh Explorer'],
  run: async (repo) => {
    await repo.refreshExplorer();
  },
});

define('refresh.childRecords', {
  label: 'Refresh Child Records',
  surface: 'rClick',
  menuPath: ['Refresh Child Records'],
  run: async (repo, params) => {
    const nodeName = params.nodeName || params.name || params.packageName;
    if (!nodeName) {
      throw new Error('refresh.childRecords requires params.nodeName');
    }
    await repo.refreshChildRecordsOnNode(nodeName);
  },
});

define('tree.expand', {
  label: 'Expand tree node',
  surface: 'tree',
  menuPath: [],
  run: async (repo, params) => {
    const name = params.nodeName || params.name;
    if (!name) throw new Error('tree.expand requires params.nodeName');
    await repo.expandTreeNode(name);
  },
});

define('tree.select', {
  label: 'Select tree node',
  surface: 'tree',
  menuPath: [],
  run: async (repo, params) => {
    const name = params.nodeName || params.name;
    if (!name) throw new Error('tree.select requires params.nodeName');
    await repo.selectNodeByName(name, 8000, { waitForEditor: false });
  },
});

// --- Record More ---
define('lock', {
  label: 'Lock',
  surface: 'recordMore',
  menuPath: ['More', 'Lock'],
  run: (repo, params) => moreAction(repo, params, 'Lock'),
});

define('checkInOut', {
  label: 'Check In / Out',
  surface: 'recordMore',
  menuPath: ['More', 'Check In / Out'],
  run: (repo, params) => moreAction(repo, params, 'Check In / Out'),
});

define('checkOut', {
  label: 'Check Out',
  surface: 'recordMore',
  menuPath: ['More', 'Check In / Out', 'Check Out'],
  run: (repo, params) =>
    moreAction(repo, params, 'Check In / Out', { submenuLabel: 'Check Out' }),
});

define('delete', {
  label: 'Delete',
  surface: 'recordMore',
  menuPath: ['More', 'Delete'],
  run: (repo, params) =>
    moreAction(repo, params, 'Delete', { confirmDefault: false }),
});

define('moveTo', {
  label: 'Move To',
  surface: 'recordMore',
  menuPath: ['More', 'Move To'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Move To');
    if (params.dismiss !== false && params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('promoteToLibrary', {
  label: 'Promote to Library',
  surface: 'recordMore',
  menuPath: ['More', 'Promote to Library'],
  run: (repo, params) => moreAction(repo, params, 'Promote to Library'),
});

define('addToCollection', {
  label: 'Add to Collection',
  surface: 'recordMore',
  menuPath: ['More', 'Add to Collection'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Add to Collection');
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('tagThisRecord', {
  label: 'Tag this record',
  surface: 'recordMore',
  menuPath: ['More', 'Tag this record'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Tag this record');
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('changeRecordType', {
  label: 'Change Record Type',
  surface: 'recordMore',
  menuPath: ['More', 'Change Record Type'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Change Record Type');
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('follow', {
  label: 'Follow',
  surface: 'recordMore',
  menuPath: ['More', 'Follow'],
  run: (repo, params) => moreAction(repo, params, 'Follow'),
});

define('deriveArtifacts', {
  label: 'Derive Artifacts',
  surface: 'recordMore',
  menuPath: ['More', 'Derive Artifacts'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Derive Artifacts');
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('sendForReview', {
  label: 'Send for Review',
  surface: 'recordMore',
  menuPath: ['More', 'Send for Review'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    try {
      await repo.runMoreMenuAction('Send for Review');
    } catch {
      await repo.runMoreMenuAction('Send For Review');
    }
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('otherTopic', {
  label: 'Other Topic',
  surface: 'recordMore',
  menuPath: ['More', 'Other Topic'],
  run: async (repo, params) => {
    await moreAction(repo, params, 'Other Topic');
    if (params.confirm !== true) {
      await repo.closeOpenMenus().catch(() => {});
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

// Project More extras
define('rename', {
  label: 'Rename',
  surface: 'projectMore',
  menuPath: ['More', 'Rename'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runMoreMenuAction('Rename');
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('reorganizeProjects', {
  label: 'Reorganize Projects',
  surface: 'projectMore',
  menuPath: ['More', 'Reorganize Projects'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runMoreMenuAction('Reorganize Projects');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('reuseExplorer', {
  label: 'Reuse Explorer',
  surface: 'projectMore',
  menuPath: ['More', 'Reuse Explorer'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runMoreMenuAction('Reuse Explorer');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('recycleBin', {
  label: 'Recycle Bin',
  surface: 'projectMore',
  menuPath: ['More', 'Recycle Bin'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runMoreMenuAction('Recycle Bin');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('recoverArchivedProjects', {
  label: 'Recover Archived Projects',
  surface: 'projectMore',
  menuPath: ['More', 'Recover Archived Projects'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runMoreMenuAction('Recover Archived Projects');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

// --- Review / Edit / Configure / toolbar ---
define('review.sendForReview', {
  label: 'Send For Review',
  surface: 'recordToolbar',
  menuPath: ['Review', 'Send For Review'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      { text: 'Review', surface: 'recordToolbar' },
      'Send For Review',
    );
    if (params.confirm !== true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('review.history', {
  label: 'Review History',
  surface: 'recordToolbar',
  menuPath: ['Review', 'Review History'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      { text: 'Review', surface: 'recordToolbar' },
      'Review History',
    );
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('edit', {
  label: 'Edit',
  surface: 'recordToolbar',
  menuPath: ['Edit'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      text: 'Edit',
      surface: params.surface || 'recordToolbar',
    });
  },
});

define('configure', {
  label: 'Configure',
  surface: 'recordToolbar',
  menuPath: ['Configure'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({ text: 'Configure', surface: 'recordToolbar' });
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('configureProject', {
  label: 'Configure Project',
  surface: 'projectToolbar',
  menuPath: ['Configure Project'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      text: 'Configure Project',
      surface: 'projectToolbar',
    });
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('viewEditOneView', {
  label: 'View and Edit in OneView',
  surface: 'recordToolbar',
  menuPath: ['View and Edit in OneView'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      text: 'View and Edit in OneView',
      surface: 'recordToolbar',
    });
  },
});

define('reuse', {
  label: 'Reuse',
  surface: 'projectToolbar',
  menuPath: ['Reuse'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({ text: 'Reuse', surface: 'projectToolbar' });
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('explore360', {
  label: 'Explore 360',
  surface: 'recordToolbar',
  menuPath: ['Explore 360'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      qtip: 'Explore 360',
      surface: 'recordToolbar',
    });
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('openInNewWindow', {
  label: 'Open in New Window',
  surface: 'recordToolbar',
  menuPath: ['Open in New Window'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      qtip: 'Open in New Window',
      surface: 'recordToolbar',
    });
  },
});

define('help', {
  label: 'Help',
  surface: 'recordToolbar',
  menuPath: ['Help'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.runToolbarTrigger({
      text: 'Help',
      surface: params.surface || 'recordToolbar',
    });
  },
});

async function projectToolbarMenu(repo, params, buttonText, childLabel) {
  await ensureNode(repo, params);
  await openToolbarMenuAndClick(
    repo,
    { text: buttonText, surface: 'projectToolbar' },
    childLabel,
  );
  if (params.confirm !== true) {
    await repo.forceCloseAllWindows().catch(() => {});
    await repo.closeOpenMenus().catch(() => {});
  }
}

define('branch.createBranch', {
  label: 'Create Branch',
  surface: 'projectToolbar',
  menuPath: ['Branch', 'Create Branch'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Branch', 'Create Branch'),
});

define('branch.compareMerge', {
  label: 'Compare and Merge Branches',
  surface: 'projectToolbar',
  menuPath: ['Branch', 'Compare and Merge Branches'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Branch', 'Compare and Merge Branches'),
});

define('branch.openDiagram', {
  label: 'Open Branch Diagram',
  surface: 'projectToolbar',
  menuPath: ['Branch', 'Open Branch Diagram'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Branch', 'Open Branch Diagram'),
});

define('integration.jira', {
  label: 'Synchronize with Jira',
  surface: 'projectToolbar',
  menuPath: ['Integration', 'Synchronize with Jira'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Integration', 'Synchronize with Jira'),
});

define('integration.azure', {
  label: 'Synchronize with Azure DevOps',
  surface: 'projectToolbar',
  menuPath: ['Integration', 'Synchronize with Azure DevOps'],
  run: (repo, params) =>
    projectToolbarMenu(
      repo,
      params,
      'Integration',
      'Synchronize with Azure DevOps',
    ),
});

define('integration.openTextAqm', {
  label: 'Synchronize with OpenText AQM',
  surface: 'projectToolbar',
  menuPath: ['Integration', 'Synchronize with OpenText AQM'],
  run: (repo, params) =>
    projectToolbarMenu(
      repo,
      params,
      'Integration',
      'Synchronize with OpenText AQM',
    ),
});

define('baselines.create', {
  label: 'Create Baseline',
  surface: 'projectToolbar',
  menuPath: ['Baselines', 'Create Baseline'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Baselines', 'Create Baseline'),
});

define('baselines.compare', {
  label: 'Compare Project Baselines',
  surface: 'projectToolbar',
  menuPath: ['Baselines', 'Compare Project Baselines'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Baselines', 'Compare Project Baselines'),
});

define('baselines.openList', {
  label: 'Open Baseline List',
  surface: 'projectToolbar',
  menuPath: ['Baselines', 'Open Baseline List'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Baselines', 'Open Baseline List'),
});

define('tools.updateHyperlinks', {
  label: 'Update Record Hyperlinks Wizard',
  surface: 'projectToolbar',
  menuPath: ['Tools', 'Update Record Hyperlinks Wizard'],
  run: (repo, params) =>
    projectToolbarMenu(
      repo,
      params,
      'Tools',
      'Update Record Hyperlinks Wizard',
    ),
});

define('tools.spellCheck', {
  label: 'Spell Check Wizard',
  surface: 'projectToolbar',
  menuPath: ['Tools', 'Spell Check Wizard'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Tools', 'Spell Check Wizard'),
});

define('tools.findReplace', {
  label: 'Find & Replace Text in Records',
  surface: 'projectToolbar',
  menuPath: ['Tools', 'Find & Replace Text in Records'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Tools', 'Find & Replace Text in Records'),
});

define('tools.auditLog', {
  label: 'Audit Log Viewer',
  surface: 'projectToolbar',
  menuPath: ['Tools', 'Audit Log Viewer'],
  run: (repo, params) =>
    projectToolbarMenu(repo, params, 'Tools', 'Audit Log Viewer'),
});

// --- Share / Import / Print ---
define('share.link', {
  label: 'Share Link',
  surface: 'share',
  menuPath: ['Share', 'Share Link'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    const trigger =
      surface === 'projectToolbar'
        ? { qtip: 'Share via Email', surface }
        : { qtip: 'Share Link, Copy Permalink', surface };
    await openToolbarMenuAndClick(repo, trigger, 'Share Link');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('share.permalink', {
  label: 'Get Permalink',
  surface: 'share',
  menuPath: ['Share', 'Get Permalink'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    const trigger =
      surface === 'projectToolbar'
        ? { qtip: 'Share via Email', surface }
        : { qtip: 'Share Link, Copy Permalink', surface };
    await openToolbarMenuAndClick(repo, trigger, 'Get Permalink');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('share.generateReport', {
  label: 'Generate Report',
  surface: 'share',
  menuPath: ['Share', 'Generate Report'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    const trigger =
      surface === 'projectToolbar'
        ? { qtip: 'Share via Email', surface }
        : { qtip: 'Share Link, Copy Permalink', surface };
    await openToolbarMenuAndClick(repo, trigger, 'Generate Report');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('share.exportReqIF', {
  label: 'Export to ReqIF',
  surface: 'share',
  menuPath: ['Share', 'Export to ReqIF'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    const trigger =
      surface === 'projectToolbar'
        ? { qtip: 'Share via Email', surface }
        : { qtip: 'Share Link, Copy Permalink', surface };
    await openToolbarMenuAndClick(repo, trigger, 'Export to ReqIF');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('share.print', {
  label: 'Print',
  surface: 'share',
  menuPath: ['Share', 'Print'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      { qtip: 'Share Link, Copy Permalink', surface: 'recordToolbar' },
      'Print',
    );
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('import.word', {
  label: 'Import from Word',
  surface: 'import',
  menuPath: ['Import', 'Import from Word'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    try {
      await openToolbarMenuAndClick(
        repo,
        { qtip: 'Import', surface },
        'Import from Word',
      );
    } catch {
      await openToolbarMenuAndClick(
        repo,
        { text: 'Import', surface: 'projectToolbar' },
        'Import from Word Document',
      );
    }
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('import.excel', {
  label: 'Import from Excel',
  surface: 'import',
  menuPath: ['Import', 'Import from Excel'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    const surface = params.surface || 'recordToolbar';
    try {
      await openToolbarMenuAndClick(
        repo,
        { qtip: 'Import', surface },
        'Import from Excel',
      );
    } catch {
      await openToolbarMenuAndClick(
        repo,
        { text: 'Import', surface: 'projectToolbar' },
        'Import from Excel',
      );
    }
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('import.reqIF', {
  label: 'Import from ReqIF',
  surface: 'import',
  menuPath: ['Import', 'Import from ReqIF'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      { text: 'Import', surface: 'projectToolbar' },
      'Import from ReqIF',
    );
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('print.editorMode', {
  label: 'Editor Mode',
  surface: 'print',
  menuPath: ['Print/Customize', 'Editor Mode'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      {
        qtip: 'Print current record, Customize record type screen',
        surface: 'recordToolbar',
      },
      'Editor Mode',
    );
    await repo.closeOpenMenus().catch(() => {});
  },
});

define('print.customizeScreen', {
  label: 'Customize Screen',
  surface: 'print',
  menuPath: ['Print/Customize', 'Customize Screen'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      {
        qtip: 'Print current record, Customize record type screen',
        surface: 'recordToolbar',
      },
      'Customize Screen',
    );
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('print.updateHyperlinks', {
  label: 'Update Record Hyperlinks Wizard',
  surface: 'print',
  menuPath: ['Print/Customize', 'Update Record Hyperlinks Wizard'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await openToolbarMenuAndClick(
      repo,
      {
        qtip: 'Print current record, Customize record type screen',
        surface: 'recordToolbar',
      },
      'Update Record Hyperlinks Wizard',
    );
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

// --- New menu open (project) ---
define('new.package', {
  label: 'Package',
  surface: 'newMenu',
  menuPath: ['New', 'Package'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('Package');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('new.folder', {
  label: 'Folder',
  surface: 'newMenu',
  menuPath: ['New', 'Folder'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('Folder');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('new.oneview', {
  label: 'OneView Document',
  surface: 'newMenu',
  menuPath: ['New', 'OneView Document'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('OneView Document');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('new.cloneProject', {
  label: 'Clone Project',
  surface: 'newMenu',
  menuPath: ['New', 'Clone Project'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('Clone Project');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('new.project', {
  label: 'Project',
  surface: 'newMenu',
  menuPath: ['New', 'Project'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('Project');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('new.projectGroup', {
  label: 'Project Group',
  surface: 'newMenu',
  menuPath: ['New', 'Project Group'],
  run: async (repo, params) => {
    await ensureNode(repo, params);
    await repo.selectNewMenuOption('Project Group');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

// --- rClick.* ---
define('rClick.delete', {
  label: 'Delete',
  surface: 'rClick',
  menuPath: ['Delete'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Delete', { confirmDefault: false }),
});

define('rClick.copy', {
  label: 'Copy',
  surface: 'rClick',
  menuPath: ['Copy'],
  run: (repo, params) => rClickAction(repo, params, 'Copy'),
});

define('rClick.expandTo', {
  label: 'Expand To',
  surface: 'rClick',
  menuPath: ['Expand To'],
  run: async (repo, params) => {
    const level = params.expandLevel || params.submenuLabel;
    await rClickAction(repo, params, 'Expand To', {
      submenuLabel: level || undefined,
    });
    if (!level) {
      await repo.closeOpenMenus().catch(() => {});
    }
  },
});

define('rClick.expand.1X', {
  label: '1X',
  surface: 'rClick',
  menuPath: ['Expand To', '1X'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Expand To', { submenuLabel: '1X' }),
});

define('rClick.expand.2X', {
  label: '2X',
  surface: 'rClick',
  menuPath: ['Expand To', '2X'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Expand To', { submenuLabel: '2X' }),
});

define('rClick.expand.3X', {
  label: '3X',
  surface: 'rClick',
  menuPath: ['Expand To', '3X'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Expand To', { submenuLabel: '3X' }),
});

define('rClick.expand.expandAll', {
  label: 'Expand All',
  surface: 'rClick',
  menuPath: ['Expand To', 'Expand All'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Expand To', { submenuLabel: 'Expand All' }),
});

define('rClick.expand.collapseAll', {
  label: 'Collapse All',
  surface: 'rClick',
  menuPath: ['Expand To', 'Collapse All'],
  run: (repo, params) =>
    rClickAction(repo, params, 'Expand To', { submenuLabel: 'Collapse All' }),
});

define('rClick.refreshChildRecords', {
  label: 'Refresh Child Records',
  surface: 'rClick',
  menuPath: ['Refresh Child Records'],
  run: (repo, params) => rClickAction(repo, params, 'Refresh Child Records'),
});

define('rClick.configurePackage', {
  label: 'Configure Package',
  surface: 'rClick',
  menuPath: ['Configure Package'],
  run: async (repo, params) => {
    await rClickAction(repo, params, 'Configure Package');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.switchProject', {
  label: 'Switch Project',
  surface: 'rClick',
  menuPath: ['Switch Project'],
  run: async (repo, params) => {
    await rClickAction(repo, params, 'Switch Project');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.configureProject', {
  label: 'Configure Project',
  surface: 'rClick',
  menuPath: ['Configure Project'],
  run: async (repo, params) => {
    await rClickAction(repo, params, 'Configure Project');
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.reorganiseProject', {
  label: 'Reorganise Project',
  surface: 'rClick',
  menuPath: ['Reorganise Project'],
  run: async (repo, params) => {
    try {
      await rClickAction(repo, params, 'Reorganise Project');
    } catch {
      await rClickAction(repo, params, 'Reorganize Project');
    }
    if (params.confirm !== true) {
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.deleteProject', {
  label: 'Delete Project',
  surface: 'rClick',
  menuPath: ['Delete Project'],
  run: async (repo, params) => {
    try {
      await rClickAction(repo, params, 'Delete Project', {
        confirmDefault: false,
      });
    } catch {
      await rClickAction(repo, params, 'Delete', { confirmDefault: false });
    }
  },
});

define('rClick.refreshExplorer', {
  label: 'Refresh Explorer',
  surface: 'rClick',
  menuPath: ['Refresh Explorer'],
  run: async (repo, params) => {
    try {
      await rClickAction(repo, params, 'Refresh Explorer');
    } catch {
      await repo.refreshExplorer();
    }
  },
});

define('rClick.moveUp', {
  label: 'Move up',
  surface: 'rClickHorizontal',
  menuPath: ['Move up'],
  run: async (repo, params) => {
    try {
      await rClickHorizontalAction(repo, params, 'Move up', {
        skipConfirm: true,
      });
    } catch {
      await rClickHorizontalAction(repo, params, 'Move Up', {
        skipConfirm: true,
      });
    }
  },
});

define('rClick.moveDown', {
  label: 'Move Down',
  surface: 'rClickHorizontal',
  menuPath: ['Move Down'],
  run: (repo, params) =>
    rClickHorizontalAction(repo, params, 'Move Down', { skipConfirm: true }),
});

define('rClick.moveTo', {
  label: 'Move To',
  surface: 'rClickHorizontal',
  menuPath: ['Move To'],
  run: async (repo, params) => {
    await rClickHorizontalAction(repo, params, 'Move To', { skipConfirm: true });
    // Caller completes or cancels the Move To dialog (outcome suite owns proof).
    if (params.confirm === false || params.dismiss === true) {
      await repo.confirmVisibleDialog({ accept: false });
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.arrangeAlphabetically', {
  label: 'Arrange Records Alphabetically',
  surface: 'rClickHorizontal',
  menuPath: ['Arrange Records Alphabetically'],
  run: (repo, params) =>
    rClickHorizontalAction(repo, params, 'Arrange Records Alphabetically', {
      skipConfirm: true,
    }),
});

define('rClick.searchWithinHierarchy', {
  label: 'Search within this hierarchy',
  surface: 'rClickHorizontal',
  menuPath: ['Search within this hierarchy'],
  run: async (repo, params) => {
    await rClickHorizontalAction(repo, params, 'Search within this hierarchy', {
      skipConfirm: true,
    });
    if (params.confirm === false || params.dismiss === true) {
      await repo.closeOpenMenus().catch(() => {});
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

define('rClick.indentRight', {
  label: 'Indent Right',
  surface: 'rClickHorizontal',
  menuPath: ['Indent Right'],
  run: async (repo, params) => {
    const labels = ['Indent Right', 'Right Indent', 'Indent right'];
    let lastErr;
    for (const label of labels) {
      try {
        await rClickHorizontalAction(repo, params, label, { skipConfirm: true });
        return;
      } catch (e) {
        lastErr = e;
        await repo.closeOpenMenus().catch(() => {});
      }
    }
    throw lastErr || new Error('Indent Right horizontal tool not found');
  },
});

define('rClick.indentLeft', {
  label: 'Indent Left',
  surface: 'rClickHorizontal',
  menuPath: ['Indent Left'],
  run: async (repo, params) => {
    const labels = ['Indent Left', 'Left Indent', 'Indent left'];
    let lastErr;
    for (const label of labels) {
      try {
        await rClickHorizontalAction(repo, params, label, { skipConfirm: true });
        return;
      } catch (e) {
        lastErr = e;
        await repo.closeOpenMenus().catch(() => {});
      }
    }
    throw lastErr || new Error('Indent Left horizontal tool not found');
  },
});

define('rClick.otherTopic', {
  label: 'Other Topic',
  surface: 'rClick',
  menuPath: ['Other Topic'],
  run: async (repo, params) => {
    await rClickAction(repo, params, 'Other Topic');
    if (params.confirm !== true) {
      await repo.closeOpenMenus().catch(() => {});
      await repo.forceCloseAllWindows().catch(() => {});
    }
  },
});

/**
 * @param {string} actionId
 */
function getAction(actionId) {
  const action = ACTIONS[actionId];
  if (!action) {
    throw new Error(
      `Unknown Repository Explorer action "${actionId}". ` +
        `Known: ${Object.keys(ACTIONS).sort().join(', ')}`,
    );
  }
  return action;
}

/**
 * @returns {string[]}
 */
function listActions() {
  return Object.keys(ACTIONS).sort();
}

/**
 * Probe labels for applicability (vertical path and/or horizontal tip aliases).
 * @param {{ label: string, menuPath?: string[], surface?: string }} action
 */
function applicabilityLabels(action) {
  const labels = [];
  if (action.label) labels.push(action.label);
  if (Array.isArray(action.menuPath)) {
    for (const p of action.menuPath) labels.push(p);
  }
  if (action.id === 'rClick.indentRight') {
    labels.push('Indent Right', 'Right Indent');
  }
  if (action.id === 'rClick.indentLeft') {
    labels.push('Indent Left', 'Left Indent');
  }
  if (action.id === 'rClick.moveUp') {
    labels.push('Move up', 'Move Up');
  }
  return [...new Set(labels.filter(Boolean))];
}

/**
 * Run action if the menu offers it; else not-applicable.
 * Tries the click (probe alone was false-negative on horizontal tools).
 * Missing/disabled menu → not-applicable. Other errors rethrow (fail open).
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} actionId
 * @param {ActionParams} [params]
 * @returns {Promise<{ applicable: boolean, reason?: string }>}
 */
async function tryRunAction(repo, actionId, params = {}) {
  const action = getAction(actionId);
  const nodeName = params.nodeName || params.name;
  if (!nodeName) {
    throw new Error(`tryRunAction("${actionId}") requires params.nodeName`);
  }

  try {
    await action.run(repo, params);
    return { applicable: true };
  } catch (e) {
    const msg = String((e && e.message) || e);
    const missingMenu =
      /not visible|not found|not enabled|Horizontal context-menu tool|Menu item .* is not visible|is not visible\/enabled/i.test(
        msg,
      );
    if (missingMenu) {
      await repo.closeOpenMenus().catch(() => {});
      return {
        applicable: false,
        reason: `Action "${action.label}" is not applicable on selected node "${nodeName}"`,
      };
    }
    throw e;
  }
}

/**
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} actionId
 * @param {ActionParams} [params]
 */
async function runAction(repo, actionId, params = {}) {
  const action = getAction(actionId);
  return action.run(repo, params);
}

module.exports = {
  ACTIONS,
  getAction,
  listActions,
  runAction,
  tryRunAction,
};
