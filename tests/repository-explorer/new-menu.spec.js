/**
 * Presence check: New menu lists expected option labels (not create/save proof).
 *
 * ChangeId : 2026-12-11-11-45-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Title honesty — presence of New menu options only
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test } = require('./fixtures/test');

test('New menu shows expected option labels', async ({
  testData,
  repositoryExplorerReady,
}) => {
  const expected = testData.new_menu_options || [];
  test.skip(!expected.length, "No 'new_menu_options' in testData");
  await repositoryExplorerReady.verifyNewMenuOptions(expected);
});
