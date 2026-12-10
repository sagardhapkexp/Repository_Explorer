const { Timeouts } = require('../../shared/config/timeouts');
const { clickRobust } = require('../../shared/helpers/clickRobust');

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * "Select a Project" dialog that appears after login / Switch Project.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Retry OK once and assert dialog closed so project select does not leave the shell blocked
 *  - Added dialog-scoped refresh() so newly created projects appear in Switch Project list
 *  - Clear search, refresh dialog list, then search (refresh while filtered hides new projects)
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
class ProjectSelectPage {
  constructor(page) {
    this.page = page;
    this.projectSelectDialog = page.getByRole('dialog', {
      name: 'Select a Project',
      exact: true,
    });
    this.projectSelectSearch = page.getByPlaceholder('Search for a project');
    this.projectSelectOk = page.getByRole('button', { name: 'OK', exact: true });
    this.allSegment = page
      .locator('.ui-segment_blue .option')
      .filter({ hasText: 'All' });
    // Refresh belongs to this dialog toolbar — not Repository Explorer.
    this.refreshButton = this.projectSelectDialog.getByRole('button', {
      name: 'Refresh',
      exact: true,
    });
  }

  projectSelectGridCell(projectName) {
    return this.page.getByRole('gridcell', {
      name: projectName,
      exact: true,
    });
  }

  async waitUntilOpen() {
    await this.projectSelectSearch.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
  }

  async isOpen() {
    return (
      (await this.projectSelectSearch.isVisible().catch(() => false)) ||
      (await this.projectSelectDialog.isVisible().catch(() => false))
    );
  }

  /**
   * Refresh the project list inside the Select a Project dialog so newly
   * created projects show up (do not refresh Repository Explorer).
   * Clears the search box first — refreshing while a no-match filter is
   * active keeps the empty result set.
   */
  async refresh() {
    await this.projectSelectDialog.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
    if (await this.projectSelectSearch.isVisible().catch(() => false)) {
      await this.projectSelectSearch.fill('');
      await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
    }
    if (await this.allSegment.isVisible().catch(() => false)) {
      await this.allSegment.click().catch(() => {});
    }

    const refresh = this.refreshButton.filter({ visible: true }).first();
    if (await refresh.isVisible().catch(() => false)) {
      await clickRobust(refresh);
    } else {
      // Icon-only control in the dialog search toolbar.
      const byTitle = this.projectSelectDialog
        .locator('a[title="Refresh"], button[title="Refresh"]')
        .first();
      await clickRobust(byTitle);
    }

    // Wait for the list to repopulate (no-match banner gone / rows present).
    await this.page.waitForTimeout(Timeouts.AFTER_ACTION_MS);
    const noMatch = this.projectSelectDialog.getByText(/did not match any project/i);
    await noMatch.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    await this.projectSelectDialog
      .getByRole('gridcell')
      .first()
      .waitFor({ state: 'visible', timeout: Timeouts.PROJECT_SELECT })
      .catch(() => {});
  }

  /**
   * Choose a project by exact gridcell name, confirm OK, and wait for the
   * dialog to close (the proof the project was accepted).
   * Falls back to the "All" segment if the search box is not visible yet.
   * Retries the confirm once if the dialog stays open.
   */
  async selectProject(projectName, opts = {}) {
    if (opts.refreshFirst) {
      await this.refresh();
    }

    await this.#chooseAndConfirm(projectName);

    if (await this.isOpen()) {
      await this.refresh();
      await this.#chooseAndConfirm(projectName);
    }

    await this.projectSelectSearch.waitFor({
      state: 'hidden',
      timeout: Timeouts.PROJECT_SELECT,
    });
    await this.projectSelectDialog
      .waitFor({ state: 'hidden', timeout: Timeouts.PROJECT_SELECT })
      .catch(() => {});
  }

  async #findProjectRow(projectName) {
    let projectRow = this.projectSelectGridCell(projectName);
    if (await projectRow.isVisible().catch(() => false)) {
      return projectRow;
    }
    return this.page
      .getByRole('gridcell')
      .filter({ hasText: new RegExp(`^${escapeRegExp(projectName)}$`) })
      .first();
  }

  async #chooseAndConfirm(projectName) {
    if (!(await this.projectSelectSearch.isVisible().catch(() => false))) {
      if (await this.allSegment.isVisible().catch(() => false)) {
        await this.allSegment.click();
      }
      await this.waitUntilOpen();
    }

    await this.projectSelectSearch.fill('');
    await this.projectSelectSearch.fill(projectName);
    await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);

    let projectRow = await this.#findProjectRow(projectName);

    // Still missing: clear filter, refresh dialog list, search again.
    if (!(await projectRow.isVisible().catch(() => false))) {
      await this.refresh();
      await this.projectSelectSearch.fill('');
      await this.projectSelectSearch.fill(projectName);
      await this.page.waitForTimeout(Timeouts.MEDIUM_WAIT_MS);
      projectRow = await this.#findProjectRow(projectName);
    }

    await projectRow.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
    await clickRobust(projectRow);
    await clickRobust(this.projectSelectOk);
  }
}

module.exports = { ProjectSelectPage };
