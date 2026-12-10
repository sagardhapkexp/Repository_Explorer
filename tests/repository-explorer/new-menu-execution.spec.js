/**
 * Opens each New-menu action and checks the dialog title, then closes it.
 * Option list matches this TopTeam edition / Kitchen-Sink admin privileges.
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
  test(`New menu opens: ${optionName}`, async ({
    repositoryExplorerReady: repo,
  }) => {
    await repo.selectNewMenuOption(optionName);
    await repo.verifyDialogTitle(expectedTitle);
    await repo.closeDialog(closeBtn);
  });
}
