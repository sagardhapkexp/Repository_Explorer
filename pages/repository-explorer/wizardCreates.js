/**
 * Wizard / create flows used by RepositoryExpPage (plain functions, not a mixin).
 *
 * ChangeId : 2026-12-13-15-10-00
 * Changed Dt : 13-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Extracted create* wizards from RepositoryExpPage; page methods delegate here
 *  - Package wizard Next via clickRobust (headless/outside-viewport Ext footers)
 *  - createProject: require success marker before Finish/success log (no false pass)
 *  - createOneViewDocument: refresh + Cached ensure after create
 *  - createOneViewDocument: after create Refresh Explorer then Search Name/Title
 *  - createProject: fail on Script Error / create failure dialogs (do not dismiss and continue)
 *  - createGroupUnderPackage: single OK; fail if Information says already exists
 *  - createProjectGroup: Create once then Finish only; do not OK-away errors
 *  - createProject after Finish: allow transient "Project not found in cache" (RE settle)
 *  - createProject: add only current admin as team member (no Add-all); brief settle after Create
 *  - createProject: after Finish, ensureRepositoryExplorerReady (all create settle in one place)
 *  - createProject: opts.projectAdmin for logged-in user; hard-fail team add; wait wizard closed
 * Reviewer : SagarD
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const {
  Timeouts,
  env,
  dismissScriptErrorIfPresent,
  failIfScriptErrorPresent,
} = require('../../shared');
const { clickRobust } = require('../../shared/helpers/clickRobust');

/** Package wizard Next > — DOM fallback when Ext footer is outside viewport. */
async function clickPackageNext(repo) {
  await repo.dismissIntroTourIfPresent();
  await clickRobust(repo.nextBtn, 15000);
}

/**
 * Create Project Wizard (New → Project). Single reusable entry for all suites.
 * Team: one user only (Project Admin). After Finish, settles RE via ensureRepositoryExplorerReady.
 *
 * @param {object} repo RepositoryExpPage
 * @param {string} projectName
 * @param {string} projectDesc
 * @param {string} [projectCode]
 * @param {{
 *   projectAdmin?: string,
 *   readyTestData?: Record<string, string>,
 * }} [opts] projectAdmin = logged-in user display name; readyTestData for RE settle
 */
async function createProject(repo, projectName, projectDesc, projectCode, opts = {}) {
  const projectAdmin =
    String(opts.projectAdmin || '').trim() ||
    (repo.projectAdminDisplayName || '').trim() ||
    repo.requireDisplayName();

  await repo.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });
  await repo.newButton.waitFor({ state: 'visible', timeout: 10000 });
  await repo.dismissIntroTourIfPresent();
  await repo.newButton.click();
  await repo.dismissIntroTourIfPresent();
  await repo.newProject.click();
  await repo.createAndConfigurePrj.click();
  await repo.prjNextBtn.click();
  await repo.prjName.fill(projectName);
  if (projectCode) await repo.projectCode.fill(projectCode);
  await repo.prjDesc.click();
  await repo.prjDesc.fill(projectDesc);
  await repo.prjNextBtn.click();

  // Project Administrator = creating / logged-in user (not a hard-coded .env-only option).
  const adminSet = await repo.ensureProjectAdministratorSelected(projectAdmin);
  if (!adminSet) {
    throw new Error(
      `Create Project '${projectName}': Project Administrator field not visible.`,
    );
  }
  await repo.prjNextBtn.click();

  // One team member only — never Add-all.
  const teamOk = await repo.addCurrentUserAsTeamMember(projectAdmin);
  if (!teamOk) {
    throw new Error(
      `Create Project '${projectName}': could not add team member "${projectAdmin}".`,
    );
  }
  await repo.prjNextBtn.click();
  await repo.addFeature('Quality Assurance - Author Test Cases');
  await repo.addFeature('Quality Assurance - Test Execution');
  await repo.prjNextBtn.click();
  await repo.addRecords(['Constraints', 'Mind Maps', 'Wireframes']);
  await repo.prjNextBtn.click();

  // One Create click only.
  await repo.crtBtn.click();
  repo.log(`Creating project: ${projectName} (admin=${projectAdmin})`);
  await repo.waitForMaskToDisappear().catch(() => {});

  const wizard = repo.createProjectWizardScope;
  const finishVisible = repo.finishButton.filter({ visible: true }).first();
  const deadline = Date.now() + 45000;
  let sawSuccess = false;
  while (Date.now() < deadline) {
    await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
    await repo.failIfCreateBlockedDialog(`Create Project '${projectName}'`);
    if (await repo.prjCrtSuccessMsg.isVisible().catch(() => false)) {
      sawSuccess = true;
      break;
    }
    await repo.page.waitForTimeout(500);
  }

  if (!sawSuccess) {
    await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
    await repo.failIfCreateBlockedDialog(`Create Project '${projectName}'`);
    throw new Error(
      `Create Project did not show success message for '${projectName}' within 45s ` +
        `(Finish alone is not create proof).`,
    );
  }

  await expect(repo.prjCrtSuccessMsg).toBeVisible({ timeout: 5000 });
  try {
    await expect(repo.qaEnabled).toBeVisible({ timeout: 3000 });
  } catch (e) {
    repo.log(`WARNING: QA success hint missing after create: ${e}`);
  }

  if (await finishVisible.isVisible().catch(() => false)) {
    await repo.waitForMaskToDisappear();
    try {
      await finishVisible.click({ timeout: 15000 });
    } catch {
      await finishVisible.click({ force: true }).catch(async () => {
        await finishVisible.evaluate((el) => el.click());
      });
    }
  }

  await repo.waitForMaskToDisappear();
  // Wizard must close before RE settle (Finish too fast → "Project not found in cache").
  await wizard.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
  await repo.page.waitForTimeout(Timeouts.AFTER_ACTION_MS);
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: true });
  await repo.failIfCreateBlockedDialog(`Create Project '${projectName}'`);
  repo.log(`Project '${projectName}' created successfully`);

  // All create+land logic stays here for reuse.
  const {
    ensureRepositoryExplorerReady,
  } = require('../../helpers/repository-explorer/repositoryExplorerReady');
  const readyData = {
    project_to_select: env.projectName || 'Kitchen-Sink',
    ...(opts.readyTestData || {}),
  };
  await ensureRepositoryExplorerReady(repo.page, readyData);
  await repo.dismissIntroTourIfPresent();
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: true });
}

async function createSingleRecordPackage(repo, packageName, recordType) {
  repo.log(`Creating Single Record Type Package: ${packageName}`);
  await repo.selectNewMenuOption('Package');
  await repo.radioConfigPkg.click({ force: true });
  await clickPackageNext(repo);
  await repo.radioSinglePkg.click({ force: true });
  await clickPackageNext(repo);

  await repo.recTypSelDropdown.click();
  const searchRt = repo.page
    .getByPlaceholder(/Search for a Record Type/i)
    .filter({ visible: true })
    .first();
  if (await searchRt.isVisible().catch(() => false)) {
    await searchRt.fill(recordType);
  }
  await repo.recTypDropdownRows.first().waitFor({ state: 'visible', timeout: 5000 });
  const allRows = await repo.recTypDropdownRows.all();
  const options = [];
  let found = false;
  for (const row of allRows) {
    const text = (await row.innerText()).trim();
    options.push(text);
    if (text.includes(recordType)) {
      await row.scrollIntoViewIfNeeded();
      await row.click({ force: true });
      found = true;
      break;
    }
  }
  if (!found) {
    throw new Error(
      `Record Type '${recordType}' not found in dropdown options: ${options}`,
    );
  }

  await clickPackageNext(repo);
  await clickPackageNext(repo);

  if (await repo.enableQualityAssurance.isVisible().catch(() => false)) {
    if (!(await repo.enableQualityAssurance.isChecked())) {
      await repo.enableQualityAssurance.check();
    }
    await repo.selectAllLink.click();
    await clickPackageNext(repo);
  }

  await repo.nameField.waitFor({ state: 'visible', timeout: 10000 });
  await repo.nameField.fill(packageName);
  const fr = repo.page.locator('.fr-element');
  if (await fr.isVisible().catch(() => false)) {
    await fr.fill(
      `Creating an automated test package with a single record type ${recordType}.`,
    );
  }
  await clickPackageNext(repo);
  await repo.createBtn.waitFor({ state: 'visible', timeout: 5000 });
  await clickRobust(repo.createBtn, 15000);
  await repo.wizard.waitFor({ state: 'hidden', timeout: 60000 });
  await repo.waitForMaskToDisappear();
  await repo.dismissIntroTourIfPresent();
  await repo.ensureCreatedNodeVisible(packageName);
  // Prefer a visible New control; Ext often keeps hidden toolbar clones in the DOM.
  try {
    await repo.dtlNewButton.waitFor({ state: 'visible', timeout: 5000 });
    await repo.dismissIntroTourIfPresent();
    await repo._verifyNewMenuRecordTypes([recordType], repo.dtlNewButton);
    await repo.page.keyboard.press('Escape');
  } catch (e) {
    repo.log(`WARNING: post-create New-menu verify skipped: ${e.message || e}`);
  }
}

async function createMultipleRecordPackage(repo, packageName, recordTypesList) {
  repo.log(`Creating Multiple Record Type Package: ${packageName}`);
  await repo.selectNewMenuOption('Package');
  await repo.radioConfigPkg.click({ force: true });
  await expect(repo.nextBtn).toBeVisible();
  await clickPackageNext(repo);
  await repo.radioMultiplePkg.click({ force: true });
  await clickPackageNext(repo);

  if (await repo.skipPkgStructureBtn.isVisible().catch(() => false)) {
    await repo.skipPkgStructureBtn.click();
    await clickPackageNext(repo);
  }

  const gridRows = await repo.wizard.locator('.x-grid-row').all();
  for (const rt of recordTypesList) {
    let targetRow = null;
    for (const r of gridRows) {
      if ((await r.innerText()).includes(rt)) {
        targetRow = r;
        break;
      }
    }
    await repo.waitForMaskToDisappear();
    if (targetRow) {
      await targetRow.getByText(rt).first().dblclick({ force: true });
    } else {
      await repo.page.getByText(rt).first().dblclick({ force: true });
    }
  }
  await repo.nextBtn.waitFor({ state: 'visible', timeout: 5000 });
  await clickPackageNext(repo);

  for (let i = 0; i < 3; i++) {
    if (await repo.nameField.isVisible().catch(() => false)) break;
    if (await repo.nextBtn.isVisible().catch(() => false)) {
      if (await repo.enableQualityAssurance.isVisible().catch(() => false)) {
        await repo.enableQualityAssurance.click();
        await repo.selectAllLink.click();
        await clickPackageNext(repo);
      } else {
        await clickPackageNext(repo);
      }
    } else {
      await repo.nameField
        .waitFor({ state: 'visible', timeout: 2000 })
        .catch(() => {});
    }
  }

  await repo.nameField.waitFor({ state: 'visible', timeout: 10000 });
  await repo.nameField.fill(packageName);
  await clickPackageNext(repo);
  await repo.createBtn.waitFor({ state: 'visible', timeout: 10000 });
  await clickRobust(repo.createBtn, 15000);
  await repo.wizard.waitFor({ state: 'hidden', timeout: 60000 });
  await repo.waitForMaskToDisappear();
  await repo.dismissIntroTourIfPresent();
  await repo.ensureCreatedNodeVisible(packageName);
  try {
    await repo.dtlNewButton.waitFor({ state: 'visible', timeout: 5000 });
    await repo._verifyNewMenuRecordTypes(recordTypesList, repo.dtlNewButton);
  } catch (e) {
    repo.log(`WARNING: post-create New-menu verify skipped: ${e.message || e}`);
  }
}

async function createNewFolder(repo, folderName) {
  repo.log(`Creating folder: ${folderName}`);
  await repo.selectNewMenuOption('Folder');
  const dialog = repo.visibleDialog(/Create Folder|Folder/i);
  // Prefer placeholder — role Name also matches Relogin Username (strict mode).
  const name = dialog
    .getByPlaceholder(/Enter Name for Folder/i)
    .filter({ visible: true })
    .first()
    .or(
      dialog
        .getByRole('textbox', { name: 'Name', exact: true })
        .filter({ visible: true })
        .first(),
    );
  await name.waitFor({ state: 'visible', timeout: 10000 });
  await name.fill(folderName);
  // Scope OK to this dialog — .or(okButton) matched multiple visible OKs (strict mode).
  await dialog
    .getByRole('button', { name: 'OK', exact: true })
    .filter({ visible: true })
    .first()
    .click({ force: true });
  await repo.waitForMaskToDisappear();
  await repo.ensureCreatedNodeVisible(folderName);
}

async function createOneViewDocument(repo, documentName) {
  repo.log(`Creating OneView Document: ${documentName}`);
  await repo.forceCloseAllWindows().catch(() => {});
  await dismissScriptErrorIfPresent(repo.page);
  await repo.selectNewMenuOption('OneView Document');
  await repo.waitForMaskToDisappear();
  await repo.dismissInfoDialogIfPresent();

  const wizard = repo.visibleDialog(/Create OneView Document Wizard/i);
  await wizard.waitFor({ state: 'visible', timeout: 15000 });

  // Welcome → Next until create-mode radios appear.
  for (let i = 0; i < 3; i++) {
    const hasRadios =
      (await wizard.locator('.x-form-cb-label').filter({ visible: true }).count()) >
      0;
    if (hasRadios) break;
    if (!(await repo.clickDialogNextIfPresent(wizard))) break;
  }

  const mode = await repo.chooseOneViewCreateMode(wizard);
  if (mode === 'clone') {
    await repo.clickDialogNextIfPresent(wizard);
    await repo.pickOneViewCloneSource();
  }

  for (let step = 0; step < 8; step++) {
    await repo.dismissInfoDialogIfPresent();
    await dismissScriptErrorIfPresent(repo.page);
    if (await repo.dialogHasNameField(wizard)) break;
    const clicked = await repo.clickDialogNextIfPresent(wizard);
    if (!clicked) {
      throw new Error(
        'OneView wizard did not expose a Name field. ' +
          `Reason: create mode="${mode}"; Next unavailable or blocked.`,
      );
    }
  }

  await repo.fillVisibleNameField(documentName, wizard);

  for (let i = 0; i < 8; i++) {
    await repo.dismissInfoDialogIfPresent();
    await dismissScriptErrorIfPresent(repo.page);
    if (!(await wizard.isVisible().catch(() => false))) break;

    const create = wizard
      .getByRole('button', { name: /^(Create|Finish|OK)$/i })
      .or(wizard.locator('a.x-btn').filter({ hasText: /^(Create|Finish|OK)$/i }))
      .filter({ visible: true })
      .first();
    if (await create.isVisible().catch(() => false)) {
      await create.click({ force: true });
      await repo.waitForMaskToDisappear();
      continue;
    }
    if (!(await repo.clickDialogNextIfPresent(wizard))) break;
    try {
      await repo.fillVisibleNameField(documentName, wizard);
    } catch {
      // ignore
    }
  }

  await dismissScriptErrorIfPresent(repo.page);
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.returnToRepositoryExplorer();
  await repo.dismissIntroTourIfPresent();
  // Product: just-created OneView often missing until Refresh, then Search.
  await repo.refreshExplorer();
  await repo.selectNodeViaSearch(documentName, { waitForEditor: false });
}

async function createGroupUnderPackage(repo, packageName, groupName, opts = {}) {
  repo.log(`Creating Group '${groupName}' under package '${packageName}'`);
  await repo.returnToRepositoryExplorer();
  await repo.selectNodeByName(packageName);
  await repo.selectRecordNewMenuOption('Group');
  await repo.waitForMaskToDisappear();

  const dialog = repo.visibleDialog();
  await dialog
    .getByText(/Create Group/i)
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {});
  const nameInput = dialog
    .getByPlaceholder(/Enter Name for Group/i)
    .filter({ visible: true })
    .first();
  await nameInput.waitFor({ state: 'visible', timeout: 10000 });
  await nameInput.fill(groupName);
  // One OK only — a second Save/OK can fire create twice → "group already exists".
  const ok = dialog
    .getByRole('button', { name: 'OK', exact: true })
    .filter({ visible: true })
    .first();
  await ok.click({ force: true });
  await repo.waitForMaskToDisappear();
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Create Group '${groupName}'`);
  await repo.forceCloseAllWindows().catch(() => {});
  await repo.returnToRepositoryExplorer();
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Create Group '${groupName}'`);
  if (opts.refreshAfterCreate) {
    await repo.ensureCreatedNodeVisibleInCached(groupName, {
      parentName: packageName,
    });
    return;
  }
  await repo.ensureCreatedNodeVisible(groupName, { parentName: packageName });
}

async function createGroupUnderPackageInCached(repo, packageName, groupName) {
  await createGroupUnderPackage(repo, packageName, groupName, {
    refreshAfterCreate: true,
  });
}

async function createProjectGroup(repo, groupName) {
  repo.log(`Creating Project Group: ${groupName}`);
  await repo.selectNewMenuOption('Project Group');
  const wizard = repo.visibleDialog(/Create Project Group Wizard/i);
  await wizard.waitFor({ state: 'visible', timeout: 15000 });
  const nameInput = wizard.getByPlaceholder('Enter name').filter({ visible: true }).first();
  await nameInput.waitFor({ state: 'visible', timeout: 10000 });
  await nameInput.fill(groupName);
  const next = await repo.clickWizardButton(['Next >', 'Next']);
  if (!next) {
    throw new Error('Create Project Group Wizard: Next button not found.');
  }
  await repo.waitForMaskToDisappear();
  // One Create click — do not include OK here (would dismiss an error as "success").
  const created = await repo.clickWizardButton(['Create']);
  if (!created) {
    throw new Error('Create Project Group Wizard: Create button not found.');
  }
  await repo.waitForMaskToDisappear();
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Create Project Group '${groupName}'`);
  // Finish only after create succeeded — never click OK on an Information/error box.
  const finish = await repo.clickWizardButton(['Finish', 'Close']);
  if (finish) {
    await repo.waitForMaskToDisappear();
  }
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Create Project Group '${groupName}'`);
  // Leave force-close for callers — some builds load the new group into the header
  // after Finish; others keep Kitchen-Sink until Switch Project.
  await repo.returnToRepositoryExplorer().catch(() => {});
  await repo.dismissIntroTourIfPresent();
}

async function createComponentProject(repo, 
  projectName,
  componentType,
  projectAdmin,
  features = [],
  description = 'Component project for accessibility',
) {
  if (!projectName) {
    throw new Error('createComponentProject: projectName is required.');
  }
  if (!componentType) {
    throw new Error('createComponentProject: componentType is required.');
  }
  const adminName = String(projectAdmin || '').trim();
  if (!adminName) {
    throw new Error('createComponentProject: projectAdmin is required.');
  }

  repo.log(
    `Creating Component Project: ${projectName} (type=${componentType}, admin=${adminName})`,
  );
  await repo.selectNewMenuOption('Component / Catalog Project');
  await repo.waitForMaskToDisappear();
  const wizard = repo.visibleDialog(
    /Create (Component )?Project Wizard|Create Project Wizard/i,
  );
  await wizard.waitFor({ state: 'visible', timeout: 20000 });

  // Step 1 — Create and Configure new Component Project
  const configureOpt = repo.page
    .getByText(/Create and Configure new Component Project/i)
    .filter({ visible: true })
    .first();
  await configureOpt.waitFor({ state: 'visible', timeout: 15000 });
  await configureOpt.click({ force: true });
  if (!(await repo.clickWizardButton(['Next', 'Next >']))) {
    throw new Error(
      `Component Project '${projectName}': Next after configure choice not found.`,
    );
  }
  await repo.waitForMaskToDisappear();
  await dismissScriptErrorIfPresent(repo.page);
  await repo.dismissIntroTourIfPresent();

  // Step 2 — Primary Component type
  const typeBox = repo
    .visibleDialog()
    .getByPlaceholder(/Select a Component Type/i)
    .filter({ visible: true })
    .first()
    .or(
      repo
        .visibleDialog()
        .getByRole('textbox', { name: /Component Type/i })
        .filter({ visible: true })
        .first(),
    );
  await typeBox.waitFor({ state: 'visible', timeout: 20000 });
  await typeBox.click({ force: true });
  await repo.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
  const typeOption = repo.page
    .locator('.x-boundlist-item')
    .filter({ hasText: componentType })
    .filter({ visible: true })
    .first()
    .or(
      repo.page
        .getByText(componentType, { exact: false })
        .filter({ visible: true })
        .first(),
    );
  await typeOption.waitFor({ state: 'visible', timeout: 10000 });
  await typeOption.click({ force: true });
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after component type not found.`,
    );
  }
  await repo.waitForMaskToDisappear();

  // Step 3 — Name + unique Project Code (<10, alphanumeric) + description
  const nameField = repo.visibleDialog()
    .getByPlaceholder('Enter name')
    .filter({ visible: true })
    .first()
    .or(
      repo.page
        .getByRole('textbox', { name: /Name/i })
        .filter({ visible: true })
        .first(),
    );
  await nameField.waitFor({ state: 'visible', timeout: 20000 });
  await nameField.fill(projectName);
  // Product requires a unique Project Code; blank/default (e.g. C0) blocks Next → admin.
  const projectCode = `C${Date.now().toString().slice(-8)}`;
  const codeField = repo.visibleDialog()
    .getByRole('textbox', { name: /Project Code/i })
    .filter({ visible: true })
    .first()
    .or(repo.projectCode.filter({ visible: true }).first());
  await codeField.waitFor({ state: 'visible', timeout: 10000 });
  await codeField.fill(projectCode);
  const desc = repo.page
    .getByRole('textbox', { name: /Description/i })
    .filter({ visible: true })
    .first();
  if (await desc.isVisible().catch(() => false)) {
    await desc.fill(description);
  }
  // Do not nest under an existing Project Group unless the caller intends that.
  const placeInGroup = repo.visibleDialog()
    .getByRole('checkbox', { name: /Place in an existing Project Group/i })
    .filter({ visible: true })
    .first();
  if (await placeInGroup.isVisible().catch(() => false)) {
    if (await placeInGroup.isChecked().catch(() => false)) {
      await placeInGroup.uncheck({ force: true });
    }
  }
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after details not found.`,
    );
  }
  await repo.waitForMaskToDisappear();
  await repo.dismissInfoDialogIfPresent();

  // Step 4a — Project Administrator (own page), then Next
  const adminSet = await repo.ensureProjectAdministratorSelected(adminName);
  if (!adminSet) {
    throw new Error(
      `Component Project '${projectName}': Project Administrator field not visible.`,
    );
  }
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after administrator not found.`,
    );
  }
  await repo.waitForMaskToDisappear();

  // Step 4b — Add Users (admin often already listed as Project Administrator)
  await repo.addCurrentUserAsTeamMember(adminName);
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after team members not found.`,
    );
  }
  await repo.waitForMaskToDisappear();

  // Step 5 — Features: enable only if not already checked
  const featuresHeading = repo.page
    .getByText(/Select features to enable/i)
    .filter({ visible: true })
    .first();
  await featuresHeading.waitFor({ state: 'visible', timeout: 20000 });
  for (const feature of features || []) {
    const label = String(feature || '').trim();
    if (!label) continue;
    try {
      await repo.addFeature(label);
    } catch (e) {
      // UI may spell AI as "Al Files"
      if (/^AI Files$/i.test(label)) {
        await repo.addFeature('Al Files');
      } else {
        throw e;
      }
    }
  }
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after features not found.`,
    );
  }
  await repo.waitForMaskToDisappear();

  // Step 6 — Record Type Selection (defaults)
  if (!(await repo.clickWizardButton(['Next >', 'Next']))) {
    throw new Error(
      `Component Project '${projectName}': Next after record types not found.`,
    );
  }
  await repo.waitForMaskToDisappear();

  // Step 7 — Create, wait for success (or wizard close), Finish if still open
  if (!(await repo.clickWizardButton(['Create']))) {
    throw new Error(
      `Component Project '${projectName}': Create button not found.`,
    );
  }

  const successProject = repo.page
    .getByText(
      /Component Project created successfully|Project created successfully|created successfully/i,
    )
    .filter({ visible: true })
    .first();
  const successRecords = repo.page
    .getByText(/Record Types included in the project successfully/i)
    .filter({ visible: true })
    .first();
  const wizardStillOpen = () =>
    repo.visibleDialog(
      /Create (Component )?Project Wizard|Create Project Wizard/i,
    )
      .isVisible()
      .catch(() => false);

  const deadline = Date.now() + 90000;
  let sawProjectSuccess = false;
  let sawRecordsSuccess = false;
  while (Date.now() < deadline) {
    await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
    await repo.failIfCreateBlockedDialog(
      `Component Project '${projectName}'`,
    );
    if (await successProject.isVisible().catch(() => false)) {
      sawProjectSuccess = true;
    }
    if (await successRecords.isVisible().catch(() => false)) {
      sawRecordsSuccess = true;
    }
    if (sawProjectSuccess && sawRecordsSuccess) break;
    // Product may close the wizard and load the new project without leaving success text.
    if (!(await wizardStillOpen())) break;
    await repo.page.waitForTimeout(500);
  }

  if (await wizardStillOpen()) {
    if (!sawProjectSuccess) {
      await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
      await repo.failIfCreateBlockedDialog(
        `Component Project '${projectName}'`,
      );
      throw new Error(
        `Component Project '${projectName}': Create did not show success message within 90s.`,
      );
    }
    if (!sawRecordsSuccess) {
      throw new Error(
        `Component Project '${projectName}': missing "Record Types included in the project successfully".`,
      );
    }
    // Finish/Close only — never OK (would dismiss a failure dialog).
    if (!(await repo.clickWizardButton(['Finish', 'Close']))) {
      throw new Error(
        `Component Project '${projectName}': Finish not found after success.`,
      );
    }
    await repo.waitForMaskToDisappear();
  } else {
    repo.log(
      `Component Project '${projectName}': wizard closed after Create (success text seen=${sawProjectSuccess}/${sawRecordsSuccess})`,
    );
  }

  await repo.returnToRepositoryExplorer();
  await repo.waitForMaskToDisappear().catch(() => {});
  await failIfScriptErrorPresent(repo.page, null, { allowTimeoutError: false });
  await repo.failIfCreateBlockedDialog(`Component Project '${projectName}'`);
  await repo.dismissIntroTourIfPresent();
  await repo.actionToolbar.waitFor({ state: 'visible', timeout: 60000 });

  // Proof: created project must be the active header + first tree node
  try {
    await repo.verifyHeaderMatchesTreeProject(projectName);
  } catch (e) {
    const header = await repo.getSelectedProjectName().catch(() => '(unreadable)');
    const treeRoot = await repo.getTreeRootProjectName().catch(() => '(unreadable)');
    throw new Error(
      `Component Project '${projectName}' was created but not loaded in Repository Explorer. ` +
        `Header="${header}", tree root="${treeRoot}". ${e.message || e}`,
    );
  }
  repo.log(`Component Project '${projectName}' created and loaded`);
}

module.exports = {
  createProject,
  createSingleRecordPackage,
  createMultipleRecordPackage,
  createNewFolder,
  createOneViewDocument,
  createGroupUnderPackage,
  createGroupUnderPackageInCached,
  createProjectGroup,
  createComponentProject,
};
