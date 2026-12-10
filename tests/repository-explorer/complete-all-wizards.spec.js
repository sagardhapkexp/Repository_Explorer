/**
 * Runs Create Package (single + multi) and Add Folder wizards in one test.
 * Continues after a failure so the final report lists every outcome.
 */
const { test, expect } = require('./fixtures/test');
const { env } = require('../../shared');

test('complete New wizards: single package, multi package, folder', async ({
  testData,
  repositoryExplorerReady: repo,
}) => {
  const projectFromData =
    testData.project_to_select || env.projectName || 'Kitchen-Sink';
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
  await repo.selectProjectNodeInTree(projectFromData);

  await verifyCreation('Create Package (Multiple)', () =>
    repo.createMultipleRecordPackage(`Multi_ETP_Package_${suffix}`, [
      'Wireframes',
    ]),
  );
  await repo.forceCloseAllWindows();
  await repo.waitForMaskToDisappear();
  await repo.selectProjectNodeInTree(projectFromData);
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
});
