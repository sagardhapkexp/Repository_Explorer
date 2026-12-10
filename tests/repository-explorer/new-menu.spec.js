const { test } = require('./fixtures/test');

test('verify New menu options', async ({
  testData,
  repositoryExplorerReady,
}) => {
  const expected = testData.new_menu_options || [];
  test.skip(!expected.length, "No 'new_menu_options' in testData");
  await repositoryExplorerReady.verifyNewMenuOptions(expected);
});
