/**
 * Detail Editor: open a package in the tree and create a User Story (full form).
 * Name-only create (indent / e2e): helpers/repository-explorer/createUserStory.js
 *
 * ChangeId : 2026-12-13-15-20-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Document name-only create lives in createUserStory helper (e2e/indent)
 *  - _dismissIntro: use shared dismissIntroTourIfPresent (introjs-floating)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { dismissIntroTourIfPresent } = require('../../shared');
const { TreeNavigator } = require('./TreeNavigator');

class DetailEditorPage {
  constructor(page) {
    this.page = page;

    this.newButton = page.getByRole('button', {
      name: 'New',
    }).filter({ visible: true }).first();
    this.userStoryMenuItem = page.getByRole('menuitem', {
      name: 'User Story',
      exact: true,
    });
    this.userStoryNameInput = page.getByPlaceholder(
      'Enter a Name for the User Story',
    );
    this.userStoryTextEditor = page.locator('.fr-element').first();
    this.acceptanceCriteriaRow = page
      .locator('tr')
      .filter({ hasText: 'Acceptance Criteria' });
    this.acceptanceCriteriaEditor = this.acceptanceCriteriaRow.locator(
      '.fr-element',
    );
    this.storyPointsInput = page.locator("input[name='ELM_SYS_VAL_ID10']");
    this.opportunityValueInput = page.locator("input[name='ELM_SYS_VAL_ID13']");
    this.urgencyInput = page.locator("input[name='ELM_SYS_VAL_ID11']");
    this.businessValueInput = page.locator("input[name='ELM_SYS_VAL_ID12']");
    this.notesRow = page.locator('tr').filter({ hasText: 'Notes' });
    this.notesEditor = this.notesRow.locator('.fr-element');
    this.moscowInput = page.locator("input[name='ELM_PRIORITY']");
    this.saveButton = page.getByRole('button', {
      name: 'Save',
      exact: true,
    });
  }

  async _dismissIntro() {
    await dismissIntroTourIfPresent(this.page);
  }

  async navigateToPackage(packageName) {
    await this._dismissIntro();

    const tree = new TreeNavigator(this.page);
    const packageNode = this.page
      .locator('span.x-tree-node-text')
      .getByText(packageName, { exact: true })
      .filter({ visible: true })
      .first();

    if (!(await packageNode.isVisible().catch(() => false))) {
      await tree.scrollToBottom();
      await packageNode.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    }

    if (await packageNode.isVisible().catch(() => false)) {
      await packageNode.scrollIntoViewIfNeeded();
      await packageNode.click();
      await this.newButton.waitFor({ state: 'visible', timeout: 15000 });
    } else {
      throw new Error(`Package '${packageName}' not found in the tree.`);
    }
  }

  async createUserStory(data) {
    await this._dismissIntro();

    // STEP 1: OPEN USER STORY FORM
    await this.newButton.click();
    await this.userStoryMenuItem.waitFor({ state: 'visible', timeout: 10000 });
    await this.userStoryMenuItem.click();

    // STEP 2: FILL STORY FIELDS
    await this.userStoryNameInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.userStoryNameInput.click();
    await this.userStoryNameInput.fill(data.user_story_name_full);

    await this.userStoryTextEditor.click();
    await this.userStoryTextEditor.fill('');
    await this.userStoryTextEditor.fill(data.user_story_text);

    await this.acceptanceCriteriaEditor.click();
    await this.acceptanceCriteriaEditor.fill('');
    await this.acceptanceCriteriaEditor.fill(data.acceptance_criteria);

    await this.storyPointsInput.fill(String(data.story_points));
    await this.opportunityValueInput.fill(String(data.opportunity_value));
    await this.urgencyInput.fill(String(data.urgency));
    await this.businessValueInput.fill(String(data.business_value));
    await this.notesEditor.fill(data.notes);

    // STEP 3: SAVE
    await this.moscowInput.click();
    await this.saveButton.click();
    await this.page
      .locator('.x-mask')
      .first()
      .waitFor({ state: 'hidden', timeout: 15000 })
      .catch(() => {});
  }
}

module.exports = { DetailEditorPage };
