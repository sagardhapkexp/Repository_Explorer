/**
 * Runs Create Package (single + multi) and Add Folder wizards in one test.
 * Continues after a failure so the final report lists every outcome.
 *
 * ChangeId : 2026-12-14-15-10-00
 * Changed Dt : 14-12-2026
 * Changed by : SagarD  
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : readyProjectRootForCreate + page-closed guard between wizards
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 */
const { test, expect } = require('./fixtures/test');
const { env, dismissScriptErrorIfPresent } = require('../../shared');
const {
  readyProjectRootForCreate,
} = require('../../helpers/repository-explorer/readyProjectRootForCreate');

test('complete New wizards: single package, multi package, folder', async ({
  testData,
  repositoryExplorerReady: repo,
}) => {
  test.setTimeout(300_000);
  const projectFromData =
    testData.project_to_select || env.projectName || 'Kitchen-Sink';
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const results = {};
  const errors = [];

  function assertPageOpen(step) {
    if (repo.page.isClosed()) {
      throw new Error(
        `Browser page closed before "${step}" — cannot continue wizards`,
      );
    }
  }

  async function recoverBetweenWizards() {
    await dismissScriptErrorIfPresent(repo.page).catch(() => {});
    await repo.forceCloseAllWindows().catch(() => {});
    await repo.waitForMaskToDisappear().catch(() => {});
    await repo.dismissIntroTourIfPresent().catch(() => {});
    assertPageOpen('recoverBetweenWizards');
    await readyProjectRootForCreate(repo, projectFromData);
  }

  async function verifyCreation(actionName, creationCall) {
    console.log(`\n--- Executing: '${actionName}' ---`);
    try {
      assertPageOpen(actionName);
      await readyProjectRootForCreate(repo, projectFromData);
      await creationCall();
      results[actionName] = 'PASSED';
      console.log(`>>> '${actionName}': PASSED`);
    } catch (e) {
      results[actionName] = 'FAILED';
      errors.push(`${actionName} Creation Error: ${e}`);
      console.log(`>>> '${actionName}': FAILED - ${e}`);
      try {
        if (!repo.page.isClosed()) {
          await repo.forceCloseAllWindows();
          await repo.waitForMaskToDisappear();
        }
      } catch {
        // Cleanup best-effort
      }
    }
  }

  await verifyCreation('Create Package (Single)', () =>
    repo.createSingleRecordPackage(`Single_ETP_Package_${suffix}`, 'Wireframes'),
  );
  await recoverBetweenWizards();

  await verifyCreation('Create Package (Multiple)', () =>
    repo.createMultipleRecordPackage(`Multi_ETP_Package_${suffix}`, [
      'Wireframes',
    ]),
  );
  await recoverBetweenWizards();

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
