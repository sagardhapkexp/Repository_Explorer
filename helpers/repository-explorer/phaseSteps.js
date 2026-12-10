/**
 * Thin phase helpers for the Repository Explorer serial journey.
 * Plain functions — no fixtures — so e2e.spec.js stays readable.
 *
 * ChangeId : 2026-12-09-16-50-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Wired accessibility checks from accessibilityMenus + accessibilityRunner
 *  - Import runAccessibilityCheck from accessibilityActions (setup/runner merged)
 * Status : Pending
 * Review Dt :
 */

const {
  PROJECT_TOOLBAR_CHECKS,
} = require('./accessibilityMenus');
const {
  runAccessibilityCheck,
} = require('./accessibilityActions');

const ACCESSIBILITY_CHECKS = PROJECT_TOOLBAR_CHECKS;

const NEW_MENU_ACTIONS = [
  ['Package', 'Create Package Wizard', 'Exit'],
  ['Folder', 'Create Folder', 'Cancel'],
  ['Clone Project', 'Clone Project Wizard', 'Exit'],
  ['Project', 'Create Project Wizard', 'Exit'],
  ['Project Group', 'Create Project Group Wizard', 'Exit'],
];

/**
 * Create single package, multi package, and folder on the current project node.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} projectName
 * @param {{ expect: import('@playwright/test').Expect }} asserts
 */
async function runCompleteWizards(repo, projectName, asserts) {
  const { expect } = asserts;
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const results = {};
  const errors = [];

  async function verifyCreation(actionName, creationCall) {
    console.log(`\n--- Executing: '${actionName}' ---`);
    try {
      await creationCall();
      results[actionName] = 'PASSED';
      console.log(`>>> '${actionName}': PASSED`);
    } catch (e) {
      results[actionName] = 'FAILED';
      errors.push(`${actionName} Creation Error: ${e}`);
      console.log(`>>> '${actionName}': FAILED - ${e}`);
      try {
        await repo.forceCloseAllWindows();
        await repo.waitForMaskToDisappear();
      } catch {
        // Cleanup best-effort
      }
    }
  }

  await verifyCreation('Create Package (Single)', () =>
    repo.createSingleRecordPackage(`Single_ETP_Package_${suffix}`, 'Wireframes'),
  );
  await repo.forceCloseAllWindows();
  await repo.waitForMaskToDisappear();
  await repo.selectProjectNodeInTree(projectName);

  await verifyCreation('Create Package (Multiple)', () =>
    repo.createMultipleRecordPackage(`Multi_ETP_Package_${suffix}`, [
      'Wireframes',
    ]),
  );
  await repo.forceCloseAllWindows();
  await repo.waitForMaskToDisappear();
  await repo.selectProjectNodeInTree(projectName);
  await repo.forceCloseAllWindows();
  await repo.waitForMaskToDisappear();
  await repo.dismissIntroTourIfPresent();
  await repo.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });

  await verifyCreation('Add Folder', () =>
    repo.createNewFolder(`Folder_${suffix}`),
  );

  console.log('\n' + '='.repeat(40));
  console.log('NEW WIZARDS COMPLETION REPORT');
  console.log('='.repeat(40));
  for (const [item, status] of Object.entries(results)) {
    console.log(`${item.padEnd(30)}: ${status}`);
  }
  console.log('='.repeat(40) + '\n');

  expect(
    errors,
    `Failures found in ${errors.length} creation workflows:\n${errors.join('\n')}`,
  ).toEqual([]);
}

/**
 * Open one New-menu action, assert dialog title, then close.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {[string, string, string]} action
 */
async function runNewMenuAction(repo, action) {
  const [optionName, expectedTitle, closeBtn] = action;
  await repo.selectNewMenuOption(optionName);
  await repo.verifyDialogTitle(expectedTitle);
  await repo.closeDialog(closeBtn);
}

module.exports = {
  ACCESSIBILITY_CHECKS,
  NEW_MENU_ACTIONS,
  runAccessibilityCheck,
  runCompleteWizards,
  runNewMenuAction,
};
