/**
 * Traceability widget: create a traced record from the current record.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Dismiss intro/info dialogs; fall back to first available traced record type when Test Case is missing
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const {
  locators: { INTRO_SKIP_BUTTON },
  clickRobust,
} = require('../../shared');

class TraceabilityPage {
  constructor(page) {
    this.page = page;

    this.traceabilityTab = page.locator(
      "a[role='button'][data-qtip='Traceability']",
    );
    this.createTracedRecordButton = page.getByRole('button', {
      name: 'Create Traced Record',
      exact: true,
    });
    this.testCaseMenuItem = page.getByRole('menuitem', {
      name: 'Test Case',
      exact: true,
    });
    this.testCaseNameInput = page.getByPlaceholder(
      'Enter a Name for the Test Case',
    );
    this.saveButton = page.getByRole('button', {
      name: 'Save',
      exact: true,
    });
    this.introTourButton = page.locator(INTRO_SKIP_BUTTON);
    this.quickExplorerDialog = page.getByRole('dialog', {
      name: 'Quick Explorer',
    });
    this.testCasesPackageNode = this.quickExplorerDialog
      .getByText(/Test Cases/i)
      .first();
    this.quickExplorerOkButton = this.quickExplorerDialog.getByRole('button', {
      name: 'OK',
      exact: true,
    });
    this.linkCreatedMessage = page.getByText('Link created successfully');
  }

  async _dismissIntro(timeout = 2000) {
    try {
      await this.introTourButton.waitFor({ state: 'visible', timeout });
      await this.introTourButton.click();
      await this.introTourButton
        .waitFor({ state: 'hidden', timeout: 2000 })
        .catch(() => {});
    } catch {
      // Intro tour not shown
    }
  }

  async _dismissInfoDialogs() {
    for (let i = 0; i < 3; i++) {
      const ok = this.page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'OK', exact: true });
      if (!(await ok.isVisible().catch(() => false))) break;
      await ok.click().catch(() => {});
      await this.page.waitForTimeout(300);
    }
  }

  async _dismissGettingStarted() {
    const tour = this.page.getByRole('dialog').filter({
      hasText: /Getting Started with Traceability/i,
    });
    if (!(await tour.isVisible().catch(() => false))) return;

    for (let i = 0; i < 6; i++) {
      if (!(await tour.isVisible().catch(() => false))) return;
      const skip = tour.getByRole('button', { name: /Skip|Close|Done/i }).first();
      if (await skip.isVisible().catch(() => false)) {
        await skip.click().catch(() => {});
        break;
      }
      const next = tour.getByRole('button', { name: /Next/i }).first();
      if (await next.isVisible().catch(() => false)) {
        await next.click().catch(() => {});
        await this.page.waitForTimeout(300);
        continue;
      }
      break;
    }
    await this._dismissIntro(1000);
  }

  async createTraceRecord(testCaseName) {
    await this._dismissIntro(2000);
    await this._dismissGettingStarted();
    await this._dismissInfoDialogs();

    // STEP 1: OPEN TRACEABILITY AND CREATE TRACED RECORD
    await this.traceabilityTab.click();
    await this._dismissIntro(1500);
    await this._dismissGettingStarted();
    await this.createTracedRecordButton.click({ force: true });

    const testCaseVisible = await this.testCaseMenuItem
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);

    if (testCaseVisible) {
      await this.testCaseMenuItem.click();
      await this._dismissInfoDialogs();

      // STEP 2: NAME AND SAVE THE TEST CASE
      await this.testCaseNameInput.click();
      await this.testCaseNameInput.fill(testCaseName);
      await this.saveButton.click();

      // STEP 3: CHOOSE DESTINATION PACKAGE
      await this.quickExplorerDialog.waitFor({ state: 'visible', timeout: 15000 });
      await this.testCasesPackageNode.waitFor({
        state: 'visible',
        timeout: 15000,
      });
      await this.testCasesPackageNode.click();
      await this.quickExplorerOkButton.click();
      await expect(this.linkCreatedMessage).toBeVisible({ timeout: 10000 });
      return;
    }

    // Fallback when QA/Test Case is not in this project edition.
    const anyType = this.page.getByRole('menuitem').filter({ visible: true }).first();
    await anyType.waitFor({ state: 'visible', timeout: 10000 });
    const typeName = (await anyType.innerText()).trim();
    await clickRobust(anyType);
    await this._dismissInfoDialogs();

    const nameInput = this.page
      .getByPlaceholder(/Enter a Name/i)
      .filter({ visible: true })
      .first();
    if (await nameInput.isVisible().catch(() => false)) {
      await nameInput.fill(testCaseName);
      const save = this.page
        .getByRole('button', { name: 'Save', exact: true })
        .filter({ visible: true })
        .first();
      await save.click();
    }

    if (await this.quickExplorerDialog.isVisible().catch(() => false)) {
      const anyPackage = this.quickExplorerDialog
        .locator('.x-tree-node-text, .x-grid-cell-inner')
        .filter({ visible: true })
        .first();
      if (await anyPackage.isVisible().catch(() => false)) {
        await anyPackage.click();
      }
      await this.quickExplorerOkButton.click().catch(() => {});
    }

    await this._dismissInfoDialogs();
    const linked = await this.linkCreatedMessage
      .waitFor({ state: 'visible', timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (!linked) {
      throw new Error(
        `Could not create traced record (Test Case unavailable; tried '${typeName}').`,
      );
    }
  }
}

module.exports = { TraceabilityPage };
