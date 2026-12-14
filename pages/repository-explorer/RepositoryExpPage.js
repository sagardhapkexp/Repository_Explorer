/**
 * Repository Explorer page object — tree, toolbars, Switch Project, creates.
 *
 * ChangeId : 2026-12-14-15-40-00
 * Changed Dt : 14-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : dismissIntroTourIfPresent removes leftover introjs overlay
 *  - openMenu: dismiss intro before trigger click (Ideas/Defects menu opens)
 *  - failIfCreateBlockedDialog: report already-exists / create error text instead of OK-dismiss
 *  - submitNamedCreate: one primary click; Finish only (no second Create/OK/Save)
 *  - settleAfterCreateSubmit: fail on already exists (do not clear and continue)
 *  - dismissIntroTourIfPresent: also ×-close RE "quick tour of TopTeam" when Skip absent
 *  - createProject: pass readyTestData through to wizardCreates settle
 *  - createProject: opts.projectAdmin forwarded to wizardCreates
 *  - selectRecordNewMenuOption: dismiss intro before New (DE tour overlay)
 *  - dismissIntroTourIfPresent: thin wrap of shared global helper (introjs-floating)
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const {
  Timeouts,
  env,
  locators: { INTRO_SKIP_BUTTON, CLOSE_BUTTONS_CSS },
  clearExtMasks,
  settleBusy,
  dismissScriptErrorIfPresent,
  dismissIntroTourIfPresent,
} = require('../../shared');
const { clickRobust } = require('../../shared/helpers/clickRobust');
const { TreeNavigator } = require('./TreeNavigator');
const wizardCreates = require('./wizardCreates');

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

class RepositoryExpPage {
  constructor(page) {
    this.page = page;

    // Info Panel = action bar with New / Edit / Configure / More (NOT the form body).
    // Product CSS: project uses tsIntroActionsToolbar; records reuse
    // tsIntroDetailedEditorActionToolBar for the same Info Panel actions.
    this.actionToolbar = page.locator('.tsIntroActionsToolbar');
    this.projectInfoPanelToolbar = this.actionToolbar;

    // System header project name label (class tsHeader7; id tsWtLblAppHdrProjectName).
    // Lives beside .tsIntroProjectLink / Switch Project — not nested under it.
    // Never use Select a Project dialog or RE tree for “currently set project.”
    this.headerProjectName = page
      .locator('.tsHeader7, #tsWtLblAppHdrProjectName')
      .filter({ visible: true })
      .first();
    this.recordActionToolbar = page.locator(
      '.tsIntroDetailedEditorActionToolBar',
    );
    this.recordInfoPanelToolbar = this.recordActionToolbar;

    // Right-hand explorer pane wrapper (Info Panel host for both project + record).
    this.infoPanelWrapper = page.locator(
      '.tsIntroExplorerSplitPane, .tsRepExpDtlBasePnlWrapperCls',
    ).filter({ visible: true }).first();

    // Detail Editor = record form body (fields / Package Properties), not the toolbar.
    this.detailEditorFieldArea = page.locator(
      '.tsIntroDetailedEditorFieldArea',
    );
    this.packagePropertiesHeader = page
      .locator('.tsclsDtlEdtrHeaders')
      .filter({ hasText: /^Package Properties$/i });
    this.detailEditorViewTab = page.locator(
      '.tsIntroDetailEditorViewAction',
    );

    this.newButton = this.actionToolbar.locator('.tsIntroNewProject');
    this.reuseButton = this.actionToolbar.getByRole('button', {
      name: 'Reuse',
    });
    this.configureProjectButton = this.actionToolbar.getByRole('button', {
      name: 'Configure Project',
    });
    // Branch / Baseline / Tools may be icon-only (title or data-qtip) on some builds.
    this.branchButton = this.actionToolbar
      .getByRole('button', { name: 'Branch' })
      .or(
        this.actionToolbar.locator(
          '.x-btn[title*="Branch"], .x-btn[data-qtip*="Branch"]',
        ),
      )
      .filter({ visible: true })
      .first();
    this.integrationButton = this.actionToolbar.getByRole('button', {
      name: 'Integration',
    });
    this.baselineButton = this.actionToolbar
      .getByRole('button', { name: /Baseline/ })
      .or(
        this.actionToolbar.locator(
          '.x-btn[title*="Baseline"], .x-btn[data-qtip*="Baseline"]',
        ),
      )
      .filter({ visible: true })
      .first();
    this.moreButton = this.actionToolbar.getByRole('button', {
      name: 'More',
    });
    this.toolsButton = this.actionToolbar
      .getByRole('button', { name: 'Tools' })
      .or(
        this.actionToolbar.locator(
          '.x-btn[title*="Tools"], .x-btn[data-qtip*="Tools"]',
        ),
      )
      .filter({ visible: true })
      .first();
    // Icon-only Tools/Import/Share often expose title= (not data-qtip) on project toolbar.
    this.importButton = this.actionToolbar
      .getByRole('button', { name: 'Import' })
      .or(this.actionToolbar.locator('.x-btn[title*="Import"], .x-btn[data-qtip*="Import"]'))
      .filter({ visible: true })
      .first();
    this.shareButton = this.actionToolbar
      .locator(
        '.x-btn[title*="Share"], .x-btn[title*="Permalink"], .x-btn[data-qtip*="Share"], .x-btn[data-qtip*="Permalink"]',
      )
      .or(this.actionToolbar.getByRole('button', { name: /Share|Permalink/i }))
      .filter({ visible: true })
      .first();

    this.wizard = page.getByRole('dialog', {
      name: 'Create Package Wizard',
    });
    this.radioConfigPkg = this.wizard.getByText(
      'Create and configure new package',
      { exact: true },
    );
    this.radioSinglePkg = this.wizard.getByText('Single Record Type Package', {
      exact: true,
    });
    this.radioMultiplePkg = this.wizard.getByText(
      'Multiple Record Types Package',
      { exact: true },
    );
    this.nextBtn = this.wizard
      .getByRole('button', {
        name: 'Next >',
        exact: true,
      })
      .first();
    this.prjNextBtn = page
      .getByRole('button', {
        name: 'Next',
        exact: true,
      })
      .first();
    this.recTypSelDropdown = this.wizard.getByPlaceholder('Select Record Type');
    this.recTypDropdownRows = page.locator(
      "div[role='grid']:visible tr.x-grid-row",
    );
    this.skipPkgStructureBtn = this.wizard.getByRole('radio', {
      name: 'No',
      exact: true,
    });
    this.enableQualityAssurance = this.wizard.getByRole('checkbox', {
      name: 'Yes, I want to add a Quality Assurance (QA) package to this package',
      exact: true,
    });
    this.selectAllLink = this.wizard.getByRole('link', {
      name: 'Select All',
      exact: true,
    });
    this.okButton = page.getByRole('button', {
      name: 'OK',
      exact: true,
    });
    this.detailEditorToolbar = page
      .locator('.x-box-inner.x-box-menu-body-horizontal')
      .filter({ visible: true });
    this.dtlNewButton = this.detailEditorToolbar
      .getByRole('button', {
        name: 'New',
      })
      .filter({ visible: true })
      .first();
    this.nameField = page
      .getByRole('textbox', {
        name: 'Name',
      })
      .filter({ visible: true })
      .first();
    this.createBtn = page.getByRole('button', {
      name: 'Create',
      exact: true,
    });
    this.mask = page.locator('.x-mask');
    this.maskMsg = page.locator('.x-mask-msg');
    this.menuItemText = page.locator('.x-menu-item-text');

    this.createProjectWizardScope = page.getByRole('dialog', {
      name: 'Create Project Wizard',
    });
    this.newProject = page.getByRole('menuitem', {
      name: 'Project',
      exact: true,
    });
    this.createAndConfigurePrj = page.getByText(
      'Create and configure new Project',
    );
    this.prjName = page.getByRole('textbox', {
      name: 'Name:',
    });
    this.prjDesc = page.getByRole('textbox', {
      name: 'Description:',
    });
    this.projectCode = page.getByRole('textbox', {
      name: 'Project Code:',
    });
    this.prjAdmin = page.getByRole('combobox', {
      name: 'Project Administrator:',
    });
    // Display name from TOPTEAM_DISPLAY_NAME (Project Administrator / team member).
    this.projectAdminDisplayName = env.displayName || '';
    this.adminOption = page.getByRole('option', {
      name: this.projectAdminDisplayName || 'Admin',
      exact: true,
    });
    this.availableUsers = page.locator('.x-grid-cell-tsGrdColAvailable');
    this.addAllUsersBtn = page.locator(
      "[data-qtip='Add all users and groups to the Project as Team Members']",
    );
    this.addSelectedUsersBtn = page.locator(
      "[data-qtip*='Add the selected'], [data-qtip*='Add selected users'], a[data-qtip*='Add the selected users and groups']",
    );
    this.reposIntro = page.locator(INTRO_SKIP_BUTTON);
    this.featureList = this.createProjectWizardScope.locator(
      '.x-grid-cell.x-grid-td.x-wrap-cell.x-grid-cell-first.x-unselectable',
    );
    this.finishButton = page.getByRole('button', {
      name: 'Finish',
      exact: true,
    });
    this.crtBtn = page.getByRole('button', {
      name: 'Create',
      exact: true,
    });
    this.prjCrtSuccessMsg = this.createProjectWizardScope
      .getByText('Project created successfully', { exact: false })
      .first();
    this.prjRecTypIncluded = this.createProjectWizardScope
      .locator('.x-grid-cell')
      .filter({ hasText: 'Record Types' })
      .first();
    this.qaEnabled = this.createProjectWizardScope
      .getByText('Quality Assurance', { exact: false })
      .first();
  }

  log(message) {
    const ts = new Date().toTimeString().slice(0, 8);
    console.log(`[${ts}] [RepositoryExpPage] ${message}`);
  }

  /**
   * Global intro dismiss (RE / Detail Editor / Traceability — same introjs-floating).
   * Delegates to shared/helpers/dismissIntroTour.js.
   */
  async dismissIntroTourIfPresent() {
    await dismissIntroTourIfPresent(this.page);
  }

  async selectProjectNodeInTree(projectName, timeout = 15000) {
    await this.dismissIntroTourIfPresent();
    await this.waitForMaskToDisappear();
    const tree = new TreeNavigator(this.page);
    const toolbar = this.actionToolbar.filter({ visible: true }).first();
    const deadline = Date.now() + timeout;
    let lastErr;
    let refreshed = false;
    while (Date.now() < deadline) {
      try {
        await this._clearTreeSearchBox({ dismissInformation: true }).catch(
          () => {},
        );
        await this.closeOpenMenus().catch(() => {});
        await this.page.keyboard.press('Escape').catch(() => {});
        await tree.selectProjectNode(
          projectName,
          Math.min(10000, Math.max(2000, deadline - Date.now())),
        );
        await this.dismissIntroTourIfPresent();
        if (await toolbar.isVisible().catch(() => false)) return;
        await toolbar.waitFor({
          state: 'visible',
          timeout: Math.min(8000, Math.max(2000, deadline - Date.now())),
        });
        return;
      } catch (e) {
        lastErr = e;
        await this.closeOpenMenus().catch(() => {});
        await this.page.keyboard.press('Escape').catch(() => {});
        await this.waitForMaskToDisappear().catch(() => {});
        // One Refresh mid-retry — Detail Editor sometimes keeps project toolbar hidden.
        if (!refreshed && Date.now() < deadline - 5000) {
          refreshed = true;
          await this.refreshExplorer().catch(() => {});
        }
      }
    }
    throw lastErr ||
      new Error(
        `selectProjectNodeInTree("${projectName}"): .tsIntroActionsToolbar not visible after retries`,
      );
  }

  async forceCloseAllWindows() {
    try {
      for (let i = 0; i < 12; i++) {
        const visibleWindow = this.page
          .locator('.x-window')
          .filter({ visible: true })
          .first();
        if (!(await visibleWindow.isVisible().catch(() => false))) break;

        const toolClose = visibleWindow
          .locator('a.x-tool-close')
          .filter({ visible: true })
          .first();
        const legacyClose = this.page
          .locator(CLOSE_BUTTONS_CSS)
          .filter({ visible: true })
          .first();

        try {
          if (await toolClose.isVisible().catch(() => false)) {
            await toolClose.click({ timeout: 2000 });
          } else if (await legacyClose.isVisible().catch(() => false)) {
            await legacyClose.click({ timeout: 2000 });
          } else {
            await this.page.keyboard.press('Escape');
          }

          const yesBtn = this.page
            .getByRole('button', { name: 'Yes', exact: true })
            .filter({ visible: true });
          if ((await yesBtn.count()) > 0) {
            await yesBtn.first().click();
            await yesBtn
              .first()
              .waitFor({ state: 'hidden', timeout: 2000 })
              .catch(() => {});
          }

          await visibleWindow
            .waitFor({ state: 'hidden', timeout: 3000 })
            .catch(() => {});
        } catch {
          break;
        }
      }
    } catch (e) {
      this.log(`Cleanup error: ${e}`);
    }
  }

  async _scrollPanelAndClickRow(availablePanel, nameToTry) {
    let scrollEl = availablePanel.locator('.x-grid-view').first();
    if ((await scrollEl.count()) === 0) {
      scrollEl = availablePanel.locator('.x-scroller').first();
    }
    if ((await scrollEl.count()) === 0) return false;
    try {
      await scrollEl.evaluate((el) => {
        el.scrollTop = 0;
      });
      await availablePanel
        .locator('.x-grid-row')
        .first()
        .waitFor({ state: 'visible', timeout: 2000 })
        .catch(() => {});
    } catch {
      /* ignore */
    }
    for (let i = 0; i < 50; i++) {
      const row = availablePanel
        .locator('.x-grid-row')
        .filter({ hasText: nameToTry })
        .first();
      try {
        if ((await row.count()) > 0 && (await row.isVisible())) {
          await row.dblclick();
          return true;
        }
      } catch {
        /* ignore */
      }
      try {
        await scrollEl.evaluate((el) => {
          el.scrollTop = (el.scrollTop || 0) + 150;
        });
        // Ext virtualized rows appear after scroll; wait for target if rendered.
        await row
          .waitFor({ state: 'visible', timeout: 400 })
          .catch(() => {});
      } catch {
        break;
      }
    }
    return false;
  }

  async addRecords(recordList) {
    const wizard = this.createProjectWizardScope;
    const availablePanel = wizard
      .locator('.x-panel')
      .filter({ hasText: 'Available System Record Types' })
      .first();

    for (const recordName of recordList) {
      const cleanName = recordName.trim();
      if (!cleanName) continue;
      let added = false;
      const candidates = [
        cleanName,
        cleanName.endsWith('s') && cleanName.length > 1
          ? cleanName.slice(0, -1)
          : null,
      ].filter(Boolean);

      for (const nameToTry of candidates) {
        const row = availablePanel
          .locator('.x-grid-row')
          .filter({ hasText: nameToTry })
          .first();
        try {
          if ((await row.count()) > 0 && (await row.isVisible())) {
            await row.dblclick();
            added = true;
            break;
          }
        } catch {
          /* ignore */
        }
        try {
          await row.scrollIntoViewIfNeeded({ timeout: 8000 });
          await row.waitFor({ state: 'visible', timeout: 2000 });
          await row.dblclick();
          added = true;
          break;
        } catch {
          /* ignore */
        }
        added = await this._scrollPanelAndClickRow(availablePanel, nameToTry);
        if (added) break;
      }
      if (!added) this.log(`Could not add record type '${cleanName}'`);
    }
  }

  async addFeature(featureName) {
    // Component wizard title is "Create Component Project Wizard" — not the
    // exact "Create Project Wizard" scope used by createProject locators.
    const wizard = this.visibleDialog(
      /Create (Component )?Project Wizard|Create Project Wizard/i,
    );
    const inWizard = wizard
      .locator(
        '.x-grid-cell.x-grid-td.x-wrap-cell.x-grid-cell-first.x-unselectable, .x-grid-cell.x-wrap-cell, .x-grid-cell',
      )
      .filter({ hasText: featureName })
      .filter({ visible: true })
      .first();
    const featureTextEl = (await inWizard.isVisible().catch(() => false))
      ? inWizard
      : this.featureList.filter({ hasText: featureName }).first();
    // Feature list is scrollable; QA options are often below the fold.
    await featureTextEl.scrollIntoViewIfNeeded();
    await featureTextEl.waitFor({ state: 'visible', timeout: 15000 });

    const row = featureTextEl.locator('xpath=ancestor::tr[1]').or(featureTextEl.locator('..'));
    const html = await row.first().innerHTML();
    // Already enabled — do not click again.
    if (!html.includes('x-grid-checkcolumn-checked')) {
      await featureTextEl.click();
      await expect
        .poll(async () => {
          const after = await row.first().innerHTML();
          return after.includes('x-grid-checkcolumn-checked');
        }, { timeout: 5000 })
        .toBeTruthy();
    }
  }

  /**
   * Create Project Wizard — single entry for all suites (see wizardCreates.createProject).
   * @param {string} projectName
   * @param {string} projectDesc
   * @param {string} [projectCode]
   * @param {{ projectAdmin?: string, readyTestData?: Record<string, string> }} [opts]
   */
  async createProject(projectName, projectDesc, projectCode, opts = {}) {
    return wizardCreates.createProject(
      this,
      projectName,
      projectDesc,
      projectCode,
      opts,
    );
  }

  async _closeDropdownClickElsewhere() {
    const visibleMenu = this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .first();
    // Escape first — Ext often needs a real outside click to finish closing.
    await this.page.keyboard.press('Escape');
    if (!(await visibleMenu.isVisible().catch(() => false))) {
      await this._dismissSelectProjectIfOpen();
      return;
    }

    // Safe outside click: explorer tree panel header / app title.
    // Never Wiki .x-panel-body (editor) or .tsHeader7 (Switch Project + mask).
    const safe = this.page
      .locator(
        '.tsIntroExplorerTree .x-panel-header, .x-tree-panel .x-panel-header',
      )
      .filter({ visible: true })
      .first()
      .or(
        this.page
          .getByText('Repository Explorer', { exact: true })
          .filter({ visible: true })
          .first(),
      );
    if (await safe.isVisible().catch(() => false)) {
      await safe.click({ force: true }).catch(() => {});
    } else {
      await this.page.keyboard.press('Escape');
    }
    await visibleMenu.waitFor({ state: 'hidden', timeout: 800 }).catch(() => {});
    await this._dismissSelectProjectIfOpen();
    await this.waitForMaskToDisappear().catch(() => {});
  }

  /** If menu-dismiss accidentally opened Select a Project, close it. */
  async _dismissSelectProjectIfOpen() {
    const { ProjectSelectPage } = require('../common/ProjectSelectPage');
    const projectSelect = new ProjectSelectPage(this.page);
    if (await projectSelect.isOpen()) {
      await projectSelect.dismiss().catch(() => {});
      await this.waitForMaskToDisappear().catch(() => {});
    }
  }

  /**
   * Normalize menu labels so mind-map names match live captions with shortcuts.
   * @param {string} text
   * @returns {string}
   */
  normalizeMenuLabel(text) {
    return String(text || '')
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\s*\([^)]*\)\s*$/g, '')
      .trim()
      .toLowerCase();
  }

  /**
   * Compare expected labels against actual menu item names.
   * @param {string[]} expected
   * @param {string[]} actual
   * @returns {{ missing: string[], found: string[] }}
   */
  compareMenuOptions(expected, actual) {
    const normalizedActual = (actual || []).map((t) =>
      this.normalizeMenuLabel(t),
    );
    const missing = (expected || []).filter((item) => {
      const want = this.normalizeMenuLabel(item);
      return !normalizedActual.some(
        (got) => got === want || got.includes(want) || want.includes(got),
      );
    });
    return { missing, found: actual || [] };
  }

  /**
   * Visible menu item text nodes (role=menuitem or menu item text locator).
   */
  visibleMenuItemTexts() {
    return this.page
      .locator('.x-menu-item-text, [role="menuitem"]')
      .filter({ visible: true });
  }

  /**
   * Close any open dropdown / context menus via Escape.
   */
  async closeOpenMenus() {
    const openItem = this.visibleMenuItemTexts().first();
    if (!(await openItem.isVisible().catch(() => false))) {
      return;
    }
    for (let i = 0; i < 2; i++) {
      await this.page.keyboard.press('Escape');
      await openItem
        .waitFor({ state: 'hidden', timeout: 600 })
        .catch(() => {});
      if (!(await openItem.isVisible().catch(() => false))) {
        return;
      }
    }
    await this._closeDropdownClickElsewhere().catch(() => {});
  }

  /**
   * Info Panel action toolbar currently shown (project or record).
   * Project → .tsIntroActionsToolbar; record/package → .tsIntroDetailedEditorActionToolBar.
   */

  getSurfaceLocator(surface) {
    if (surface === 'projectToolbar') {
      return this.actionToolbar;
    }
    if (surface === 'recordToolbar') {
      return this.recordActionToolbar;
    }
    return this.page;
  }

  /**
   * Find a toolbar / tab trigger by visible text or data-qtip substring.
   * @param {'projectToolbar'|'recordToolbar'|'tabView'} surface
   * @param {{ text?: string, qtip?: string }} trigger
   */
  getTrigger(surface, trigger = {}) {
    const scope = this.getSurfaceLocator(surface);
    const qtip = trigger.qtip || '';
    const text = trigger.text || '';

    // Project Share is icon-only; qtip wording varies by build.
    if (
      surface === 'projectToolbar' &&
      (/share|permalink/i.test(qtip) || /share/i.test(text))
    ) {
      return this.shareButton.filter({ visible: true }).first();
    }

    // Record/project Import is often icon-only (title or qtip "Import").
    if (
      (surface === 'recordToolbar' || surface === 'projectToolbar') &&
      (/^import$/i.test(text) || /^import\b/i.test(qtip))
    ) {
      if (surface === 'projectToolbar') {
        return this.importButton;
      }
      return scope
        .getByRole('button', { name: /^Import$/i })
        .or(scope.locator('.x-btn[title*="Import"], .x-btn[data-qtip*="Import"]'))
        .filter({ visible: true })
        .first();
    }

    if (trigger.qtip) {
      return scope
        .locator(`[data-qtip*="${trigger.qtip}"]`)
        .filter({ visible: true })
        .first();
    }
    if (trigger.text) {
      // Prefer known project-toolbar locators when available.
      if (surface === 'projectToolbar') {
        const known = {
          New: this.newButton,
          Reuse: this.reuseButton,
          'Configure Project': this.configureProjectButton,
          Branch: this.branchButton,
          Integration: this.integrationButton,
          Baselines: this.baselineButton,
          Baseline: this.baselineButton,
          More: this.moreButton,
          Tools: this.toolsButton,
          Import: this.importButton,
        };
        if (known[trigger.text]) {
          return known[trigger.text];
        }
      }
      if (surface === 'tabView') {
        const asButton = this.page
          .getByRole('button', { name: trigger.text, exact: true })
          .filter({ visible: true })
          .first();
        if (trigger.text === 'More Options') {
          return asButton;
        }
        return this.page
          .getByRole('tab', { name: trigger.text, exact: true })
          .filter({ visible: true })
          .first()
          .or(asButton)
          .first();
      }
      return scope
        .getByRole('button', { name: trigger.text, exact: true })
        .filter({ visible: true })
        .first();
    }
    throw new Error('getTrigger requires trigger.text or trigger.qtip');
  }

  /**
   * Open a menu from a trigger locator after closing any already-open menus.
   * @param {import('@playwright/test').Locator} triggerLocator
   */
  async openMenu(triggerLocator) {
    await this.closeOpenMenus();
    await this._dismissSelectProjectIfOpen();
    await this.waitForMaskToDisappear().catch(() => {});
    await this.dismissIntroTourIfPresent();
    await triggerLocator.waitFor({ state: 'visible', timeout: 8000 });
    await clickRobust(triggerLocator, 8000);
    const firstItem = this.visibleMenuItemTexts().first();
    if (await firstItem.isVisible().catch(() => false)) return;
    // Icon-only / split buttons sometimes need a second DOM click.
    await this.dismissIntroTourIfPresent();
    await clickRobust(triggerLocator, 5000);
    await firstItem.waitFor({ state: 'visible', timeout: 8000 });
  }

  /**
   * Right-click a tree node and wait for the context menu.
   * @param {string} nodeName
   */
  async openContextMenuOnNode(nodeName) {
    await this.closeOpenMenus();
    await this.waitForMaskToDisappear().catch(() => {});
    await dismissScriptErrorIfPresent(this.page).catch(() => {});
    const tree = new TreeNavigator(this.page);
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await tree.waitTreeVisible(15000);
        // Do not re-select by name when already selected — .first() would steal
        // focus to level-1 when project root and level-2 share the same caption.
        const alreadySelected = this.page
          .locator(
            '.x-tree-view [role="row"].x-grid-item-selected, .x-tree-view [role="row"][aria-selected="true"]',
          )
          .filter({
            has: this.page.getByRole('gridcell', {
              name: nodeName,
              exact: true,
            }),
          })
          .filter({ visible: true })
          .first();
        if (!(await alreadySelected.isVisible().catch(() => false))) {
          await tree.selectNodeByName(nodeName, 10000);
          await settleBusy(this.page, 1000);
        }
        await tree.rightClickNode(nodeName);
        const menu = this.page
          .locator('.x-menu')
          .filter({ visible: true })
          .first();
        await menu.waitFor({ state: 'visible', timeout: 10000 });
        await this.visibleMenuItemTexts()
          .first()
          .waitFor({ state: 'visible', timeout: 5000 });
        return;
      } catch (e) {
        lastErr = e;
        await this.closeOpenMenus().catch(() => {});
        await this.waitForMaskToDisappear().catch(() => {});
        await this.page.keyboard.press('Escape').catch(() => {});
        await settleBusy(this.page, 2000);
      }
    }
    throw lastErr || new Error(`Context menu did not open on "${nodeName}"`);
  }

  /**
   * Visible menuitem labels currently on screen.
   * @param {{ topMostOnly?: boolean }} [opts] when true, read only the last open menu
   * @returns {Promise<string[]>}
   */
  async getVisibleMenuItemNames(opts = {}) {
    const toNames = (texts) =>
      [
        ...new Set(
          (texts || [])
            .map((t) => String(t).replace(/\s+/g, ' ').trim())
            .filter(Boolean),
        ),
      ];

    if (opts.topMostOnly) {
      const menus = this.page.locator('.x-menu').filter({ visible: true });
      const menuCount = await menus.count();
      if (menuCount === 0) return [];
      const items = menus
        .nth(menuCount - 1)
        .locator('.x-menu-item-text')
        .filter({ visible: true });
      return toNames(await items.allInnerTexts().catch(() => []));
    }

    return toNames(
      await this.visibleMenuItemTexts().allInnerTexts().catch(() => []),
    );
  }

  /**
   * Icon tool strip inside an open context menu (Move Down / Move To / Search…).
   * Labels come from data-qtip/title — not .x-menu-item-text.
   * @returns {Promise<string[]>}
   */
  async getVisibleContextMenuHorizontalToolNames() {
    const menu = this.page.locator('.x-menu').filter({ visible: true }).last();
    if (!(await menu.isVisible().catch(() => false))) return [];

    const buttons = menu
      .locator('.x-toolbar .x-btn')
      .filter({ visible: true });
    const raw = await buttons
      .evaluateAll((els) =>
        els
          .filter(
            (el) =>
              !el.classList.contains('x-item-disabled') &&
              !el.classList.contains('x-btn-disabled') &&
              el.getAttribute('aria-disabled') !== 'true',
          )
          .map((el) => {
            let tip =
              el.getAttribute('data-qtip') ||
              el.getAttribute('title') ||
              (el.innerText || '');
            tip = String(tip)
              .replace(/<br[\s\S]*/i, '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            return tip;
          })
          .filter(Boolean)
          .filter((t) => !/^help$/i.test(t)),
      )
      .catch(() => []);

    return [...new Set(raw)];
  }

  /**
   * Open a submenu: click the parent item (More, Expand To, …), assert flyout visible.
   * @param {string} name
   * @param {{ proofLabels?: string[] }} [_opts] kept for callers; unused
   */
  async hoverMenuItem(name, _opts = {}) {
    const menusBefore = await this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .count();

    const item = this.page
      .locator('.x-menu-item')
      .filter({ visible: true })
      .filter({
        has: this.page.locator('.x-menu-item-text').getByText(name, {
          exact: true,
        }),
      })
      .first();

    if (!(await item.isVisible().catch(() => false))) {
      throw new Error(
        `Menu item "${name}" is not visible. Labels: ${(
          await this.getVisibleMenuItemNames()
        ).join(', ') || '(none)'}`,
      );
    }

    await item.locator('.x-menu-item-text').first().click({ timeout: 3000 });

    const flyout = this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .nth(menusBefore);
    const opened = await flyout
      .waitFor({ state: 'visible', timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) {
      throw new Error(
        `Submenu under "${name}" did not open after click. Labels: ${(
          await this.getVisibleMenuItemNames()
        ).join(', ') || '(none)'}`,
      );
    }
  }

  /**
   * Select a repository tree node by caption.
   * waitForEditor false: Info Panel toolbar only — do not wait for Package Properties.
   * @param {string} nodeName
   * @param {number} [timeout]
   * @param {{ waitForEditor?: boolean }} [opts]
   */
  async selectNodeByName(nodeName, timeout = 15000, opts = {}) {
    await this.dismissIntroTourIfPresent();
    if (opts.waitForEditor === false) {
      await settleBusy(this.page, 2000);
      await clearExtMasks(this.page);
    } else {
      await this.waitForMaskToDisappear();
    }
    const tree = new TreeNavigator(this.page);
    await tree.selectNodeByName(nodeName, timeout);
    const toolbarTimeout =
      opts.waitForEditor === false ? Math.min(timeout, 8000) : timeout;
    await this.recordActionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: toolbarTimeout })
      .catch(async () => {
        // Some nodes keep project toolbar briefly; allow either (never hard-fail here).
        await this.actionToolbar
          .filter({ visible: true })
          .first()
          .waitFor({ state: 'visible', timeout: 3000 })
          .catch(() => {});
      });
    if (opts.waitForEditor === false) {
      await clearExtMasks(this.page);
    }
  }

  /**
   * Confirm the selected record matches the expected type via Review qtip.
   * @param {string} reviewTypeHint e.g. "System Package"
   */
  async assertNodeType(reviewTypeHint) {
    const tip = this.recordActionToolbar
      .locator(`[data-qtip*="Review this ${reviewTypeHint}"]`)
      .filter({ visible: true })
      .first();
    const visible = await tip.isVisible().catch(() => false);
    if (!visible) {
      throw new Error(
        `Selected node is not a '${reviewTypeHint}' ` +
          `(Review button data-qtip did not match).`,
      );
    }
  }

  async verifyDropdownOptions(buttonLocator, expectedOptions) {
    const triggerVisible = await buttonLocator.isVisible().catch(() => false);
    if (!triggerVisible) {
      throw new Error(
        '1 toolbar control not visible: menu trigger button is missing, ' +
          'so menu options cannot be checked.',
      );
    }

    await this.openMenu(buttonLocator);
    const actualOptions = await this.getVisibleMenuItemNames();
    const { missing } = this.compareMenuOptions(
      expectedOptions || [],
      actualOptions,
    );
    if (missing.length) {
      await this.closeOpenMenus();
      throw new Error(
        `${missing.length} menu option(s) not visible: ${missing.join(', ')}. ` +
          `Found visible: ${actualOptions.join(', ') || '(none)'}.`,
      );
    }
    await this.closeOpenMenus();
  }

  async verifyNewMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.newButton, expectedOptions);
  }

  async verifyBranchMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.branchButton, expectedOptions);
  }

  async verifyIntegrationMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.integrationButton, expectedOptions);
  }

  async verifyBaselineMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.baselineButton, expectedOptions);
  }

  async verifyMoreMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.moreButton, expectedOptions);
  }

  async verifyToolsMenuOptions(expectedOptions) {
    await this.verifyDropdownOptions(this.toolsButton, expectedOptions);
  }

  async verifyReuseButtonVisible() {
    const visible = await this.reuseButton.isVisible().catch(() => false);
    if (!visible) {
      throw new Error('1 toolbar control not visible: reuseButton.');
    }
  }

  async selectNewMenuOption(optionName) {
    this.log(`New menu -> ${optionName}`);
    await this.dismissIntroTourIfPresent();
    await this.waitForMaskToDisappear();
    await this.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });
    await this.newButton.waitFor({ state: 'visible', timeout: 10000 });

    const pickOption = () =>
      this.page
        .locator('.x-menu-item-text')
        .filter({ visible: true })
        .filter({ hasText: new RegExp(`^${escapeRegExp(optionName)}$`) })
        .first()
        .or(
          this.page
            .getByRole('menuitem', { name: optionName, exact: true })
            .filter({ visible: true })
            .first(),
        )
        .first();

    for (let attempt = 0; attempt < 2; attempt++) {
      await clickRobust(this.newButton, 10000);
      const item = pickOption();
      if (await item.isVisible().catch(() => false)) {
        await clickRobust(item, 10000);
        return;
      }
      await this.closeOpenMenus().catch(() => {});
      // Retry once after ensuring project toolbar is still the active surface.
      await this.actionToolbar
        .filter({ visible: true })
        .first()
        .waitFor({ state: 'visible', timeout: 10000 })
        .catch(() => {});
    }
    const item = pickOption();
    await item.waitFor({ state: 'visible', timeout: 10000 });
    await clickRobust(item, 10000);
  }

  async verifyDialogTitle(expectedTitle) {
    const titleLocator = this.page
      .locator('.x-window-header-text, .x-title-text')
      .filter({ hasText: expectedTitle, visible: true })
      .first();
    await expect(titleLocator).toBeVisible({ timeout: 5000 });
  }

  async closeDialog(closeButtonName = 'Exit') {
    const btn = this.page
      .getByRole('button', { name: closeButtonName, exact: true })
      .filter({ visible: true })
      .first();
    await clickRobust(btn, 15000);
    const yesBtn = this.page
      .getByRole('button', { name: 'Yes', exact: true })
      .filter({ visible: true });
    if ((await yesBtn.count()) > 0) {
      await clickRobust(yesBtn.first(), 10000);
    }
  }

  async waitForMaskToDisappear() {
    // Exit quickly when idle — do not always burn the full settle budget.
    const busy = this.page
      .locator('[role="progressbar"]:visible, .x-mask:visible')
      .first();
    if (await busy.isVisible().catch(() => false)) {
      await settleBusy(this.page, 8000);
    }
    await this.mask.first().waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
    if ((await this.maskMsg.count()) > 0) {
      await this.maskMsg.first().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
    if (await this.mask.first().isVisible().catch(() => false)) {
      await clearExtMasks(this.page);
    }
  }

  _matchesAllowed(opt, allowedList) {
    for (const rt of allowedList) {
      if (rt.includes(opt) || opt.includes(rt)) return true;
      const singularRt = rt.endsWith('s') ? rt.slice(0, -1) : rt;
      const singularOpt = opt.endsWith('s') ? opt.slice(0, -1) : opt;
      if (singularRt === singularOpt || rt === opt) return true;
      if (opt.includes(singularRt) || opt.startsWith(singularRt)) return true;
    }
    return false;
  }

  async _verifyNewMenuRecordTypes(allowedRecordTypes, buttonLocator) {
    const genericOptions = new Set(['Clone Package', 'More', 'Record Type']);
    const target = buttonLocator || this.newButton;
    await target.waitFor({ state: 'visible', timeout: 10000 });
    await target.click({ force: true });
    await this.menuItemText
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 5000 });
    const options = [];
    const count = await this.menuItemText.count();
    for (let i = 0; i < count; i++) {
      const item = this.menuItemText.nth(i);
      if (await item.isVisible()) {
        const t = (await item.innerText()).trim();
        if (t) options.push(t);
      }
    }
    for (const option of options) {
      if (genericOptions.has(option)) continue;
      if (!this._matchesAllowed(option, allowedRecordTypes)) {
        throw new Error(
          `Invalid record-type option '${option}'. Allowed: ${allowedRecordTypes}`,
        );
      }
    }
    await this.page.keyboard.press('Escape');
    await this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'hidden', timeout: 2000 })
      .catch(() => {});
  }

  async createSingleRecordPackage(packageName, recordType) {
    return wizardCreates.createSingleRecordPackage(this, packageName, recordType);
  }

  async createMultipleRecordPackage(packageName, recordTypesList) {
    return wizardCreates.createMultipleRecordPackage(this, packageName, recordTypesList);
  }

  async createNewFolder(folderName) {
    return wizardCreates.createNewFolder(this, folderName);
  }

  /**
   * True when a tree node with this exact caption is visible.
   * @param {string} nodeName
   */
  async isTreeNodeVisible(nodeName) {
    const tree = new TreeNavigator(this.page);
    const { byCell, bySpan } = tree.nodeByName(nodeName);
    if (await byCell.isVisible().catch(() => false)) return true;
    return bySpan.isVisible().catch(() => false);
  }

  async waitForTreeNode(nodeName, timeout = 20000) {
    const { captionMatch } = require('./TreeNavigator');
    const tree = new TreeNavigator(this.page);
    await tree.waitTreeVisible(timeout).catch(() => {});
    // Do not scrollToBottom — Ext tree selection follows scroll and hops every package.
    // Match bare name or "Name [TYPE-n]" when Show Record Disp.Id is on.
    const match = captionMatch(nodeName);
    const bySpan = this.page
      .locator('span.x-tree-node-text')
      .getByText(match)
      .filter({ visible: true })
      .first();
    if (await bySpan.isVisible().catch(() => false)) return;
    const byCell = this.page
      .getByRole('gridcell', { name: match })
      .filter({ visible: true })
      .first();
    await bySpan
      .or(byCell)
      .first()
      .waitFor({ state: 'visible', timeout });
  }

  /**
   * Visible Ext window/dialog used by create wizards.
   * @param {string|RegExp} [title]
   */
  visibleDialog(title) {
    let dialogs = this.page.locator('.x-window').filter({ visible: true });
    if (title) {
      dialogs = dialogs.filter({ hasText: title });
    }
    return dialogs.last();
  }

  /**
   * Locator for the Search-within scope Information dialog
   * ("Search results are limited within the hierarchy of the selected scope").
   */
  searchWithinScopeInfoDialog() {
    return this.page
      .getByRole('dialog')
      .filter({ visible: true })
      .filter({ hasText: /Search results are limited/i })
      .first();
  }

  /**
   * After enabling Search within hierarchy: dismiss the scope tip.
   * Codegen sequence: getByText('×Search results are limited') then button Close.
   * Must run before typing in Search Name/Title, Id.
   */
  async dismissSearchWithinScopeInfo() {
    const scopeTip = this.page
      .getByText(/×?\s*Search results are limited/i)
      .filter({ visible: true })
      .first();
    const appeared = await scopeTip
      .waitFor({ state: 'visible', timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (!appeared) return false;

    // Focus/activate tip (codegen), then Close.
    await scopeTip.click().catch(() => {});
    await this.page
      .getByRole('button', { name: 'Close', exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(
      scopeTip,
      'Search-within scope Information should be gone after Close',
    ).toBeHidden({ timeout: 10000 });
    return true;
  }

  /**
   * If create failed (already exists / Error / Warning), fail with the dialog text.
   * Does not click OK — the failure message must stay visible in the report.
   * @param {string} actionLabel
   */
  async failIfCreateBlockedDialog(actionLabel = 'Create') {
    const box = this.page
      .locator('.x-message-box, .x-window')
      .or(this.page.getByRole('dialog'))
      .or(this.page.getByRole('alertdialog'))
      .filter({ visible: true })
      .filter({
        hasText:
          /already exists|already present|could not be created|unable to create|Error|Warning|Information/i,
      })
      .last();
    if (!(await box.isVisible().catch(() => false))) return false;

    const text = (await box.innerText().catch(() => ''))
      .replace(/\s+/g, ' ')
      .trim();
    // Benign tips (search scope) are not create failures.
    if (/Search results are limited|selected scope/i.test(text)) return false;
    if (
      /already exists|already present|could not be created|unable to create/i.test(
        text,
      ) ||
      (/Information|Error|Warning/i.test(text) &&
        /exists|failed|error|cannot|unable|not created|duplicate/i.test(text))
    ) {
      throw new Error(
        `${actionLabel} blocked by application dialog (not dismissed):\n${text.slice(0, 500)}`,
      );
    }
    return false;
  }

  /**
   * Dismiss Ext Information overlays (message-box or tip) that block the UI.
   * Handles OK (wizards) and Close (Search-within scope tip: "limited within the hierarchy").
   * Throws if the message says the current user cannot view the project
   * (Project Administrator was not set to the creating user).
   * Throws if the message is a create failure (already exists) — do not clear and continue.
   * @returns {Promise<string|null>} dismissed message text, if any
   */
  async dismissInfoDialogIfPresent() {
    // Prefer the known Search-within scope tip (role=dialog + Close).
    if (await this.searchWithinScopeInfoDialog().isVisible().catch(() => false)) {
      await this.dismissSearchWithinScopeInfo();
    }

    let lastText = null;
    for (let i = 0; i < 5; i++) {
      const box = this.page
        .locator('.x-message-box, .x-window, .x-tip')
        .or(this.page.getByRole('dialog'))
        .filter({ visible: true })
        .filter({
          hasText:
            /Information|Search results are limited|selected scope|No templates available|not able to view|product administrator|system admin|already exists|already present/i,
        })
        .last();
      if (!(await box.isVisible().catch(() => false))) return lastText;
      const text = (await box.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      lastText = text;
      if (
        /already exists|already present|could not be created|unable to create/i.test(
          text,
        )
      ) {
        throw new Error(
          `Create blocked by Information dialog (not dismissed):\n${text.slice(0, 500)}`,
        );
      }
      if (/not able to view|product administrator|system admin/i.test(text)) {
        const dismiss = box
          .getByRole('button', { name: /^(OK|Close)$/i })
          .or(box.locator('a.x-btn').filter({ hasText: /^(OK|Close)$/i }))
          .filter({ visible: true })
          .first();
        if (await dismiss.isVisible().catch(() => false)) {
          await dismiss.click({ force: true });
        }
        throw new Error(
          `Component create left the project unviewable (set Project Administrator to the login user). Info: ${text.slice(0, 300)}`,
        );
      }
      const dismiss = box
        .getByRole('button', { name: /^(OK|Close)$/i })
        .or(box.locator('a.x-btn').filter({ hasText: /^(OK|Close)$/i }))
        .filter({ visible: true })
        .first();
      if (await dismiss.isVisible().catch(() => false)) {
        await dismiss.click({ force: true });
        await this.waitForMaskToDisappear();
        continue;
      }
      const headerClose = box
        .getByRole('button', { name: '×' })
        .or(box.locator('.x-tool-close, .x-message-box-close, a.x-tool'))
        .filter({ visible: true })
        .first();
      if (await headerClose.isVisible().catch(() => false)) {
        await headerClose.click({ force: true });
        await this.waitForMaskToDisappear();
        continue;
      }
      return lastText;
    }
    return lastText;
  }

  /**
   * Require TOPTEAM_DISPLAY_NAME for Component create (Project Admin / team member).
   * @returns {string}
   */
  requireDisplayName() {
    const displayName = (env.displayName || this.projectAdminDisplayName || '').trim();
    if (!displayName) {
      throw new Error(
        'TOPTEAM_DISPLAY_NAME is missing in .env — set it to your TopTeam UI display name (e.g. Test User Author).',
      );
    }
    return displayName;
  }

  /**
   * Project Administrator step: select the given display name (or TOPTEAM_DISPLAY_NAME)
   * so the creator can see the new Component after create.
   * @param {string} [displayNameOverride]
   */
  async ensureProjectAdministratorSelected(displayNameOverride) {
    const admin = this.page
      .getByRole('combobox', { name: /Project Administrator/i })
      .filter({ visible: true })
      .first();
    if (!(await admin.isVisible().catch(() => false))) return false;

    const displayName = String(displayNameOverride || '').trim() || this.requireDisplayName();
    await admin.click({ force: true });
    await this.page.waitForTimeout(Timeouts.SHORT_WAIT_MS);

    await admin.fill('').catch(() => {});
    await this.page.keyboard.type(displayName, { delay: 40 }).catch(() => {});
    await this.page.waitForTimeout(Timeouts.MEDIUM_WAIT_MS);

    const opt = this.page
      .getByRole('option', { name: displayName, exact: true })
      .or(
        this.page
          .locator('.x-boundlist-item, .x-list-plain li, [role="option"]')
          .filter({
            hasText: new RegExp(
              `^${displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
            ),
          })
          .first(),
      )
      .filter({ visible: true })
      .first();

    await opt.waitFor({ state: 'visible', timeout: 10000 });
    await opt.click({ force: true });
    this.log(`Project Administrator set to: ${displayName}`);
    return true;
  }

  /**
   * Add only the given user (or TOPTEAM_DISPLAY_NAME) as a team member.
   * Does not click "Add all users and groups".
   * @param {string} [displayNameOverride]
   */
  async addCurrentUserAsTeamMember(displayNameOverride) {
    const displayName = String(displayNameOverride || '').trim() || this.requireDisplayName();
    const available = this.page
      .locator('.x-grid-cell-tsGrdColAvailable, .x-grid-cell')
      .filter({ hasText: new RegExp(`^\\s*${displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) })
      .filter({ visible: true })
      .first();

    if (!(await available.isVisible().catch(() => false))) {
      // Already on the Project Users side (often "Name (Project Administrator)").
      const selected = this.page
        .getByText(new RegExp(`^\\s*${displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s*\\(.*\\))?\\s*$`))
        .filter({ visible: true })
        .first();
      if (await selected.isVisible().catch(() => false)) {
        this.log(`Team member already present: ${displayName}`);
        return true;
      }
      this.log(
        `WARNING: Could not find "${displayName}" in available team members list`,
      );
      return false;
    }

    await available.click({ force: true });
    const addSelected = this.addSelectedUsersBtn.filter({ visible: true }).first();
    if (await addSelected.isVisible().catch(() => false)) {
      await addSelected.click({ force: true });
    } else {
      // Single-add arrow near Add-all (not the Add-all control).
      const singleAdd = this.page
        .locator(
          "a[data-qtip*='Add the selected'], a[data-qtip*='Add selected'], button[data-qtip*='Add the selected']",
        )
        .filter({ visible: true })
        .first();
      if (await singleAdd.isVisible().catch(() => false)) {
        await singleAdd.click({ force: true });
      } else {
        throw new Error(
          `Found "${displayName}" in available users but no Add-selected control (refusing Add-all).`,
        );
      }
    }
    this.log(`Added team member (current user only): ${displayName}`);
    return true;
  }

  /**
   * Click a New-menu option from the record (detail) toolbar.
   * @param {string} optionName
   */
  async selectRecordNewMenuOption(optionName) {
    const openNewMenu = async () => {
      await this.closeOpenMenus();
      await this.waitForMaskToDisappear();
      // New-user Detail Editor tour overlay blocks New until dismissed.
      await this.dismissIntroTourIfPresent();
      const newBtn = this.recordActionToolbar
        .getByRole('button', { name: 'New', exact: true })
        .filter({ visible: true })
        .first();
      await newBtn.waitFor({ state: 'visible', timeout: 10000 });
      await this.dismissIntroTourIfPresent();
      await newBtn.click();
      await this.visibleMenuItemTexts()
        .first()
        .waitFor({ state: 'visible', timeout: 8000 });
    };

    await openNewMenu();

    const direct = this.page
      .locator('.x-menu-item-text')
      .filter({ visible: true })
      .getByText(optionName, { exact: true })
      .first();
    if (await direct.isVisible().catch(() => false)) {
      await direct.click();
      return;
    }

    // Group / Folder sit under New → More flyout (Ideas shows Idea|Bulk|More).
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) await openNewMenu();

      const menusBefore = await this.page
        .locator('.x-menu')
        .filter({ visible: true })
        .count();
      const moreItem = this.page
        .locator('.x-menu-item')
        .filter({ visible: true })
        .filter({
          has: this.page
            .locator('.x-menu-item-text')
            .getByText('More', { exact: true }),
        })
        .first();
      if (!(await moreItem.isVisible().catch(() => false))) break;

      // Ext submenu: hover the row, then click the arrow if flyout stays closed.
      await moreItem.hover();
      let flyout = await this.page
        .locator('.x-menu')
        .filter({ visible: true })
        .nth(menusBefore)
        .waitFor({ state: 'visible', timeout: 1500 })
        .then(() => true)
        .catch(() => false);
      if (!flyout) {
        const arrow = moreItem
          .locator('.x-menu-item-arrow, .x-menu-item-icon')
          .last();
        if (await arrow.isVisible().catch(() => false)) {
          await arrow.hover();
          await arrow.click({ force: true }).catch(() => {});
        } else {
          await moreItem.click({ force: true });
        }
        flyout = await this.page
          .locator('.x-menu')
          .filter({ visible: true })
          .nth(menusBefore)
          .waitFor({ state: 'visible', timeout: 3000 })
          .then(() => true)
          .catch(() => false);
      }

      const nested = this.page
        .locator('.x-menu')
        .filter({ visible: true })
        .locator('.x-menu-item-text')
        .filter({ visible: true })
        .getByText(optionName, { exact: true })
        .first();
      const shown = await nested
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (shown) {
        await nested.click();
        return;
      }
    }
    const seen = await this.page
      .locator('.x-menu-item-text')
      .filter({ visible: true })
      .allInnerTexts()
      .catch(() => []);
    await this.closeOpenMenus().catch(() => {});
    throw new Error(
      `New menu option "${optionName}" not found (direct or under More). Visible: ${JSON.stringify(seen)}`,
    );
  }

  /**
   * Fill a visible name/title field inside the active dialog.
   * Skips Ext picker fields (Select Template / Select Location).
   * @param {string} value
   */
  /**
   * @param {string} value
   * @param {import('@playwright/test').Locator} [dialog]
   */
  async fillVisibleNameField(value, dialog) {
    const scope = dialog || this.visibleDialog();
    const candidates = [
      scope
        .getByPlaceholder(/Enter Name for Group|Enter Name|Name for/i)
        .filter({ visible: true })
        .first(),
      scope.getByRole('textbox', { name: /^Name/i }).filter({ visible: true }).first(),
      scope.getByRole('textbox', { name: /Title/i }).filter({ visible: true }).first(),
      this.nameField,
    ];
    for (const field of candidates) {
      if (await field.isVisible().catch(() => false)) {
        await field.click({ timeout: 3000 }).catch(() => {});
        await field.fill(value);
        return;
      }
    }

    const inputs = scope.locator('input[type="text"]').filter({ visible: true });
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const input = inputs.nth(i);
      const placeholder = ((await input.getAttribute('placeholder')) || '').trim();
      if (/select template|select location|search/i.test(placeholder)) continue;
      await input.click({ timeout: 3000 }).catch(() => {});
      await input.fill(value);
      return;
    }

    throw new Error(
      `Could not find a visible Name/Title field to enter "${value}".`,
    );
  }

  /**
   * Click OK/Create/Finish inside the active dialog (not page chrome).
   */
  async clickDialogPrimaryButton() {
    await this.waitForMaskToDisappear();
    const dialog = this.visibleDialog();
    const btn = dialog
      .getByRole('button', { name: /^(OK|Create|Finish)$/i })
      .filter({ visible: true })
      .first();
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click({ force: true });
  }

  /**
   * Click Next inside a dialog (role button or Ext a.x-btn).
   * @param {import('@playwright/test').Locator} [dialog]
   * @returns {Promise<boolean>}
   */
  async clickDialogNextIfPresent(dialog) {
    await this.dismissInfoDialogIfPresent();
    const scope = dialog || this.visibleDialog();
    const next = scope
      .getByRole('button', { name: /^Next/i })
      .or(scope.locator('a.x-btn').filter({ hasText: /^Next/i }))
      .filter({ visible: true })
      .first();
    if (!(await next.isVisible().catch(() => false))) return false;
    if (await next.isDisabled().catch(() => false)) return false;
    await next.click({ force: true });
    await this.waitForMaskToDisappear();
    await this.dismissInfoDialogIfPresent();
    return true;
  }

  /**
   * After create Save/OK: fail on already-exists / create errors; dismiss only benign tips.
   * Call before the next tree/menu action so a stuck prompt does not block clicks.
   */
  async settleAfterCreateSubmit() {
    await this.waitForMaskToDisappear();
    await this.failIfCreateBlockedDialog('Create Save/OK');
    await this.dismissInfoDialogIfPresent();
    await this.failIfCreateBlockedDialog('Create Save/OK');
    const infoBox = this.page
      .locator('.x-message-box')
      .filter({ visible: true })
      .filter({ hasText: /Information/i })
      .first();
    await expect(
      infoBox,
      'Information prompt should be cleared after create Save/OK (or reported as create failure)',
    ).toBeHidden({ timeout: 10000 });
  }

  /**
   * Enter a name and click Create/OK whether a wizard dialog or detail editor opened.
   * One primary submit only — a second Create/OK/Save can fire two commands
   * (e.g. Group → "already exists").
   * @param {string} value
   */
  async submitNamedCreate(value) {
    await this.waitForMaskToDisappear();
    const dialogVisible = await this.visibleDialog()
      .isVisible()
      .catch(() => false);
    if (dialogVisible) {
      await this.fillVisibleNameField(value);
      // OneView wizard uses Next after name; Group uses OK — click once.
      const primary = this.visibleDialog()
        .getByRole('button', { name: /^(OK|Create)$/i })
        .filter({ visible: true })
        .first();
      if (await primary.isVisible().catch(() => false)) {
        await primary.click({ force: true });
      } else {
        await this.clickDialogNextIfPresent();
      }
      await this.waitForMaskToDisappear();
      await this.failIfCreateBlockedDialog(`Create '${value}'`);
      // Only Finish after create — never a second Create/OK/Save.
      const finish = this.visibleDialog()
        .getByRole('button', { name: /^Finish$/i })
        .filter({ visible: true })
        .first();
      if (await finish.isVisible().catch(() => false)) {
        await finish.click({ force: true }).catch(() => {});
        await this.waitForMaskToDisappear();
      }
      await this.settleAfterCreateSubmit();
      return;
    }

    // Detail-editor create path (common for Group / some OneView flows).
    const nameField = this.page
      .getByRole('textbox', { name: /Name/i })
      .filter({ visible: true })
      .first();
    await nameField.waitFor({ state: 'visible', timeout: 15000 });
    await nameField.fill(value);
    const create = this.page
      .getByRole('button', { name: /^(Create|OK|Save)$/i })
      .filter({ visible: true })
      .first();
    // Single Save/Create/OK click.
    await create.click({ force: true });
    await this.settleAfterCreateSubmit();
  }

  /**
   * Leave OneView / other editors and land back on the Repository Explorer tree.
   */
  async returnToRepositoryExplorer() {
    await this.forceCloseAllWindows().catch(() => {});
    const tree = this.page.locator('.x-tree-view').first();
    if (await tree.isVisible().catch(() => false)) {
      const refresh = this.page
        .getByRole('button', { name: 'Refresh Explorer', exact: true })
        .filter({ visible: true })
        .first();
      if (await refresh.isVisible().catch(() => false)) return;
    }
    const base = env.baseUrl || '';
    if (base) {
      await this.page.goto(`${base}#ReposExplorer`);
    }
    await this.dismissIntroTourIfPresent();
    await tree.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Click the tree toolbar Refresh Explorer control and wait for settle.
   */
  async refreshExplorer() {
    this.log('Refreshing Repository Explorer tree');
    await this.returnToRepositoryExplorer();
    const refresh = this.page
      .getByRole('button', { name: 'Refresh Explorer', exact: true })
      .filter({ visible: true })
      .first();
    await refresh.waitFor({ state: 'visible', timeout: 10000 });
    await refresh.click({ force: true });
    await this.waitForMaskToDisappear();
    await settleBusy(this.page, 10000);
    await clearExtMasks(this.page);
    await this.dismissIntroTourIfPresent();
  }

  /**
   * Expand a tree node so children become visible.
   * @param {string} nodeName
   */
  async expandTreeNode(nodeName) {
    const tree = new TreeNavigator(this.page);
    const { byCell, bySpan } = tree.nodeByName(nodeName);
    const label = (await byCell.isVisible().catch(() => false)) ? byCell : bySpan;
    await label.waitFor({ state: 'visible', timeout: 10000 });
    const row = label.locator('xpath=ancestor::tr[1]');
    const expander = row
      .locator(
        '.x-tree-expander, .x-tree-elbow-plus, .x-tree-elbow-end-plus, img.x-tree-ec-icon',
      )
      .first();
    if (await expander.isVisible().catch(() => false)) {
      const expanded = await row.getAttribute('aria-expanded').catch(() => null);
      if (expanded !== 'true') {
        await expander.click({ force: true });
        await settleBusy(this.page, 3000);
      }
    }
  }

  /**
   * Right-click a parent and choose Refresh Child Records.
   * @param {string} parentName
   */
  async refreshChildRecordsOnNode(parentName) {
    this.log(`Refresh Child Records on "${parentName}"`);
    await this.closeOpenMenus().catch(() => {});
    const tree = new TreeNavigator(this.page);
    await tree.rightClickNode(parentName);
    const item = this.page
      .locator('.x-menu-item-text')
      .filter({ visible: true })
      .getByText(/Refresh Child Records/i)
      .first();
    await item.waitFor({ state: 'visible', timeout: 5000 });
    await item.click();
    await this.waitForMaskToDisappear();
    await settleBusy(this.page, 10000);
  }

  /**
   * Repository Explorer tree search box (placeholder Search Name/Title, Id).
   * Not global "Search in Repository".
   */
  explorerTreeSearchBox() {
    return this.page
      .getByPlaceholder('Search Name/Title, Id')
      .filter({ visible: true })
      .first()
      .or(
        this.page
          .getByPlaceholder(/Search Name\/Title/i)
          .filter({ visible: true })
          .first(),
      );
  }

  /**
   * Type into RE tree Search Name/Title, Id and pick a result.
   * Picker shows a Name/Id grid (and sometimes boundlist). Never press Enter.
   * @param {string} nodeName
   * @param {{ waitForEditor?: boolean, requireHit?: boolean }} [opts]
   * @returns {Promise<boolean>} true when a picker hit was clicked
   */
  async _runTreeSearch(nodeName, opts = {}) {
    const requireHit = opts.requireHit !== false;
    await this.dismissSearchWithinScopeInfo().catch(() => {});
    await this.dismissInfoDialogIfPresent().catch(() => {});
    const search = this.explorerTreeSearchBox();
    await search.waitFor({ state: 'visible', timeout: 10000 });
    await search.click({ force: true });
    await search.fill('');
    // Ext picker needs key events to load results.
    await search.pressSequentially(String(nodeName), { delay: 20 });

    const escaped = String(nodeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Primary: Name/Id picker grid under Search Name/Title, Id (not Advanced Search).
    const pickerGrid = this.page
      .getByRole('grid')
      .filter({ visible: true })
      .filter({
        has: this.page.getByRole('columnheader', { name: 'Name', exact: true }),
      })
      .filter({
        has: this.page.getByRole('columnheader', { name: 'Id', exact: true }),
      })
      .first();
    const gridRow = pickerGrid
      .getByRole('row')
      .filter({ hasText: new RegExp(escaped, 'i') })
      .filter({
        hasNot: this.page.getByRole('columnheader'),
      })
      .first();
    const boundItem = this.page
      .locator('.x-boundlist-item')
      .filter({ visible: true })
      .filter({ hasText: new RegExp(escaped, 'i') })
      .first();

    const gridHit = await gridRow
      .waitFor({ state: 'visible', timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (gridHit) {
      await gridRow.click({ force: true });
      await this.waitForMaskToDisappear();
      return true;
    }

    const boundHit = await boundItem
      .waitFor({ state: 'visible', timeout: 2000 })
      .then(() => true)
      .catch(() => false);
    if (boundHit) {
      await boundItem.click({ force: true });
      await this.waitForMaskToDisappear();
      return true;
    }

    if (requireHit) {
      throw new Error(
        `RE tree search: no picker hit for "${nodeName}" under Search Name/Title, Id`,
      );
    }
    return false;
  }

  /**
   * Clear RE Search Name/Title, Id and optionally dismiss Information.
   * @param {{ dismissInformation?: boolean }} [opts] dismissInformation defaults true
   */
  async _clearTreeSearchBox(opts = {}) {
    const dismissInformation = opts.dismissInformation !== false;
    const search = this.explorerTreeSearchBox();
    if (await search.isVisible().catch(() => false)) {
      await search.click({ force: true }).catch(() => {});
      await this.page.keyboard.press('Escape').catch(() => {});
      const clearTrigger = search
        .locator(
          'xpath=ancestor::*[contains(@class,"x-form-trigger-wrap") or contains(@class,"x-form-item")][1]//*[contains(@class,"x-form-clear-trigger") or contains(@class,"x-form-clear-trigger-over")]',
        )
        .first();
      if (await clearTrigger.isVisible().catch(() => false)) {
        await clearTrigger.click({ force: true }).catch(() => {});
      } else {
        await search.fill('');
      }
      await this.page.keyboard.press('Escape').catch(() => {});
    }
    if (dismissInformation) {
      await this.dismissInfoDialogIfPresent().catch(() => {});
    }
  }

  /**
   * True when RE tree Search Name/Title, Id picker lists the caption.
   * @param {string} nodeName
   */
  async treeSearchHasHit(nodeName) {
    try {
      const search = this.explorerTreeSearchBox();
      await search.waitFor({ state: 'visible', timeout: 10000 });
      await search.click({ force: true });
      await search.fill('');
      await search.fill(nodeName);
      const escaped = String(nodeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const item = this.page
        .locator('.x-boundlist-item')
        .filter({ visible: true })
        .filter({ hasText: new RegExp(escaped, 'i') })
        .first();
      const hit = await item
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      await this._clearTreeSearchBox();
      return hit;
    } catch {
      await this._clearTreeSearchBox().catch(() => {});
      return false;
    }
  }

  /**
   * Locate and select a node via RE tree Search Name/Title, Id picker (no Enter).
   * @param {string} nodeName
   * @param {{ waitForEditor?: boolean, parentName?: string }} [opts]
   */
  async selectNodeViaSearch(nodeName, opts = {}) {
    await this._runTreeSearch(nodeName, { ...opts, requireHit: true });
    try {
      await this.waitForTreeNode(nodeName, 8000);
    } catch {
      this.log(
        `Node "${nodeName}" not selected after picker — refreshing explorer and retrying`,
      );
      await this.refreshExplorer();
      if (opts.parentName) {
        try {
          await this.selectNodeByName(opts.parentName, 8000, {
            waitForEditor: false,
          });
          await this.expandTreeNode(opts.parentName);
        } catch (e) {
          this.log(
            `Parent expand for "${opts.parentName}" skipped: ${e.message || e}`,
          );
        }
      }
      await this._runTreeSearch(nodeName, { ...opts, requireHit: true });
      await this.waitForTreeNode(nodeName, 15000);
    }
    await this.selectNodeByName(nodeName, 8000, opts);
  }

  /**
   * Click a More-menu item (optional submenu) on the visible Info Panel.
   * @param {string} label
   * @param {{ submenuLabel?: string }} [opts]
   */
  async runMoreMenuAction(label, opts = {}) {
    await this.closeOpenMenus().catch(() => {});
    const toolbar =
      (await this.getVisibleInfoPanelToolbar()) || this.recordActionToolbar;
    const more = toolbar
      .getByRole('button', { name: 'More', exact: true })
      .filter({ visible: true })
      .first()
      .or(
        this.page
          .getByRole('button', { name: 'More', exact: true })
          .filter({ visible: true })
          .first(),
      );
    await this.openMenu(more);
    if (opts.submenuLabel) {
      await this.hoverMenuItem(label);
      const child = this.page
        .locator('.x-menu')
        .filter({ visible: true })
        .last()
        .locator('.x-menu-item-text')
        .getByText(opts.submenuLabel, { exact: true })
        .first();
      await child.waitFor({ state: 'visible', timeout: 5000 });
      await child.click();
    } else {
      const item = this.page
        .locator('.x-menu-item-text')
        .filter({ visible: true })
        .getByText(label, { exact: true })
        .first();
      await item.waitFor({ state: 'visible', timeout: 5000 });
      await item.click();
    }
    await settleBusy(this.page, 5000);
  }

  /**
   * Click a visible Ext menu item by label (normalizeMenuLabel match).
   * @param {string} label
   * @param {{ withinLastMenu?: boolean }} [opts]
   */
  async clickVisibleMenuItemByLabel(label, opts = {}) {
    const want = this.normalizeMenuLabel(label);
    const scope = opts.withinLastMenu
      ? this.page.locator('.x-menu').filter({ visible: true }).last()
      : this.page;
    const texts = scope
      .locator('.x-menu-item-text')
      .filter({ visible: true });
    const count = await texts.count();
    /** @type {{ el: import('@playwright/test').Locator, score: number }[]} */
    const hits = [];
    for (let i = 0; i < count; i++) {
      const el = texts.nth(i);
      const raw = (await el.innerText().catch(() => '')).trim();
      const got = this.normalizeMenuLabel(raw);
      let score = 0;
      if (got === want) score = 3;
      else if (got.startsWith(want) || want.startsWith(got)) score = 2;
      else if (want.length > 2 && (got.includes(want) || want.includes(got)))
        score = 1;
      if (score) hits.push({ el, score });
    }
    hits.sort((a, b) => b.score - a.score);
    if (hits.length) {
      const el = hits[0].el;
      const item = el
        .locator('xpath=ancestor::*[contains(@class,"x-menu-item")][1]')
        .or(el);
      await item.click({ timeout: 5000 }).catch(async () => {
        await el.click({ force: true });
      });
      return;
    }
    const seen = await texts.allInnerTexts().catch(() => []);
    throw new Error(
      `Menu item "${label}" is not visible. Found: ${(seen || [])
        .map((t) => String(t).replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join(', ') || '(none)'}`,
    );
  }

  /**
   * Right-click a tree node and click a context-menu item (optional submenu).
   * @param {string} nodeName
   * @param {string} label
   * @param {{ submenuLabel?: string }} [opts]
   */
  async runRightClickAction(nodeName, label, opts = {}) {
    await this.openContextMenuOnNode(nodeName);
    if (opts.submenuLabel) {
      await this.hoverMenuItem(label);
      await this.clickVisibleMenuItemByLabel(opts.submenuLabel, {
        withinLastMenu: true,
      });
    } else {
      await this.clickVisibleMenuItemByLabel(label);
    }
    await settleBusy(this.page, 5000);
  }

  /**
   * Click a toolbar / tab trigger by text or qtip.
   * @param {{ text?: string, qtip?: string, surface?: string }} trigger
   */
  async runToolbarTrigger(trigger = {}) {
    await this.closeOpenMenus().catch(() => {});
    const surface = trigger.surface || 'recordToolbar';
    const locator = this.getTrigger(surface, trigger);
    await locator.waitFor({ state: 'visible', timeout: 10000 });
    try {
      await locator.click({ timeout: 5000 });
    } catch {
      await locator.evaluate((el) => el.click());
    }
    await settleBusy(this.page, 5000);
  }

  /**
   * Accept or dismiss a visible confirm/alert dialog.
   * @param {{ accept?: boolean, buttonName?: RegExp|string }} [opts]
   */
  async confirmVisibleDialog(opts = {}) {
    const accept = opts.accept === true;
    const buttonName =
      opts.buttonName ||
      (accept ? /^(Yes|OK|Delete|Finish|Create)$/i : /^(No|Cancel|Close)$/i);
    const dialog = this.page
      .getByRole('alertdialog')
      .or(this.page.getByRole('dialog'))
      .or(this.page.locator('.x-window').filter({ visible: true }))
      .filter({ visible: true })
      .first();
    if (!(await dialog.isVisible().catch(() => false))) {
      return false;
    }
    const btn = dialog
      .getByRole('button', { name: buttonName })
      .filter({ visible: true })
      .first();
    if (!(await btn.isVisible().catch(() => false))) {
      await this.page.keyboard.press('Escape').catch(() => {});
      return false;
    }
    await btn.click({ force: true });
    await this.waitForMaskToDisappear();
    return true;
  }

  /**
   * Select node if needed, then run a More-menu action.
   * @param {string} nodeName
   * @param {string} label
   * @param {{ submenuLabel?: string }} [opts]
   */
  async runMoreOnNode(nodeName, label, opts = {}) {
    if (nodeName) {
      await this.selectNodeByName(nodeName, 8000, { waitForEditor: false });
    }
    await this.runMoreMenuAction(label, opts);
  }

  /**
   * True when dialog has a fillable name input (not template/location pickers).
   * @param {import('@playwright/test').Locator} dialog
   */
  async dialogHasNameField(dialog) {
    const scope = dialog || this.visibleDialog();
    if (
      await scope
        .getByPlaceholder(/Enter Name|Name for/i)
        .filter({ visible: true })
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      return true;
    }
    if (
      await scope
        .getByRole('textbox', { name: /^Name/i })
        .filter({ visible: true })
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      return true;
    }
    const inputs = scope.locator('input[type="text"]').filter({ visible: true });
    const count = await inputs.count();
    for (let i = 0; i < count; i++) {
      const placeholder = (
        (await inputs.nth(i).getAttribute('placeholder')) || ''
      ).trim();
      if (/select template|select location|search/i.test(placeholder)) continue;
      return true;
    }
    return false;
  }

  /**
   * Pick an existing OneView in Quick Explorer (clone source).
   */
  async pickOneViewCloneSource() {
    const explorer = this.page
      .getByRole('dialog', { name: /Quick Explorer/i })
      .or(
        this.page
          .locator('.x-window')
          .filter({ visible: true })
          .filter({ hasText: /Select the OneView Document you want to clone/i }),
      )
      .first();
    await explorer.waitFor({ state: 'visible', timeout: 15000 });
    const source = explorer
      .locator('[role="row"], .x-grid-row')
      .filter({ hasText: /OneV-|Requirements Document|OneView/i })
      .filter({ visible: true })
      .first();
    await source.waitFor({ state: 'visible', timeout: 10000 });
    await source.click({ force: true });
    await explorer
      .getByRole('button', { name: 'OK', exact: true })
      .filter({ visible: true })
      .first()
      .click({ force: true });
    await this.waitForMaskToDisappear();
  }

  /**
   * Choose how to create OneView: prefer "New OneView Document", else clone.
   * @param {import('@playwright/test').Locator} wizard
   */
  async chooseOneViewCreateMode(wizard) {
    await this.dismissInfoDialogIfPresent();
    const labels = wizard.locator('.x-form-cb-label').filter({ visible: true });
    const count = await labels.count();
    let fresh;
    let clone;
    for (let i = 0; i < count; i++) {
      const label = labels.nth(i);
      const text = ((await label.innerText()) || '').trim();
      if (/^New OneView Document$/i.test(text) || /blank|without template|empty/i.test(text)) {
        fresh = label;
      }
      if (/clone/i.test(text)) clone = label;
    }

    if (fresh) {
      await fresh.click();
      await this.dismissInfoDialogIfPresent();
      return 'new';
    }
    if (clone) {
      await clone.click();
      await this.dismissInfoDialogIfPresent();
      return 'clone';
    }
    return 'unknown';
  }

  /**
   * Create an OneView Document from the project New menu.
   * @param {string} documentName
   */
  async createOneViewDocument(documentName) {
    return wizardCreates.createOneViewDocument(this, documentName);
  }

  /**
   * After create: prefer expand parent + tree scroll; RE Search Name/Title, Id picker last.
   * @param {string} nodeName
   * @param {{ parentName?: string }} [opts]
   */
  async ensureCreatedNodeVisible(nodeName, opts = {}) {
    await this.returnToRepositoryExplorer().catch(() => {});

    if (opts.parentName) {
      try {
        await this.selectNodeByName(opts.parentName, 8000, {
          waitForEditor: false,
        });
        await this.expandTreeNode(opts.parentName);
      } catch {
        // parent optional for first visibility check
      }
    }

    if (await this.isTreeNodeVisible(nodeName)) {
      await this.selectNodeByName(nodeName, 8000, { waitForEditor: false });
      return;
    }

    if (await this.scrollTreeUntilCaption(nodeName, 12000)) {
      await this.selectNodeByName(nodeName, 8000, { waitForEditor: false });
      return;
    }

    try {
      await this.selectNodeViaSearch(nodeName, {
        waitForEditor: false,
        parentName: opts.parentName,
      });
    } catch (e) {
      throw new Error(
        `Created node "${nodeName}" not found after scroll and RE tree Search Name/Title, Id. ` +
          `Reason: ${e.message || e}`,
      );
    }
  }

  /**
   * Cached mode: RE Search often misses a just-created node until Refresh Explorer.
   * Refresh, then ensure the created node is visible/selectable.
   * Use after any create when Query Mode is Cached.
   * @param {string} nodeName
   * @param {{ parentName?: string }} [opts]
   */
  async ensureCreatedNodeVisibleInCached(nodeName, opts = {}) {
    await this.refreshExplorer();
    await this.ensureCreatedNodeVisible(nodeName, opts);
  }

  /**
   * Open Show record location (pin) and return hierarchy path captions if menu opens.
   * @returns {Promise<{ opened: boolean, path: string[] }>}
   */
  async openRecordLocationMenu() {
    const pin = this.page
      .locator(
        '[data-qtip*="Show record location" i], [data-qtip*="record location" i], [data-qtip*="Record Location" i]',
      )
      .filter({ visible: true })
      .first();
    if (!(await pin.isVisible().catch(() => false))) {
      return { opened: false, path: [] };
    }
    await pin.click({ force: true });
    const menu = this.page
      .locator('.x-menu, .x-panel.x-layer')
      .filter({ visible: true })
      .filter({ hasText: /Record Location/i })
      .first();
    const opened = await menu
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (!opened) return { opened: false, path: [] };
    const pathText = ((await menu.innerText().catch(() => '')) || '')
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s && !/^Open In$/i.test(s) && !/^Record Location$/i.test(s));
    return { opened: true, path: pathText };
  }

  /**
   * Create a Group under an existing package via record New → More → Group.
   * @param {string} packageName
   * @param {string} groupName
   * @param {{ refreshAfterCreate?: boolean }} [opts] — Cached: Refresh before ensure (Search miss until Refresh)
   */
  async createGroupUnderPackage(packageName, groupName, opts = {}) {
    return wizardCreates.createGroupUnderPackage(this, packageName, groupName, opts);
  }

  /**
   * Create Group under package while Query Mode is Cached.
   * Create → Refresh Explorer → ensure child visible (Search misses until Refresh).
   * @param {string} packageName
   * @param {string} groupName
   */
  async createGroupUnderPackageInCached(packageName, groupName) {
    return wizardCreates.createGroupUnderPackageInCached(this, packageName, groupName);
  }

  /**
   * Currently set project from system header label (.tsHeader7).
   * Never uses Select a Project dialog or RE tree.
   * @returns {Promise<string>}
   */
  async getSelectedProjectName() {
    await this.headerProjectName.waitFor({ state: 'visible', timeout: 15000 });
    return (await this.headerProjectName.innerText())
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Assert the currently set project via system header only.
   * @param {string} expectedName
   */
  async verifySelectedProject(expectedName) {
    await expect
      .poll(async () => this.getSelectedProjectName(), {
        timeout: 20000,
        message: `Expected selected project "${expectedName}" (from .tsHeader7)`,
      })
      .toBe(expectedName);
    this.log(`Verified selected project (header): ${expectedName}`);
  }

  /**
   * Tree root project caption (aria-level=1 row).
   * @returns {Promise<string>}
   */
  async getTreeRootProjectName() {
    const rootCell = this.page
      .locator(
        '.x-tree-view [role="row"][aria-level="1"] [role="gridcell"], .tsIntroExplorerTree [role="row"][aria-level="1"] [role="gridcell"]',
      )
      .filter({ visible: true })
      .first();
    await rootCell.waitFor({ state: 'visible', timeout: 20000 });
    return (await rootCell.innerText()).replace(/\s+/g, ' ').trim();
  }

  /**
   * Full browser reload (not RE Refresh). Caller must re-settle RE afterward.
   */
  async refreshCompleteBrowser() {
    this.log('Full browser refresh (page.reload)');
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.dismissIntroTourIfPresent();
    await dismissScriptErrorIfPresent(this.page).catch(() => {});
  }

  /**
   * After reload / Switch Project: header (.tsHeader7) and tree root must match expected.
   * @param {string} expectedName
   */
  async verifyHeaderMatchesTreeProject(expectedName) {
    await this.verifySelectedProject(expectedName);
    await expect
      .poll(async () => this.getTreeRootProjectName(), {
        timeout: 20000,
        message: `Expected tree root project "${expectedName}"`,
      })
      .toBe(expectedName);
    const header = await this.getSelectedProjectName();
    const treeRoot = await this.getTreeRootProjectName();
    expect(
      header,
      `App header "${header}" must match tree root "${treeRoot}"`,
    ).toBe(treeRoot);
    this.log(
      `Verified header and tree project match: ${expectedName}`,
    );
  }

  /**
   * Open system-header Switch Project → Select a Project dialog.
   * @returns {Promise<import('../common/ProjectSelectPage').ProjectSelectPage>}
   */
  async openSwitchProjectDialog() {
    await this.forceCloseAllWindows().catch(() => {});
    await this.waitForMaskToDisappear().catch(() => {});
    await this.dismissIntroTourIfPresent();
    const headerSwitch = this.page
      .locator('.tsIntroProjectLink')
      .getByRole('link', { name: 'Switch Project', exact: true })
      .filter({ visible: true })
      .first();
    const switchLink = (await headerSwitch.isVisible().catch(() => false))
      ? headerSwitch
      : this.page
          .getByRole('link', { name: 'Switch Project', exact: true })
          .filter({ visible: true })
          .first();
    await switchLink.waitFor({ state: 'visible', timeout: 15000 });
    await switchLink.click();
    const { ProjectSelectPage } = require('../common/ProjectSelectPage');
    const projectSelect = new ProjectSelectPage(this.page);
    await projectSelect.waitUntilOpen();
    return projectSelect;
  }

  /**
   * After Select a Project OK: wait for mask/header/toolbar, then verify header.
   * @param {string} projectName
   */
  async waitForProjectLoadAfterSwitch(projectName) {
    await this.waitForMaskToDisappear().catch(() => {});
    await settleBusy(this.page, 20000).catch(() => {});
    await this.dismissIntroTourIfPresent();
    await this.headerProjectName.waitFor({ state: 'visible', timeout: 30000 });
    await this.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.verifySelectedProject(projectName);
  }

  /**
   * Switch Project via header link → Select a Project dialog (never RE tree search).
   * selectProject must click the row + OK; we then wait for load (mask / header).
   * @param {string} projectName
   * @param {{ refreshFirst?: boolean, maxFindAttempts?: number }} [opts]
   */
  async switchProject(projectName, opts = {}) {
    this.log(`Switch Project → ${projectName}`);
    const projectSelect = await this.openSwitchProjectDialog();
    await projectSelect.selectProject(projectName, {
      refreshFirst: opts.refreshFirst !== false,
      maxFindAttempts: opts.maxFindAttempts,
    });
    await this.waitForProjectLoadAfterSwitch(projectName);
  }

  /**
   * One search in Switch Project. If missing, dismiss dialog and return false
   * (does not refresh/search repeatedly).
   * @param {string} projectName
   * @returns {Promise<boolean>}
   */
  async trySwitchProject(projectName) {
    this.log(`Try Switch Project → ${projectName} (single search)`);
    const projectSelect = await this.openSwitchProjectDialog();
    const listed = await projectSelect.isProjectListed(projectName);
    if (!listed) {
      this.log(`Project not in list: ${projectName} — dismiss`);
      await projectSelect.dismiss();
      return false;
    }
    await projectSelect.selectProject(projectName, {
      refreshFirst: false,
      maxFindAttempts: 0,
    });
    await this.waitForProjectLoadAfterSwitch(projectName);
    return true;
  }

  /**
   * Click a visible Ext wizard button by exact inner text (force past masks when needed).
   * @param {string[]} names
   * @returns {Promise<string|null>}
   */
  async clickWizardButton(names, dialogTitle) {
    const win = dialogTitle
      ? this.visibleDialog(dialogTitle)
      : this.visibleDialog();
    await this.waitForMaskToDisappear();
    for (const name of names) {
      const btn = win
        .locator('a.x-btn')
        .filter({ visible: true })
        .filter({
          has: this.page.locator('.x-btn-inner', {
            hasText: new RegExp(
              `^${String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
            ),
          }),
        })
        .first();
      if (!(await btn.isVisible().catch(() => false))) continue;
      try {
        await btn.click({ timeout: 5000 });
      } catch {
        try {
          await btn.click({ force: true });
        } catch {
          // Ext wizard footers are often "outside viewport" under masks — DOM click.
          await btn.evaluate((el) => el.click());
        }
      }
      return name;
    }
    return null;
  }

  /**
   * Create a Project Group via New → Project Group wizard.
   * Flow (captured): name → Next > → Create → Finish.
   * @param {string} groupName
   */
  async createProjectGroup(groupName) {
    return wizardCreates.createProjectGroup(this, groupName);
  }

  /**
   * Create a Component Project via New → Component / Catalog Project (linear wizard).
   * Path: Create and Configure → type → details → admin/team → features → record types → Create.
   * Proof: header and tree root must equal projectName after Finish.
   * @param {string} projectName
   * @param {string} componentType e.g. 'Block [BLOCK]'
   * @param {string} projectAdmin display name for Project Administrator + team member
   * @param {string[]} [features] feature row labels to enable if not already checked
   * @param {string} [description]
   */
  async createComponentProject(projectName,
    componentType,
    projectAdmin,
    features = [],
    description = 'Component project for accessibility',) {
    return wizardCreates.createComponentProject(this, projectName, componentType, projectAdmin, features, description);
  }
}

/**
 * Mixins attached explicitly so "where is isInfoPanelVisible / dragTreeNodeOntoNode?"
 * is discoverable: see infoPanelVsDetailEditor.js and rightClickTreeOutcomes.js.
 */
RepositoryExpPage.mixins = {
  infoPanelVsDetailEditor: require('./infoPanelVsDetailEditor'),
  rightClickTreeOutcomes: require('./rightClickTreeOutcomes'),
};
Object.assign(
  RepositoryExpPage.prototype,
  RepositoryExpPage.mixins.infoPanelVsDetailEditor,
  RepositoryExpPage.mixins.rightClickTreeOutcomes,
);

module.exports = { RepositoryExpPage };
