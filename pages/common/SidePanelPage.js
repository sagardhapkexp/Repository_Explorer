const { Timeouts } = require('../../shared/config/timeouts');
const { env } = require('../../shared/config/env');
const { settleBusy, clearExtMasks } = require('../../shared/helpers/extChrome');
const {
  dismissScriptErrorIfPresent,
} = require('../../shared/helpers/appScriptError');
const {
  dismissIntroTourIfPresent,
} = require('../../shared/helpers/dismissIntroTour');

/**
 * Left rail navigation (Administration, Repository Explorer, etc.).
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Clear Ext masks / dismiss Script Error before rail hover clicks
 *  - Import helpers directly to avoid circular dependency via shared/index
 *  - Manage User Accounts via #Admin/ManageUserAccounts hash (no rail hover)
 *  - open RE: shared dismissIntroTourIfPresent (introjs-floating)
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
class SidePanelPage {
  constructor(page) {
    this.page = page;
    this.administrationTool = page.locator(
      '.x-treelist-item-tool.x-fa.fa-cog',
    );
    this.manageUserAccounts = page.getByText('Manage User Accounts');
    this.repositoryTool = page.locator(
      '.x-treelist-item-tool.x-fa.fa-database',
    );
    this.repositoryExplorer = page
      .locator('.x-treelist-item-text')
      .filter({ hasText: 'Repository Explorer' })
      .filter({ visible: true });
  }

  async #prepareRail() {
    await dismissScriptErrorIfPresent(this.page);
    await settleBusy(this.page);
    await clearExtMasks(this.page);
  }

  /** Open Manage User Accounts via app hash (avoids rail hover / intro mask). */
  async navigateToManageUserAccounts() {
    if (!env.baseUrl) {
      throw new Error('BASE_URL missing — set it in .env');
    }
    await dismissScriptErrorIfPresent(this.page);
    await this.page.goto(`${env.baseUrl}#Admin/ManageUserAccounts`, {
      waitUntil: 'domcontentloaded',
      timeout: Timeouts.DIALOG,
    });
    await settleBusy(this.page).catch(() => {});
    await this.page
      .getByRole('button', { name: 'New', exact: true })
      .waitFor({ state: 'visible', timeout: Timeouts.ELEMENT_VISIBLE });
  }

  async navigateToRepositoryExplorer() {
    await this.#prepareRail();
    await this.repositoryTool.waitFor({
      state: 'visible',
      timeout: Timeouts.DIALOG,
    });
    await this.repositoryTool.hover({ force: true }).catch(async () => {
      await clearExtMasks(this.page);
      await this.repositoryTool.hover({ force: true });
    });
    await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
    await this.repositoryExplorer.waitFor({
      state: 'visible',
      timeout: Timeouts.ELEMENT_VISIBLE,
    });
    await this.repositoryExplorer.click({ force: true });
    await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);
    await dismissIntroTourIfPresent(this.page);
  }
}

module.exports = { SidePanelPage };
