
/**
 * Resolve Info Screen expected-menu clusters and contexts from JSON (TC-210080).
 * "Accessibility" here means menu/trigger presence — not WCAG.
 *
 * ChangeId : 2026-12-10-11-25-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : systemPackageNewMore expected label Text (UI) instead of Test
 *  - Aligned clusters/contexts to Repository Explorer Menu Options Inventory
 *  - Diagram package, Defects New, Integration AQM, Groups More; drop Folder/QA/Groups right-click
 *  - Removed package defaultName SysML Diagrams (Mind Map package_node only)
 *  - groupsShare cluster (no Export to ReqIF) for Group share menu
 *  - qaMore: drop Other Topic (not present on QA More in Kitchen-Sink)
 *  - defectsNew: Defect + Add Records in Bulk; softExpected Defects right-click
 *  - Added project_group + component_project contexts/clusters (TC-210080)
 *  - component_record New/Publish/More + component_package; Publish hard-fail on component_project
 *  - component_record: Publish on recordToolbar only; drop Derive Artifacts submenu (opens wizard)
 *  - component_project + component_record right_click (projectRightClick / rightClick)
 *  - Drop component_package More checks; primary Component right-click only on record
 *  - Clarify Info Screen menus (TC-210080), not WCAG
 *  - Removed all softExpected — every accessibility check hard-fails on missing options
 *  - Aligned projectMore/Integration/RightClick to live Kitchen-Sink captions
 *  - componentRecordRightClick + More/New aligned to live primary Component menus
 *  - Drop Other Topic from diagramPackageMore / horizontal tools; More uses Delete
 *  - component_record New: Reuse Component → from Catalog/from Project; More → Folder/Reuse Records
 *  - Horizontal tools: Move Down/Move To/Arrange/Search (enabled qtips); drop Move up / Move
 *  - Tab trigger Detail → Record Details (live caption)
 *  - OneView horizontal tools omit Search within (no child hierarchy)
 *  - INFO_SCREEN_CONTEXTS primary name; drop unused PROJECT_TOOLBAR_CHECKS (e2e phaseSteps removed)
 *  - OneView horizontal includes Move Down; skipped at runtime if last sibling
 *  - Horizontal Move Down: skip expected when node is last sibling (all nodes)
 *  - folderMore aligned to live Folder More (no Check In/Out / Promote to Library)
 *  - Defects: no Document View; right-click Delete/Copy only; horizontal tools no Search
 *  - package context: no defaultName (Mind Map via package_node create-if-missing only)
 *  - rightClickHorizontalTools: include Move Up (Ideas live toolbar)
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 */
const catalog = require('./infoScreenExpectedMenus.json');

const clusters = catalog.clusters || {};

/**
 * Resolve a cluster name to a copied string array.
 * @param {string} name
 * @returns {string[]}
 */
function resolveCluster(name) {
  const value = clusters[name];
  if (!Array.isArray(value)) {
    throw new Error(
      `infoScreenExpectedMenus.json: unknown cluster "${name}"`,
    );
  }
  return [...value];
}

/**
 * Resolve expected list from inline array or expectedCluster.
 * @param {object} check
 * @returns {string[]|null|undefined}
 */
function resolveExpected(check) {
  if (Object.prototype.hasOwnProperty.call(check, 'expectedCluster')) {
    return resolveCluster(check.expectedCluster);
  }
  if (Object.prototype.hasOwnProperty.call(check, 'expected')) {
    return check.expected === null ? null : [...(check.expected || [])];
  }
  return undefined;
}

/**
 * Resolve submenus: values may be inline arrays or cluster name strings.
 * @param {object|undefined} submenus
 * @returns {object|undefined}
 */
function resolveSubmenus(submenus) {
  if (submenus == null) return undefined;
  const resolved = {};
  for (const [parent, value] of Object.entries(submenus)) {
    if (typeof value === 'string') {
      resolved[parent] = resolveCluster(value);
    } else if (Array.isArray(value)) {
      resolved[parent] = [...value];
    } else {
      resolved[parent] = value;
    }
  }
  return resolved;
}

/**
 * Build one runner-ready check from JSON definition.
 * @param {object} check
 * @returns {object}
 */
function resolveCheck(check) {
  const resolved = {
    id: check.id,
    surface: check.surface,
  };
  if (check.trigger) {
    resolved.trigger = { ...check.trigger };
  }
  if (Object.prototype.hasOwnProperty.call(check, 'softExpected')) {
    resolved.softExpected = check.softExpected;
  }

  const expected = resolveExpected(check);
  if (expected !== undefined) {
    resolved.expected = expected;
  }

  const submenus = resolveSubmenus(check.submenus);
  if (submenus !== undefined) {
    resolved.submenus = submenus;
  }

  return resolved;
}

/**
 * Build runner-ready contexts from the JSON catalog.
 * @returns {object[]}
 */
function buildContexts() {
  return (catalog.contexts || []).map((context) => ({
    id: context.id,
    node: context.node
      ? {
          nameKey: context.node.nameKey,
          defaultName: context.node.defaultName,
          reviewTypeHint: context.node.reviewTypeHint,
        }
      : null,
    checks: (context.checks || []).map(resolveCheck),
  }));
}

const INFO_SCREEN_CONTEXTS = buildContexts();
/** @deprecated Use INFO_SCREEN_CONTEXTS */
const ACCESSIBILITY_CONTEXTS = INFO_SCREEN_CONTEXTS;

/**
 * Resolve node name from testData override or context default.
 * @param {object} context
 * @param {object} [testData]
 * @returns {string}
 */
function resolveNodeName(context, testData = {}) {
  if (!context.node) return '';
  const fromData = testData[context.node.nameKey];
  if (fromData != null && String(fromData).trim() !== '') {
    return String(fromData).trim();
  }
  return context.node.defaultName || '';
}

const SHARE_CLUSTER = resolveCluster('share');
const PRINT_CUSTOMIZE_CLUSTER = resolveCluster('printCustomize');
const EDITOR_MODE_SUBMENU = resolveCluster('editorMode');
const RECORD_MORE_BASE = resolveCluster('recordMoreBase');
const FOLDER_MORE = resolveCluster('folderMore');
const QA_MORE = resolveCluster('qaMore');
const ONEVIEW_MORE = resolveCluster('oneviewMore');
const RIGHT_CLICK_EXPECTED = resolveCluster('rightClick');
const RIGHT_CLICK_HORIZONTAL_TOOLS = resolveCluster(
  'rightClickHorizontalTools',
);
const RIGHT_CLICK_SUBMENUS = {
  'Expand To|Expand': resolveCluster('rightClickExpand'),
};
const TAB_MORE_OPTIONS = resolveCluster('tabMoreOptions');
const PROJECT_NEW_OPTIONS = resolveCluster('projectNew');
const PROJECT_TOOLS_OPTIONS = resolveCluster('projectTools');
const PROJECT_IMPORT_OPTIONS = resolveCluster('projectImport');
const PROJECT_SHARE_OPTIONS = resolveCluster('projectShare');

module.exports = {
  SHARE_CLUSTER,
  PRINT_CUSTOMIZE_CLUSTER,
  EDITOR_MODE_SUBMENU,
  RECORD_MORE_BASE,
  FOLDER_MORE,
  QA_MORE,
  ONEVIEW_MORE,
  RIGHT_CLICK_EXPECTED,
  RIGHT_CLICK_SUBMENUS,
  RIGHT_CLICK_HORIZONTAL_TOOLS,
  TAB_MORE_OPTIONS,
  PROJECT_NEW_OPTIONS,
  PROJECT_TOOLS_OPTIONS,
  PROJECT_IMPORT_OPTIONS,
  PROJECT_SHARE_OPTIONS,
  INFO_SCREEN_CONTEXTS,
  ACCESSIBILITY_CONTEXTS,
  resolveNodeName,
};
