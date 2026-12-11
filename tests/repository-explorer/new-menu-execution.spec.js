/**
 * Opens each New-menu action, asserts dialog title, then dismisses (no create proof).
 * Option list matches this TopTeam edition / Kitchen-Sink admin privileges.
 *
 * ChangeId : 2026-12-11-11-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Title honesty — opens then dismisses (not full create verification)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test } = require('./fixtures/test');

const NEW_MENU_ACTIONS = [
  ['Package', 'Create Package Wizard', 'Exit'],
  ['Folder', 'Create Folder', 'Cancel'],
  ['Clone Project', 'Clone Project Wizard', 'Exit'],
  ['Project', 'Create Project Wizard', 'Exit'],
  ['Project Group', 'Create Project Group Wizard', 'Exit'],
];

for (const [optionName, expectedTitle, closeBtn] of NEW_MENU_ACTIONS) {
  test(`New menu opens then dismisses: ${optionName}`, async ({
    repositoryExplorerReady: repo,
  }) => {
    await repo.selectNewMenuOption(optionName);
    await repo.verifyDialogTitle(expectedTitle);
    await repo.closeDialog(closeBtn);
  });
}
