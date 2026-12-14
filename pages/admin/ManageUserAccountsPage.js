/**
 * Administration → Manage User Accounts.
 * Creates Author users via New User Wizard and verifies them in the users grid.
 *
 * ChangeId : 2026-12-13-13-50-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Moved from pages/repository-explorer/ to pages/admin/ (Admin, not RE tree)
 *  - createUser Next steps via clickRobust (headless/outside-viewport Ext footers)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { env } = require('../../shared/config/env');
const { clickRobust } = require('../../shared/helpers/clickRobust');
const { settleBusy, clearExtMasks } = require('../../shared/helpers/extChrome');

class ManageUserAccountsPage {
  constructor(page) {
    this.page = page;

    this.newButton = page.getByRole('button', {
      name: 'New',
      exact: true,
    });
    this.newUserWizardMenuItem = page
      .getByRole('menuitem', {
        name: 'New User Wizard',
        exact: true,
      })
      .filter({ visible: true })
      .first();
    this.createAuthorMenuItem = page
      .getByRole('menuitem', {
        name: 'Create Author',
        exact: true,
      })
      .filter({ visible: true })
      .first();
    this.createAuthorButton = page
      .getByRole('button', {
        name: 'Create Author',
        exact: true,
      })
      .filter({ visible: true })
      .first();

    this.usernameInput = page.getByRole('textbox', {
      name: 'Username',
      exact: true,
    });
    this.passwordInput = page.getByRole('textbox', {
      name: 'Password',
      exact: true,
    });
    this.confirmPasswordInput = page.getByRole('textbox', {
      name: 'Confirm Password',
      exact: true,
    });
    this.emailInput = page.getByRole('textbox', {
      name: 'Email Address',
      exact: true,
    });
    this.systemAdministratorCheckbox = page.getByRole('checkbox', {
      name: 'Grant System Administrator privileges',
      exact: true,
    });
    this.createButton = page.getByRole('button', {
      name: 'Create',
      exact: true,
    });
    this.nextButton = page.getByRole('button', {
      name: 'Next',
      exact: true,
    });

    this.projectStepDialog = page
      .getByRole('dialog')
      .filter({
        hasText: 'Select the projects you want the new users to have access to',
      });
    this.projectStepRefreshButton = this.projectStepDialog.getByRole('button', {
      name: 'Refresh',
      exact: true,
    });
    // Toolbar order: Expand / Collapse, Refresh, then selection menu
    this.selectionMenuButton = this.projectStepDialog.locator(
      'a[title="Refresh"] + a',
    );
    this.selectAllMenuItem = page.getByRole('menuitem', {
      name: 'Select All',
      exact: true,
    });
    this.confirmYesButton = page
      .getByRole('alertdialog', { name: 'Confirm' })
      .getByRole('button', {
        name: 'Yes',
        exact: true,
      });
    this.finishButton = page.getByRole('button', {
      name: 'Finish',
      exact: true,
    });

    this.usersGridRefreshButton = page.locator(
      "//a[contains(@class, 'tsButtonFiltersAndViewsDropDown')]/following-sibling::a[1]",
    );
    this.usernameCells = page.locator(
      '.x-grid-cell-tsIdColLoginName .x-grid-cell-inner',
    );
  }

  generateUsername() {
    const part = Math.random().toString(36).slice(2, 7);
    return `user_${part}`;
  }

  generateEmail(username) {
    return `${username}@testmail.com`;
  }

  generatePassword() {
    return 's';
  }

  /** Dismiss TopTeam Information alertdialogs (permission warnings, etc.). */
  async dismissInfoDialogs() {
    for (let i = 0; i < 3; i++) {
      const ok = this.page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'OK', exact: true });
      if (!(await ok.isVisible().catch(() => false))) {
        break;
      }
      await ok.click().catch(() => {});
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Pick one project in the new-user wizard tree (expand Sample Projects if needed).
   * Falls back to Select All when the named project cannot be found.
   */
  async #selectProjectForNewUser(projectName) {
    const sampleProjects = this.projectStepDialog.getByRole('gridcell', {
      name: 'Sample Projects',
      exact: true,
    });
    if (await sampleProjects.isVisible().catch(() => false)) {
      await sampleProjects.dblclick().catch(() => sampleProjects.click());
      await this.page.waitForTimeout(400);
    }

    let projectCell = this.projectStepDialog.getByRole('gridcell', {
      name: projectName,
      exact: true,
    });
    if (!(await projectCell.isVisible().catch(() => false))) {
      projectCell = this.projectStepDialog
        .getByRole('gridcell')
        .filter({ hasText: new RegExp(`^${projectName}$`) })
        .first();
    }

    if (await projectCell.isVisible().catch(() => false)) {
      // Click the row checkbox cell when present; otherwise the name cell.
      const row = this.projectStepDialog
        .locator('.x-grid-row, tr')
        .filter({ hasText: projectName })
        .first();
      const checkbox = row.locator('.x-grid-row-checker, .x-grid-checkcolumn').first();
      if (await checkbox.isVisible().catch(() => false)) {
        await clickRobust(checkbox);
      } else {
        await clickRobust(projectCell);
      }
      return;
    }

    await this.selectionMenuButton.click();
    await this.selectAllMenuItem.waitFor({ state: 'visible', timeout: 5000 });
    await this.selectAllMenuItem.click();
    await this.selectAllMenuItem
      .waitFor({ state: 'hidden', timeout: 5000 })
      .catch(() => {});
  }

  /**
   * Runs New User Wizard → Author form → project access → finish.
   * Returns { username, password } for later login steps.
   * @param {{ projectName?: string }} [opts]
   */
  async createUser(opts = {}) {
    // Generate the account details used throughout this workflow.
    const username = this.generateUsername();
    const password = this.generatePassword();
    const email = this.generateEmail(username);
    const projectName = opts.projectName || env.projectName || 'Kitchen-Sink';

    // STEP 1: OPEN THE USER CREATION WIZARD
    await this.newButton.click();
    await this.newUserWizardMenuItem.click();
    await this.createAuthorMenuItem.click();

    // Outer wizard "Create Author" button (not the submenu item).
    const wizardCreateAuthor = this.page
      .getByRole('dialog')
      .filter({ hasText: /Create Author User Accounts|Create User Accounts/i })
      .getByRole('button', { name: 'Create Author', exact: true })
      .filter({ visible: true })
      .first();
    if (await wizardCreateAuthor.isVisible().catch(() => false)) {
      await wizardCreateAuthor.click();
    } else {
      await this.createAuthorButton.click();
    }

    // STEP 2: ENTER ACCOUNT DETAILS
    // Scope to the Create Author dialog so background grids are not matched.
    const authorDialog = this.page.getByRole('dialog', {
      name: 'Create Author User Account',
    });
    await authorDialog.waitFor({ state: 'visible', timeout: 15000 });

    await authorDialog.getByRole('textbox', { name: 'Username', exact: true }).fill(username);
    await authorDialog.getByRole('textbox', { name: 'Password', exact: true }).fill(password);
    await authorDialog
      .getByRole('textbox', { name: 'Confirm Password', exact: true })
      .fill(password);
    await authorDialog
      .getByRole('textbox', { name: 'Email Address', exact: true })
      .fill(email);

    // Some TopTeam builds omit this checkbox on the Author dialog.
    const adminCheckbox = authorDialog.getByRole('checkbox', {
      name: 'Grant System Administrator privileges',
      exact: true,
    });
    if (await adminCheckbox.isVisible().catch(() => false)) {
      await adminCheckbox.check();
    }

    await authorDialog.getByRole('button', { name: 'Create', exact: true }).click();
    await authorDialog
      .waitFor({ state: 'hidden', timeout: 15000 })
      .catch(() => {});
    await clickRobust(this.nextButton.filter({ visible: true }).first(), 15000);

    // STEP 3: CONFIGURE PROJECT ACCESS — prefer the journey project under
    // Sample Projects. Select All can hit projects the login cannot manage.
    await this.projectStepDialog.waitFor({ state: 'visible', timeout: 20000 });
    await this.projectStepRefreshButton
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});
    await this.#selectProjectForNewUser(projectName);
    await this.nextButton.waitFor({ state: 'visible', timeout: 5000 });
    await clickRobust(this.nextButton.filter({ visible: true }).first(), 15000);

    if (await this.confirmYesButton.isVisible().catch(() => false)) {
      await this.confirmYesButton.click();
    }
    await this.dismissInfoDialogs();

    // STEP 4: COMPLETE THE WIZARD (Finish may already be gone on some builds)
    await this.dismissInfoDialogs();
    const finishVisible = await this.finishButton
      .waitFor({ state: 'visible', timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (finishVisible) {
      await this.finishButton.click();
      await this.finishButton
        .waitFor({ state: 'hidden', timeout: 15000 })
        .catch(() => {});
    }
    await this.dismissInfoDialogs();
    await settleBusy(this.page);
    await clearExtMasks(this.page);

    await this.usernameCells.first().waitFor({
      state: 'visible',
      timeout: 15000,
    });
    // New users may sit below the fold in the virtualized grid.
    if (!(await this.getAllUsernames()).includes(username)) {
      await clickRobust(this.usersGridRefreshButton);
      await this._scrollUsersGridAndFind(username);
    }

    return { username, password };
  }

  async getAllUsernames() {
    await this.usernameCells.first().waitFor({ state: 'visible' });
    return this.usernameCells.allInnerTexts();
  }

  /**
   * Scrolls the virtualized users grid until username is found or scrolling ends.
   */

  async _scrollUsersGridAndFind(username) {
    try {
      let gridView = this.usernameCells
        .first()
        .locator("xpath=ancestor::*[contains(@class, 'x-grid-view')][1]");

      if ((await gridView.count()) === 0) {
        gridView = this.page.locator('.x-grid-view').first();
      }
      if ((await gridView.count()) === 0) return false;

      await gridView.evaluate((el) => {
        el.scrollTop = 0;
      });
      await this.usernameCells.first().waitFor({
        state: 'visible',
        timeout: 5000,
      });

      // Ext grids only render visible rows; scroll until the name appears.
      for (let i = 0; i < 60; i++) {
        const names = await this.getAllUsernames();
        if (names.includes(username)) return true;

        try {
          await gridView.evaluate((el) => {
            el.scrollTop = (el.scrollTop || 0) + 150;
          });
          await this.usernameCells.first().waitFor({
            state: 'visible',
            timeout: 1000,
          });
        } catch {
          break;
        }
      }

      return (await this.getAllUsernames()).includes(username);
    } catch {
      return false;
    }
  }

  async isUserPresent(username) {
    await this.usernameCells.first().waitFor({
      state: 'visible',
      timeout: 15000,
    });

    if ((await this.getAllUsernames()).includes(username)) return true;
    return this._scrollUsersGridAndFind(username);
  }
}

module.exports = { ManageUserAccountsPage };
