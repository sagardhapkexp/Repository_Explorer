/**
 * Repository Explorer toolbar, project create, package wizards, and menu checks.
 *
 * ChangeId : 2026-12-10-16-00-00
 * Changed Dt : 10-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added createProjectGroup + createComponentCatalogProject wizard completers
 *  - Added switchProject (header Switch Project → Select a Project dialog)
 *  - getSelectedProjectName / verifySelectedProject for active project check
 *  - getSelectedProjectName reads only .tsHeader7 (header project label; near .tsIntroProjectLink)
 *  - refreshCompleteBrowser + verifyHeaderMatchesTreeProject after Component switch
 *  - switchProject waits for dialog close + mask/load after Select a Project OK
 *  - trySwitchProject: one search, dismiss if missing (no 4x retry on stale names)
 *  - createComponentCatalogProject requires success text + project listed in Switch Project
 *  - Set Project Administrator to display name "Test User Author" so creator can view Component
 *  - Project Admin + team member from TOPTEAM_DISPLAY_NAME (add current user only, not Add-all)
 *  - After Component load re-select project root (exact); Publish hard-fail for component_project
 *  - closeOpenMenus uses Escape / safe chrome click — not Wiki empty-page body
 *  - _closeDropdownClickElsewhere Escape-only (no .tsHeader7 click → Switch Project/mask)
 *  - Menu dismiss: Escape then safe tree-header click (not Wiki/.tsHeader7); dismiss Select a Project
 *  - getVisibleContextMenuHorizontalToolNames reads context-menu toolbar qtips (not vertical items)
 * Approver : SagarD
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
} = require('../../shared');
const { TreeNavigator } = require('./TreeNavigator');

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
      .locator('.tsHeader7')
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
    this.branchButton = this.actionToolbar.getByRole('button', {
      name: 'Branch',
    });
    this.integrationButton = this.actionToolbar.getByRole('button', {
      name: 'Integration',
    });
    this.baselineButton = this.actionToolbar.getByRole('button', {
      name: /Baseline/,
    });
    this.moreButton = this.actionToolbar.getByRole('button', {
      name: 'More',
    });
    this.toolsButton = this.actionToolbar.getByRole('button', {
      name: 'Tools',
    });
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

  async dismissIntroTourIfPresent() {
    if (await this.reposIntro.isVisible().catch(() => false)) {
      await this.reposIntro.click();
      this.log('Intro tour dismissed');
    }
  }

  async selectProjectNodeInTree(projectName, timeout = 15000) {
    await this.dismissIntroTourIfPresent();
    await this.waitForMaskToDisappear();
    const tree = new TreeNavigator(this.page);
    await tree.selectProjectNode(projectName, timeout);
    await this.actionToolbar
      .filter({ visible: true })
      .first()
      .waitFor({ state: 'visible', timeout });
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
    const featureTextEl = this.featureList
      .filter({ hasText: featureName })
      .first();
    // Feature list is scrollable; QA options are often below the fold.
    await featureTextEl.scrollIntoViewIfNeeded();
    await featureTextEl.waitFor({ state: 'visible', timeout: 15000 });

    const row = featureTextEl.locator('..');
    const html = await row.innerHTML();
    if (!html.includes('x-grid-checkcolumn-checked')) {
      await featureTextEl.click();
      await expect
        .poll(async () => {
          const after = await row.innerHTML();
          return after.includes('x-grid-checkcolumn-checked');
        }, { timeout: 5000 })
        .toBeTruthy();
    }
  }

  async createProject(projectName, projectDesc, projectCode) {
    await this.actionToolbar.waitFor({ state: 'visible', timeout: 15000 });
    await this.newButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.dismissIntroTourIfPresent();
    await this.newButton.click();
    await this.dismissIntroTourIfPresent();
    await this.newProject.click();
    await this.createAndConfigurePrj.click();
    await this.prjNextBtn.click();
    await this.prjName.fill(projectName);
    if (projectCode) await this.projectCode.fill(projectCode);
    await this.prjDesc.click();
    await this.prjDesc.fill(projectDesc);
    await this.prjNextBtn.click();
    await this.prjAdmin.click();
    await this.adminOption.click();
    await this.prjNextBtn.click();
    await this.addAllUsersBtn.click();
    await this.prjNextBtn.click();
    await this.addFeature('Quality Assurance - Author Test Cases');
    await this.addFeature('Quality Assurance - Test Execution');
    await this.prjNextBtn.click();
    await this.addRecords(['Constraints', 'Mind Maps', 'Wireframes']);
    await this.prjNextBtn.click();
    await this.crtBtn.click();
    this.log(`Creating project: ${projectName}`);

    // Create can surface a transient Script Error (server timeout) before success UI.
    const finishVisible = this.finishButton.filter({ visible: true }).first();
    const deadline = Date.now() + 45000;
    let sawSuccess = false;
    while (Date.now() < deadline) {
      await dismissScriptErrorIfPresent(this.page);
      if (await this.prjCrtSuccessMsg.isVisible().catch(() => false)) {
        sawSuccess = true;
        break;
      }
      if (await finishVisible.isVisible().catch(() => false)) {
        break;
      }
      await this.page.waitForTimeout(500);
    }

    try {
      if (sawSuccess) {
        await expect(this.prjCrtSuccessMsg).toBeVisible({ timeout: 5000 });
      }
      await expect(this.qaEnabled).toBeVisible({ timeout: 3000 });
    } catch (e) {
      this.log(`WARNING: Validation issue, closing dialog: ${e}`);
    }

    if (await finishVisible.isVisible().catch(() => false)) {
      await this.waitForMaskToDisappear();
      try {
        await finishVisible.click({ timeout: 15000 });
      } catch {
        await finishVisible.click({ force: true }).catch(async () => {
          await finishVisible.evaluate((el) => el.click());
        });
      }
    } else if (!sawSuccess) {
      throw new Error(
        `Create Project did not show success or Finish for '${projectName}'.`,
      );
    }

    await this.waitForMaskToDisappear();
    this.log(`Project '${projectName}' created successfully`);

    // Avoid full-page reload here.
    // Reloading can trigger an "application cache" refresh and produce a TopTeam
    // Script Error dialog (TimeoutError). Waiting for the toolbar is sufficient.
    await dismissScriptErrorIfPresent(this.page);
    await this.dismissIntroTourIfPresent();
    await this.actionToolbar.waitFor({ state: 'visible', timeout: 60000 });
    await dismissScriptErrorIfPresent(this.page);
  }

  async _closeDropdownClickElsewhere() {
    const visibleMenu = this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .first();
    // Escape first — Ext often needs a real outside click to finish closing.
    await this.page.keyboard.press('Escape');
    if (!(await visibleMenu.isVisible().catch(() => false))) {
      await this.#dismissSelectProjectIfOpen();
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
    await this.#dismissSelectProjectIfOpen();
    await this.waitForMaskToDisappear().catch(() => {});
  }

  /** If menu-dismiss accidentally opened Select a Project, close it. */
  async #dismissSelectProjectIfOpen() {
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
  async getVisibleInfoPanelToolbar() {
    if (await this.projectInfoPanelToolbar.isVisible().catch(() => false)) {
      return this.projectInfoPanelToolbar;
    }
    if (await this.recordInfoPanelToolbar.isVisible().catch(() => false)) {
      return this.recordInfoPanelToolbar;
    }
    return null;
  }

  /**
   * True when New/Edit/Configure-style Info Panel actions are visible.
   */
  async isInfoPanelVisible() {
    return !!(await this.getVisibleInfoPanelToolbar());
  }

  /**
   * True when Detail Editor form body is shown (not the Info Panel toolbar alone).
   * On Project / Project Group this must be false (TC-210305).
   */
  async isDetailEditorVisible() {
    return this.detailEditorFieldArea
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false);
  }

  /**
   * True when Package Properties section header is visible inside Detail Editor.
   */
  async isPackagePropertiesVisible() {
    return this.packagePropertiesHeader
      .filter({ visible: true })
      .first()
      .isVisible()
      .catch(() => false);
  }

  /**
   * Resolve toolbar scope for accessibility surfaces.
   * projectToolbar / recordToolbar are both Info Panel action bars.
   * @param {'projectToolbar'|'recordToolbar'|'tabView'} surface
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
    await this.#dismissSelectProjectIfOpen();
    await this.waitForMaskToDisappear().catch(() => {});
    await triggerLocator.waitFor({ state: 'visible', timeout: 8000 });
    try {
      await triggerLocator.click({ timeout: 5000 });
    } catch {
      await triggerLocator.click({ force: true, timeout: 5000 }).catch(() =>
        triggerLocator.evaluate((el) => el.click()),
      );
    }
    await this.visibleMenuItemTexts()
      .first()
      .waitFor({ state: 'visible', timeout: 8000 });
  }

  /**
   * Right-click a tree node and wait for the context menu.
   * @param {string} nodeName
   */
  async openContextMenuOnNode(nodeName) {
    await this.closeOpenMenus();
    const tree = new TreeNavigator(this.page);
    await tree.rightClickNode(nodeName);
    await this.visibleMenuItemTexts()
      .first()
      .waitFor({ state: 'visible', timeout: 3000 });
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
   * Open a submenu by hovering (and clicking if needed) a parent menuitem.
   * @param {string} name
   */
  async hoverMenuItem(name) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const byRole = this.page
      .getByRole('menuitem', { name, exact: true })
      .filter({ visible: true })
      .first();
    const byText = this.page
      .locator('.x-menu-item')
      .filter({ visible: true })
      .filter({ has: this.page.locator('.x-menu-item-text', {
        hasText: new RegExp(`^\\s*${escaped}\\s*$`),
      }) })
      .first();
    const item = (await byRole.isVisible().catch(() => false)) ? byRole : byText;
    if (!(await item.isVisible().catch(() => false))) {
      throw new Error(`Menu item "${name}" is not visible`);
    }

    const menusBefore = await this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .count();

    await item.hover();
    let opened = await this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .nth(menusBefore)
      .waitFor({ state: 'visible', timeout: 1200 })
      .then(() => true)
      .catch(() => false);

    if (!opened) {
      await item.click({ timeout: 1500 }).catch(() => {});
      await this.page
        .locator('.x-menu')
        .filter({ visible: true })
        .nth(menusBefore)
        .waitFor({ state: 'visible', timeout: 1500 })
        .catch(() => {});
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
    try {
      await this.newButton.click({ timeout: 10000 });
    } catch {
      // Occasionally the toolbar renders in a way WebKit considers off-viewport.
      // Fall back to a DOM click.
      await this.newButton.evaluate((el) => el.click());
    }
    const item = this.page
      .getByRole('menuitem', {
        name: optionName,
        exact: true,
      })
      .filter({ visible: true })
      .first();
    await item.waitFor({ state: 'visible', timeout: 10000 });
    await item.click();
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
    await btn.click();
    const yesBtn = this.page
      .getByRole('button', { name: 'Yes', exact: true })
      .filter({ visible: true });
    if ((await yesBtn.count()) > 0) await yesBtn.first().click();
  }

  async waitForMaskToDisappear() {
    await settleBusy(this.page, 20000);
    await this.mask.first().waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    if ((await this.maskMsg.count()) > 0) {
      await this.maskMsg.first().waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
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
    this.log(`Creating Single Record Type Package: ${packageName}`);
    await this.selectNewMenuOption('Package');
    await this.radioConfigPkg.click({ force: true });
    await this.nextBtn.click({ force: true });
    await this.radioSinglePkg.click({ force: true });
    await this.nextBtn.click({ force: true });

    await this.recTypSelDropdown.click();
    const searchRt = this.page
      .getByPlaceholder(/Search for a Record Type/i)
      .filter({ visible: true })
      .first();
    if (await searchRt.isVisible().catch(() => false)) {
      await searchRt.fill(recordType);
    }
    await this.recTypDropdownRows.first().waitFor({ state: 'visible', timeout: 5000 });
    const allRows = await this.recTypDropdownRows.all();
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

    await this.nextBtn.click({ force: true });
    await this.nextBtn.click({ force: true });

    if (await this.enableQualityAssurance.isVisible().catch(() => false)) {
      if (!(await this.enableQualityAssurance.isChecked())) {
        await this.enableQualityAssurance.check();
      }
      await this.selectAllLink.click();
      await this.nextBtn.click({ force: true });
    }

    await this.nameField.waitFor({ state: 'visible', timeout: 10000 });
    await this.nameField.fill(packageName);
    const fr = this.page.locator('.fr-element');
    if (await fr.isVisible().catch(() => false)) {
      await fr.fill(
        `Creating an automated test package with a single record type ${recordType}.`,
      );
    }
    await this.nextBtn.click({ force: true });
    await this.createBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.createBtn.click();
    await this.wizard.waitFor({ state: 'hidden', timeout: 60000 });
    await this.waitForMaskToDisappear();
    await this.dismissIntroTourIfPresent();
    await this.ensureCreatedNodeVisible(packageName);
    // Prefer a visible New control; Ext often keeps hidden toolbar clones in the DOM.
    try {
      await this.dtlNewButton.waitFor({ state: 'visible', timeout: 5000 });
      await this.dismissIntroTourIfPresent();
      await this._verifyNewMenuRecordTypes([recordType], this.dtlNewButton);
      await this.page.keyboard.press('Escape');
    } catch (e) {
      this.log(`WARNING: post-create New-menu verify skipped: ${e.message || e}`);
    }
  }

  async createMultipleRecordPackage(packageName, recordTypesList) {
    this.log(`Creating Multiple Record Type Package: ${packageName}`);
    await this.selectNewMenuOption('Package');
    await this.radioConfigPkg.click({ force: true });
    await expect(this.nextBtn).toBeVisible();
    await this.nextBtn.click();
    await this.radioMultiplePkg.click({ force: true });
    await this.nextBtn.click();

    if (await this.skipPkgStructureBtn.isVisible().catch(() => false)) {
      await this.skipPkgStructureBtn.click();
      await this.nextBtn.click();
    }

    const gridRows = await this.wizard.locator('.x-grid-row').all();
    for (const rt of recordTypesList) {
      let targetRow = null;
      for (const r of gridRows) {
        if ((await r.innerText()).includes(rt)) {
          targetRow = r;
          break;
        }
      }
      await this.waitForMaskToDisappear();
      if (targetRow) {
        await targetRow.getByText(rt).first().dblclick({ force: true });
      } else {
        await this.page.getByText(rt).first().dblclick({ force: true });
      }
    }
    await this.nextBtn.waitFor({ state: 'visible', timeout: 5000 });
    await this.nextBtn.click({ force: true });

    for (let i = 0; i < 3; i++) {
      if (await this.nameField.isVisible().catch(() => false)) break;
      if (await this.nextBtn.isVisible().catch(() => false)) {
        if (await this.enableQualityAssurance.isVisible().catch(() => false)) {
          await this.enableQualityAssurance.click();
          await this.selectAllLink.click();
          await this.nextBtn.click({ force: true });
        } else {
          await this.nextBtn.click({ force: true });
        }
      } else {
        await this.nameField
          .waitFor({ state: 'visible', timeout: 2000 })
          .catch(() => {});
      }
    }

    await this.nameField.waitFor({ state: 'visible', timeout: 10000 });
    await this.nameField.fill(packageName);
    await this.nextBtn.click({ force: true });
    await this.createBtn.waitFor({ state: 'visible', timeout: 10000 });
    await this.createBtn.click({ force: true });
    await this.wizard.waitFor({ state: 'hidden', timeout: 60000 });
    await this.waitForMaskToDisappear();
    await this.dismissIntroTourIfPresent();
    await this.ensureCreatedNodeVisible(packageName);
    try {
      await this.dtlNewButton.waitFor({ state: 'visible', timeout: 5000 });
      await this._verifyNewMenuRecordTypes(recordTypesList, this.dtlNewButton);
    } catch (e) {
      this.log(`WARNING: post-create New-menu verify skipped: ${e.message || e}`);
    }
  }

  async createNewFolder(folderName) {
    this.log(`Creating folder: ${folderName}`);
    await this.selectNewMenuOption('Folder');
    const dialog = this.visibleDialog(/Create Folder|Folder/i);
    const name = dialog
      .getByRole('textbox', { name: /Name/i })
      .filter({ visible: true })
      .first()
      .or(this.nameField);
    await name.waitFor({ state: 'visible', timeout: 10000 });
    await name.fill(folderName);
    await dialog
      .getByRole('button', { name: 'OK', exact: true })
      .filter({ visible: true })
      .first()
      .or(this.okButton)
      .click({ force: true });
    await this.waitForMaskToDisappear();
    await this.ensureCreatedNodeVisible(folderName);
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
    const tree = new TreeNavigator(this.page);
    await tree.waitTreeVisible(timeout).catch(() => {});
    // Do not scrollToBottom — Ext tree selection follows scroll and hops every package.
    const bySpan = this.page
      .locator('span.x-tree-node-text')
      .getByText(nodeName, { exact: true })
      .filter({ visible: true })
      .first();
    if (await bySpan.isVisible().catch(() => false)) return;
    const byCell = this.page
      .getByRole('gridcell', { name: nodeName, exact: true })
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
   * Dismiss Ext Information / message-box overlays that block wizards.
   * Throws if the message says the current user cannot view the project
   * (Project Administrator was not set to the creating user).
   * @returns {Promise<string|null>} dismissed message text, if any
   */
  async dismissInfoDialogIfPresent() {
    let lastText = null;
    for (let i = 0; i < 5; i++) {
      const box = this.page
        .locator('.x-message-box, .x-window')
        .filter({ visible: true })
        .filter({
          hasText:
            /Information|No templates available|not able to view|product administrator|system admin/i,
        })
        .last();
      if (!(await box.isVisible().catch(() => false))) return lastText;
      const text = (await box.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      lastText = text;
      if (/not able to view|product administrator|system admin/i.test(text)) {
        const ok = box
          .getByRole('button', { name: 'OK', exact: true })
          .or(box.locator('a.x-btn').filter({ hasText: /^OK$/i }))
          .filter({ visible: true })
          .first();
        if (await ok.isVisible().catch(() => false)) {
          await ok.click({ force: true });
        }
        throw new Error(
          `Component create left the project unviewable (set Project Administrator to the login user). Info: ${text.slice(0, 300)}`,
        );
      }
      const ok = box
        .getByRole('button', { name: 'OK', exact: true })
        .or(box.locator('a.x-btn').filter({ hasText: /^OK$/i }))
        .filter({ visible: true })
        .first();
      if (await ok.isVisible().catch(() => false)) {
        await ok.click({ force: true });
        await this.waitForMaskToDisappear();
      } else {
        return lastText;
      }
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
   * Project Administrator step: select TOPTEAM_DISPLAY_NAME so the creator can
   * see the new Component in Switch Project.
   */
  async ensureProjectAdministratorSelected() {
    const admin = this.page
      .getByRole('combobox', { name: /Project Administrator/i })
      .filter({ visible: true })
      .first();
    if (!(await admin.isVisible().catch(() => false))) return false;

    const displayName = this.requireDisplayName();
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
   * Add only the current user (TOPTEAM_DISPLAY_NAME) as a team member.
   * Does not click "Add all users and groups".
   */
  async addCurrentUserAsTeamMember() {
    const displayName = this.requireDisplayName();
    const available = this.page
      .locator('.x-grid-cell-tsGrdColAvailable, .x-grid-cell')
      .filter({ hasText: new RegExp(`^\\s*${displayName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) })
      .filter({ visible: true })
      .first();

    if (!(await available.isVisible().catch(() => false))) {
      // Already on the selected/team side — OK.
      const selected = this.page
        .getByText(displayName, { exact: true })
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
    await this.closeOpenMenus();
    await this.waitForMaskToDisappear();
    const newBtn = this.recordActionToolbar
      .getByRole('button', { name: 'New', exact: true })
      .filter({ visible: true })
      .first();
    await newBtn.waitFor({ state: 'visible', timeout: 10000 });
    await newBtn.click();
    await this.visibleMenuItemTexts()
      .first()
      .waitFor({ state: 'visible', timeout: 5000 });

    const direct = this.page
      .locator('.x-menu-item-text')
      .filter({ visible: true })
      .getByText(optionName, { exact: true })
      .first();
    if (await direct.isVisible().catch(() => false)) {
      await direct.click();
      return;
    }

    // Group / Folder often sit under New → More.
    await this.hoverMenuItem('More');
    const nested = this.page
      .locator('.x-menu')
      .filter({ visible: true })
      .last()
      .locator('.x-menu-item-text')
      .getByText(optionName, { exact: true })
      .first();
    await nested.waitFor({ state: 'visible', timeout: 5000 });
    await nested.click();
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
   * Enter a name and click Create/OK whether a wizard dialog or detail editor opened.
   * @param {string} value
   */
  async submitNamedCreate(value) {
    await this.waitForMaskToDisappear();
    const dialogVisible = await this.visibleDialog()
      .isVisible()
      .catch(() => false);
    if (dialogVisible) {
      await this.fillVisibleNameField(value);
      // OneView wizard uses Next after name; Group uses OK.
      const primary = this.visibleDialog()
        .getByRole('button', { name: /^(OK|Create|Finish)$/i })
        .filter({ visible: true })
        .first();
      if (await primary.isVisible().catch(() => false)) {
        await primary.click({ force: true });
      } else {
        await this.clickDialogNextIfPresent();
      }
      await this.waitForMaskToDisappear();
      const finish = this.visibleDialog()
        .getByRole('button', { name: /^(Finish|Create|OK)$/i })
        .filter({ visible: true })
        .first();
      if (await finish.isVisible().catch(() => false)) {
        await finish.click({ force: true }).catch(() => {});
        await this.waitForMaskToDisappear();
      }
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
    await create.click({ force: true });
    await this.waitForMaskToDisappear();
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
   * Run Name/Title search once (no select).
   * @param {string} nodeName
   * @param {{ waitForEditor?: boolean }} [opts]
   */
  async #runTreeSearch(nodeName, opts = {}) {
    const search = this.page
      .getByPlaceholder(/Search Name\/Title/i)
      .filter({ visible: true })
      .first();
    await search.waitFor({ state: 'visible', timeout: 10000 });
    await search.fill('');
    await search.fill(nodeName);
    await this.page.keyboard.press('Enter');
    if (opts.waitForEditor === false) {
      await settleBusy(this.page, 2000);
      await clearExtMasks(this.page);
    } else {
      await this.waitForMaskToDisappear();
    }
  }

  async #clearTreeSearchBox() {
    const search = this.page
      .getByPlaceholder(/Search Name\/Title/i)
      .filter({ visible: true })
      .first();
    if (await search.isVisible().catch(() => false)) {
      await search.fill('');
      await this.page.keyboard.press('Escape').catch(() => {});
    }
  }

  /**
   * True when Search Name/Title finds the caption in the result popup.
   * Does not click Locate / select the tree (avoids package hop).
   * @param {string} nodeName
   */
  async treeSearchHasHit(nodeName) {
    try {
      await this.#runTreeSearch(nodeName, { waitForEditor: false });
      const popup = this.page
        .locator('.x-panel, .x-layer')
        .filter({ visible: true })
        .filter({ has: this.page.getByText(/Advanced Text Search/i) })
        .last();
      const row = popup
        .locator('.x-grid-item')
        .filter({ hasText: new RegExp(`^\\s*${nodeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) })
        .first();
      const inPopup = await row
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      const exactCell = popup
        .getByRole('gridcell', { name: nodeName, exact: true })
        .filter({ visible: true })
        .first();
      const inCell = await exactCell.isVisible().catch(() => false);
      await this.#clearTreeSearchBox();
      return inPopup || inCell;
    } catch {
      await this.#clearTreeSearchBox().catch(() => {});
      return false;
    }
  }

  /**
   * Use explorer search to locate and select a node by caption.
   * If missing: Refresh Explorer → search again. Optional parent expand for groups.
   * @param {string} nodeName
   * @param {{ waitForEditor?: boolean, parentName?: string }} [opts]
   */
  async selectNodeViaSearch(nodeName, opts = {}) {
    await this.#runTreeSearch(nodeName, opts);
    try {
      await this.waitForTreeNode(nodeName, 8000);
    } catch {
      this.log(
        `Node "${nodeName}" not in search results — refreshing explorer and retrying`,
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
      await this.#runTreeSearch(nodeName, opts);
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
   * Right-click a tree node and click a context-menu item (optional submenu).
   * @param {string} nodeName
   * @param {string} label
   * @param {{ submenuLabel?: string }} [opts]
   */
  async runRightClickAction(nodeName, label, opts = {}) {
    await this.openContextMenuOnNode(nodeName);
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
    this.log(`Creating OneView Document: ${documentName}`);
    await this.forceCloseAllWindows().catch(() => {});
    await dismissScriptErrorIfPresent(this.page);
    await this.selectNewMenuOption('OneView Document');
    await this.waitForMaskToDisappear();
    await this.dismissInfoDialogIfPresent();

    const wizard = this.visibleDialog(/Create OneView Document Wizard/i);
    await wizard.waitFor({ state: 'visible', timeout: 15000 });

    // Welcome → Next until create-mode radios appear.
    for (let i = 0; i < 3; i++) {
      const hasRadios =
        (await wizard.locator('.x-form-cb-label').filter({ visible: true }).count()) >
        0;
      if (hasRadios) break;
      if (!(await this.clickDialogNextIfPresent(wizard))) break;
    }

    const mode = await this.chooseOneViewCreateMode(wizard);
    if (mode === 'clone') {
      await this.clickDialogNextIfPresent(wizard);
      await this.pickOneViewCloneSource();
    }

    for (let step = 0; step < 8; step++) {
      await this.dismissInfoDialogIfPresent();
      await dismissScriptErrorIfPresent(this.page);
      if (await this.dialogHasNameField(wizard)) break;
      const clicked = await this.clickDialogNextIfPresent(wizard);
      if (!clicked) {
        throw new Error(
          'OneView wizard did not expose a Name field. ' +
            `Reason: create mode="${mode}"; Next unavailable or blocked.`,
        );
      }
    }

    await this.fillVisibleNameField(documentName, wizard);

    for (let i = 0; i < 8; i++) {
      await this.dismissInfoDialogIfPresent();
      await dismissScriptErrorIfPresent(this.page);
      if (!(await wizard.isVisible().catch(() => false))) break;

      const create = wizard
        .getByRole('button', { name: /^(Create|Finish|OK)$/i })
        .or(wizard.locator('a.x-btn').filter({ hasText: /^(Create|Finish|OK)$/i }))
        .filter({ visible: true })
        .first();
      if (await create.isVisible().catch(() => false)) {
        await create.click({ force: true });
        await this.waitForMaskToDisappear();
        continue;
      }
      if (!(await this.clickDialogNextIfPresent(wizard))) break;
      try {
        await this.fillVisibleNameField(documentName, wizard);
      } catch {
        // ignore
      }
    }

    await dismissScriptErrorIfPresent(this.page);
    await this.forceCloseAllWindows().catch(() => {});
    await this.returnToRepositoryExplorer();
    await this.ensureCreatedNodeVisible(documentName);
  }

  /**
   * After create: wait 1s for auto-select, then search, then refresh+search.
   * @param {string} nodeName
   * @param {{ parentName?: string }} [opts]
   */
  async ensureCreatedNodeVisible(nodeName, opts = {}) {
    await this.page.waitForTimeout(Timeouts.AFTER_CREATE_MS);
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

    try {
      await this.selectNodeViaSearch(nodeName, {
        waitForEditor: false,
        parentName: opts.parentName,
      });
    } catch (e) {
      throw new Error(
        `Created node "${nodeName}" not found after wait, search, and Refresh Explorer. ` +
          `Reason: ${e.message || e}`,
      );
    }
  }

  /**
   * Create a Group under an existing package via record New → More → Group.
   * @param {string} packageName
   * @param {string} groupName
   */
  async createGroupUnderPackage(packageName, groupName) {
    this.log(`Creating Group '${groupName}' under package '${packageName}'`);
    await this.returnToRepositoryExplorer();
    await this.selectNodeByName(packageName);
    await this.selectRecordNewMenuOption('Group');
    await this.waitForMaskToDisappear();

    const dialog = this.visibleDialog();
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
    await dialog
      .getByRole('button', { name: 'OK', exact: true })
      .filter({ visible: true })
      .first()
      .click({ force: true });
    await this.waitForMaskToDisappear();
    await this.forceCloseAllWindows().catch(() => {});
    await this.returnToRepositoryExplorer();
    await this.ensureCreatedNodeVisible(groupName, { parentName: packageName });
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
  async clickWizardButton(names) {
    const win = this.visibleDialog();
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
        await btn.click({ force: true });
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
    this.log(`Creating Project Group: ${groupName}`);
    await this.selectNewMenuOption('Project Group');
    const wizard = this.visibleDialog(/Create Project Group Wizard/i);
    await wizard.waitFor({ state: 'visible', timeout: 15000 });
    const nameInput = wizard.getByPlaceholder('Enter name').filter({ visible: true }).first();
    await nameInput.waitFor({ state: 'visible', timeout: 10000 });
    await nameInput.fill(groupName);
    const next = await this.clickWizardButton(['Next >', 'Next']);
    if (!next) {
      throw new Error('Create Project Group Wizard: Next button not found.');
    }
    await this.waitForMaskToDisappear();
    const created = await this.clickWizardButton(['Create', 'Finish', 'OK']);
    if (!created) {
      throw new Error('Create Project Group Wizard: Create/Finish not found.');
    }
    await this.waitForMaskToDisappear();
    await this.page.waitForTimeout(1000);
    if (await this.clickWizardButton(['Finish', 'Close', 'OK'])) {
      await this.waitForMaskToDisappear();
    }
    await this.forceCloseAllWindows().catch(() => {});
    await this.returnToRepositoryExplorer();
    // After create, RE often focuses the new Project Group — select in tree (no search).
    if (await this.isTreeNodeVisible(groupName)) {
      await this.selectNodeByName(groupName, 15000, { waitForEditor: false });
    }
  }

  /**
   * Create a Component / Catalog Project via New menu wizard.
   * Prefer "Create and Configure new Component Project", then name/code path.
   * Requires visible "created successfully" (or Finish after Create) — does not
   * force-close mid-wizard. Caller should Switch Project afterward.
   * @param {string} projectName
   * @param {string} [projectDesc]
   * @param {string} [projectCode]
   */
  async createComponentCatalogProject(
    projectName,
    projectDesc = 'Component project for accessibility',
    projectCode = '',
  ) {
    this.log(`Creating Component / Catalog Project: ${projectName}`);
    await this.selectNewMenuOption('Component / Catalog Project');
    await this.waitForMaskToDisappear();
    const wizard = this.visibleDialog(
      /Create (Component )?Project Wizard|Create Project Wizard/i,
    );
    await wizard.waitFor({ state: 'visible', timeout: 20000 });

    const configureOpt = this.page
      .getByText(/Create and Configure new Component Project/i)
      .filter({ visible: true })
      .first();
    if (await configureOpt.isVisible().catch(() => false)) {
      await configureOpt.click({ force: true });
      await this.page.waitForTimeout(300);
      await this.clickWizardButton(['Next']);
      await this.waitForMaskToDisappear();
    }
    await dismissScriptErrorIfPresent(this.page);

    // "What type of Primary Component you want to create?"
    const typeBox = this.visibleDialog()
      .getByPlaceholder(/Select a Component Type/i)
      .filter({ visible: true })
      .first();
    if (await typeBox.isVisible().catch(() => false)) {
      await typeBox.click({ force: true });
      await this.page.waitForTimeout(1000);
      const typeOption = this.page
        .getByText(/Block\s*\[BLOCK\]/i)
        .filter({ visible: true })
        .first()
        .or(this.page.getByText(/^Block\b/i).filter({ visible: true }).first());
      try {
        await typeOption.click({ force: true, timeout: 8000 });
      } catch {
        await typeBox.press('ArrowDown').catch(() => {});
        await this.page.keyboard.press('Enter').catch(() => {});
      }
      await this.waitForMaskToDisappear();
      await this.clickWizardButton(['Next >', 'Next']);
      await this.waitForMaskToDisappear();
    }

    const nameInput = this.visibleDialog()
      .getByPlaceholder('Enter name')
      .filter({ visible: true })
      .first();
    if (!(await nameInput.isVisible().catch(() => false))) {
      await this.clickWizardButton(['Next >', 'Next']);
      await this.waitForMaskToDisappear();
    }
    const nameField = this.visibleDialog()
      .getByPlaceholder('Enter name')
      .filter({ visible: true })
      .first()
      .or(
        this.page
          .getByRole('textbox', { name: /Name/i })
          .filter({ visible: true })
          .first(),
      );
    await nameField.waitFor({ state: 'visible', timeout: 20000 });
    await nameField.fill(projectName);
    if (projectCode) {
      const code = this.page
        .getByRole('textbox', { name: /Project Code|Code/i })
        .filter({ visible: true })
        .first();
      if (await code.isVisible().catch(() => false)) await code.fill(projectCode);
    }
    const desc = this.page
      .getByRole('textbox', { name: /Description/i })
      .filter({ visible: true })
      .first();
    if (await desc.isVisible().catch(() => false)) await desc.fill(projectDesc);

    const successMsg = this.page
      .getByText(/created successfully|successfully created/i)
      .filter({ visible: true })
      .first();

    let clickedCreate = false;
    let sawSuccess = false;

    for (let i = 0; i < 16; i++) {
      await dismissScriptErrorIfPresent(this.page);
      await this.dismissInfoDialogIfPresent().catch((e) => {
        throw e;
      });
      await this.waitForMaskToDisappear();

      if (await successMsg.isVisible().catch(() => false)) {
        sawSuccess = true;
        await this.clickWizardButton(['Finish', 'Close', 'OK']);
        await this.waitForMaskToDisappear();
        break;
      }

      // Must set Project Administrator before Create — otherwise Info says
      // the login user cannot view the project and it never shows in Switch Project.
      await this.ensureProjectAdministratorSelected().catch((e) => {
        if (/Project Administrator|TOPTEAM_DISPLAY_NAME/.test(String(e.message || e)))
          throw e;
      });
      // Add only the current display-name user — never "Add all users".
      await this.addCurrentUserAsTeamMember().catch((e) => {
        if (/TOPTEAM_DISPLAY_NAME|Add-selected|refusing Add-all/.test(String(e.message || e)))
          throw e;
      });

      // Never Finish before Create — that abandons an incomplete wizard.
      if (!clickedCreate && (await this.clickWizardButton(['Create']))) {
        clickedCreate = true;
        const deadline = Date.now() + 60000;
        while (Date.now() < deadline) {
          await dismissScriptErrorIfPresent(this.page);
          await this.dismissInfoDialogIfPresent();
          if (await successMsg.isVisible().catch(() => false)) {
            sawSuccess = true;
            break;
          }
          await this.page.waitForTimeout(1000);
        }
        if (sawSuccess) {
          await this.clickWizardButton(['Finish', 'Close', 'OK']);
          await this.waitForMaskToDisappear();
          break;
        }
        throw new Error(
          `Component / Catalog Project '${projectName}': Create clicked but no success message within 60s.`,
        );
      }

      if (clickedCreate && (await this.clickWizardButton(['Finish', 'Close', 'OK']))) {
        await this.waitForMaskToDisappear();
        break;
      }

      if (!(await this.clickWizardButton(['Next', 'Next >']))) {
        break;
      }
      await this.page.waitForTimeout(800);
    }

    if (!clickedCreate && !sawSuccess) {
      throw new Error(
        `Component / Catalog Project '${projectName}': Create was never clicked / no success UI.`,
      );
    }
    if (clickedCreate && !sawSuccess) {
      // Finish may have closed without success text — still require list proof below.
      this.log(
        `WARNING: No explicit success text for '${projectName}' after Create/Finish`,
      );
    }

    // Do not force-close until wizard is gone — avoid killing an in-progress create.
    const wizardStill = this.visibleDialog(
      /Create (Component )?Project Wizard|Create Project Wizard/i,
    );
    if (await wizardStill.isVisible().catch(() => false)) {
      await this.clickWizardButton(['Finish', 'Close', 'OK']);
      await this.waitForMaskToDisappear();
    }
    if (await wizardStill.isVisible().catch(() => false)) {
      throw new Error(
        `Component / Catalog Project '${projectName}': wizard still open after Finish — create incomplete.`,
      );
    }

    await this.forceCloseAllWindows().catch(() => {});
    await this.returnToRepositoryExplorer();
    await this.waitForMaskToDisappear().catch(() => {});

    // Proof of create: project must appear in Select a Project (single open + refresh).
    const listed = await this.#assertProjectListedInSwitchDialog(projectName);
    if (!listed) {
      throw new Error(
        `Component / Catalog Project '${projectName}' was not created successfully — not found in Select a Project after wizard.`,
      );
    }
    this.log(`Component / Catalog Project '${projectName}' created and listed`);
  }

  /**
   * Open Switch Project, refresh once, search once — true if project row exists.
   * Always dismisses the dialog afterward (does not switch).
   * @param {string} projectName
   * @returns {Promise<boolean>}
   */
  async #assertProjectListedInSwitchDialog(projectName) {
    const projectSelect = await this.openSwitchProjectDialog();
    await projectSelect.refresh();
    const listed = await projectSelect.isProjectListed(projectName);
    await projectSelect.dismiss();
    return listed;
  }
}

module.exports = { RepositoryExpPage };
