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
 *  - Extra refresh retries for newly created Component / Catalog projects
 *  - Search alone is not enough: click row to select, press dialog OK, wait until closed/loaded
 *  - Row/OK clicks use force (Ext dialog mask intercepts normal clicks)
 *  - maxFindAttempts + isProjectListed/dismiss so missing projects are not re-searched 4x
 *  - Switch Recent → All (or View All Projects) so search box is visible
 *  - Simplified: search shows results — no expand/collapse catalog trees
 *  - Exact project miss after search (e.g. Kitchen-Sink vs Kitchen-Sink 2.0): clear search, expand Sample Projects, find exact cell
 * Reviewer : SagarD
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
    // Prefer the visible dialog search — Ext keeps a hidden duplicate in the DOM.
    this.projectSelectSearch = this.projectSelectDialog
      .getByPlaceholder('Search for a project')
      .filter({ visible: true })
      .or(page.getByPlaceholder('Search for a project').filter({ visible: true }))
      .first();
    // OK must be the dialog footer button — never a page-wide OK.
    this.projectSelectOk = this.projectSelectDialog
      .getByRole('button', { name: 'OK', exact: true })
      .or(
        this.projectSelectDialog.locator('a.x-btn').filter({
          has: page.locator('.x-btn-inner', { hasText: /^OK$/ }),
        }),
      )
      .filter({ visible: true })
      .first();
    this.allSegment = this.projectSelectDialog
      .locator('.ui-segment_blue .option, .x-tab-inner, a.x-tab')
      .filter({ hasText: /^All$/ })
      .or(page.locator('.ui-segment_blue .option').filter({ hasText: 'All' }))
      .filter({ visible: true })
      .first();
    this.viewAllProjects = this.projectSelectDialog
      .getByText(/View All Projects/i)
      .filter({ visible: true })
      .first();
    this.refreshButton = this.projectSelectDialog.getByRole('button', {
      name: 'Refresh',
      exact: true,
    });
  }

  /**
   * Recent tab has no usable search — open All / View All Projects first.
   */
  async ensureAllProjectsView() {
    await this.projectSelectDialog.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
    if (await this.viewAllProjects.isVisible().catch(() => false)) {
      await this.viewAllProjects
        .click({ force: true })
        .catch(() => clickRobust(this.viewAllProjects));
      await this.page.waitForTimeout(Timeouts.MEDIUM_WAIT_MS);
    }
    if (await this.allSegment.isVisible().catch(() => false)) {
      await this.allSegment
        .click({ force: true })
        .catch(() => clickRobust(this.allSegment));
      await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
    }
  }

  projectSelectGridCell(projectName) {
    return this.projectSelectDialog
      .getByRole('gridcell', {
        name: projectName,
        exact: true,
      })
      .or(
        this.page.getByRole('gridcell', {
          name: projectName,
          exact: true,
        }),
      )
      .filter({ visible: true })
      .first();
  }

  async waitUntilOpen() {
    await this.projectSelectDialog.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
    await this.ensureAllProjectsView();
    await this.projectSelectSearch.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
  }

  async isOpen() {
    return (
      (await this.projectSelectDialog.isVisible().catch(() => false)) ||
      (await this.projectSelectSearch.isVisible().catch(() => false))
    );
  }

  /**
   * Refresh the project list inside the Select a Project dialog.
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
      const byTitle = this.projectSelectDialog
        .locator('a[title="Refresh"], button[title="Refresh"]')
        .first();
      await clickRobust(byTitle);
    }

    await this.page.waitForTimeout(Timeouts.AFTER_ACTION_MS);
    const noMatch = this.projectSelectDialog.getByText(
      /did not match any project/i,
    );
    await noMatch.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
  }

  /**
   * Type in search — results appear automatically (no tree expand/collapse).
   * @param {string} projectName
   */
  async #searchFor(projectName) {
    const search = this.projectSelectSearch;
    await search.waitFor({ state: 'visible', timeout: Timeouts.PROJECT_SELECT });
    await search.click({ force: true });
    await search.fill('');
    await search.fill(projectName);
    await this.page.waitForTimeout(Timeouts.MEDIUM_WAIT_MS);
  }

  /**
   * Search once. True if an exact gridcell is visible.
   * @param {string} projectName
   */
  async isProjectListed(projectName) {
    await this.waitUntilOpen();
    await this.#searchFor(projectName);
    const row = await this.#findProjectRow(projectName);
    return row.isVisible().catch(() => false);
  }

  /** Close Select a Project without switching (Cancel / X). */
  async dismiss() {
    const cancel = this.projectSelectDialog
      .getByRole('button', { name: 'Cancel', exact: true })
      .or(
        this.projectSelectDialog.locator('a.x-btn').filter({
          has: this.page.locator('.x-btn-inner', { hasText: /^Cancel$/ }),
        }),
      )
      .filter({ visible: true })
      .first();
    if (await cancel.isVisible().catch(() => false)) {
      await cancel.click({ force: true }).catch(() => clickRobust(cancel));
    } else {
      const close = this.projectSelectDialog
        .locator('a.x-tool-close')
        .filter({ visible: true })
        .first();
      await close.click({ force: true }).catch(() => {});
    }
    await this.#waitUntilClosed().catch(() => {});
  }

  /**
   * Search → click result → OK → wait until dialog closes.
   * @param {string} projectName
   * @param {{ refreshFirst?: boolean, maxFindAttempts?: number }} [opts]
   */
  async selectProject(projectName, opts = {}) {
    if (opts.refreshFirst) {
      await this.refresh();
    }

    await this.#chooseAndConfirm(projectName, opts);

    if (await this.isOpen()) {
      await this.#chooseAndConfirm(projectName, {
        ...opts,
        maxFindAttempts: 0,
      });
    }

    await this.#waitUntilClosed();
  }

  async #waitUntilClosed() {
    await this.projectSelectDialog.waitFor({
      state: 'hidden',
      timeout: Timeouts.PROJECT_SELECT * 2,
    });
    await this.projectSelectSearch
      .waitFor({ state: 'hidden', timeout: Timeouts.PROJECT_SELECT })
      .catch(() => {});
  }

  async #findProjectRow(projectName) {
    let projectRow = this.projectSelectGridCell(projectName);
    if (await projectRow.isVisible().catch(() => false)) {
      return projectRow;
    }
    return this.projectSelectDialog
      .getByRole('gridcell')
      .filter({ hasText: new RegExp(`^${escapeRegExp(projectName)}$`) })
      .filter({ visible: true })
      .first()
      .or(
        this.page
          .getByRole('gridcell')
          .filter({ hasText: new RegExp(`^${escapeRegExp(projectName)}$`) })
          .filter({ visible: true })
          .first(),
      );
  }

  /**
   * When search lists cousins (Kitchen-Sink 2.0) but not the exact caption,
   * clear the filter and expand Sample Projects so the exact row can render.
   * @param {string} projectName
   */
  async #findExactAfterClearingSearch(projectName) {
    if (await this.projectSelectSearch.isVisible().catch(() => false)) {
      await this.projectSelectSearch.fill('');
      await this.page.waitForTimeout(Timeouts.MEDIUM_WAIT_MS);
    }
    await this.ensureAllProjectsView();
    const sample = this.projectSelectDialog
      .getByRole('gridcell', { name: 'Sample Projects', exact: true })
      .filter({ visible: true })
      .first();
    if (await sample.isVisible().catch(() => false)) {
      const row = sample.locator('xpath=ancestor::*[@role="row"][1]');
      const expanded = await row.getAttribute('aria-expanded').catch(() => null);
      if (expanded !== 'true') {
        await sample.dblclick({ force: true }).catch(() => sample.click({ force: true }));
        await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
      }
    }
    return this.#findProjectRow(projectName);
  }

  /**
   * Search, click the matching row, press OK. No expand/collapse catalog trees.
   * @param {string} projectName
   * @param {{ maxFindAttempts?: number }} [opts]
   */
  async #chooseAndConfirm(projectName, opts = {}) {
    const maxFindAttempts =
      opts.maxFindAttempts === undefined ? 2 : opts.maxFindAttempts;

    if (!(await this.projectSelectSearch.isVisible().catch(() => false))) {
      await this.waitUntilOpen();
    }

    await this.#searchFor(projectName);
    let projectRow = await this.#findProjectRow(projectName);

    for (let attempt = 0; attempt < maxFindAttempts; attempt++) {
      if (await projectRow.isVisible().catch(() => false)) break;
      await this.refresh();
      await this.ensureAllProjectsView();
      await this.#searchFor(projectName);
      projectRow = await this.#findProjectRow(projectName);
      if (await projectRow.isVisible().catch(() => false)) break;
      // Search can surface "Kitchen-Sink 2.0" / Branches and hide exact "Kitchen-Sink".
      projectRow = await this.#findExactAfterClearingSearch(projectName);
    }

    if (!(await projectRow.isVisible().catch(() => false))) {
      projectRow = await this.#findExactAfterClearingSearch(projectName);
    }

    if (!(await projectRow.isVisible().catch(() => false))) {
      throw new Error(
        `Project "${projectName}" not found in Select a Project list`,
      );
    }

    await projectRow.waitFor({
      state: 'visible',
      timeout: Timeouts.PROJECT_SELECT,
    });
    await projectRow.scrollIntoViewIfNeeded().catch(() => {});
    await projectRow
      .click({ force: true, timeout: 10000 })
      .catch(() => clickRobust(projectRow));
    await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);

    const ok = this.projectSelectOk;
    await ok.waitFor({ state: 'visible', timeout: Timeouts.PROJECT_SELECT });
    await ok.click({ force: true, timeout: 10000 }).catch(() => clickRobust(ok));

    if (await this.isOpen()) {
      await projectRow
        .click({ force: true, timeout: 5000 })
        .catch(() => clickRobust(projectRow));
      await ok
        .click({ force: true, timeout: 10000 })
        .catch(() => clickRobust(ok));
    }

    await this.#waitUntilClosed();
  }
}

module.exports = { ProjectSelectPage };
