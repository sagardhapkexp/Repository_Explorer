const { expect } = require('@playwright/test');
const { DefineFieldSplitEditor } = require('./DefineFieldSplitEditor');

/**
 * Configure Link Type Fields editor (#Admin/ConfigureLinkTypeFields).
 * Define Fields and Allocate each have their own Search / Delete / Refresh.
 */
class LinkTypeFieldsPage {
  constructor(page) {
    this.page = page;
    this.defineFieldsTab = page.getByRole('button', { name: 'Define Fields', exact: true });
    this.allocateTab = page.getByRole('button', { name: 'Allocate Fields to Link Types', exact: true });
    this.newFieldButton = page.getByRole('button', { name: 'New Field', exact: true });
    this.addFieldButton = page.getByRole('button', { name: 'Add Field', exact: true });

    this.defineToolbar = page.locator('.x-toolbar').filter({ has: this.newFieldButton });
    this.allocateToolbar = page.locator('.x-toolbar').filter({ has: this.addFieldButton });
    this.definePanel = page.locator('.x-panel').filter({ has: this.newFieldButton });
    this.allocatePanel = page.locator('.x-panel').filter({ has: this.addFieldButton });

    this.refreshButton = this.defineToolbar.locator('a[role="button"][data-qtip="Refresh"]');
    this.searchField = this.defineToolbar.getByPlaceholder('Search Field');
    this.deleteFieldButton = this.defineToolbar.getByRole('button', { name: 'Delete Field', exact: true });

    this.linkTypeSelector = page.getByRole('textbox', { name: 'Select Link Type' });
    this.allocateDeleteButton = this.allocateToolbar.getByRole('button', { name: 'Delete Field', exact: true });
    this.allocateRefreshButton = this.allocateToolbar.locator('a[role="button"][data-qtip="Refresh"]');
    this.allocateSearchField = this.allocateToolbar.getByPlaceholder('Search Field');
    this.editScreenLayoutButton = page.getByRole('button', { name: 'Edit Screen Layout', exact: true });
    this.splitEditor = new DefineFieldSplitEditor(page, this.definePanel);
  }

  gridCells(which, caption) {
    const panel = which === 'allocate' ? this.allocatePanel : this.definePanel;
    // Field list grid only (split editor can also show the caption).
    const listGrid = panel.getByRole('grid').filter({
      has: this.page.getByRole('columnheader', { name: 'Field Caption', exact: true }),
    });
    return listGrid.getByRole('gridcell', { name: caption, exact: true });
  }

  /** First match — Ext locked columns often duplicate the same cell. */
  gridCell(which, caption) {
    return this.gridCells(which, caption).first();
  }

  /**
   * Visible-grid proof. Logs Created/Found/Not found. Returns the log line for testInfo.attach.
   * @param {'define'|'allocate'} which
   */
  async expectCaptionOnGrid(which, caption, { present = true, reason = '' } = {}) {
    if (which === 'allocate') {
      await this.openAllocateTab();
      await this.allocateSearchField.click();
      await this.allocateSearchField.fill('');
      await this.allocateSearchField.pressSequentially(String(caption), { delay: 15 });
      await this.page.waitForTimeout(500);
    } else {
      await this.ensureDefineFieldsReady();
      await this.filterDefineSearch(caption);
    }

    const cells = this.gridCells(which, caption);
    const gridName = which === 'allocate' ? 'Allocate grid' : 'Define Fields grid';
    const suffix = reason ? ` (${reason})` : '';
    let line;
    if (present) {
      await expect(cells.first()).toBeVisible({ timeout: 10000 });
      line = `Found on ${gridName}: ${caption}${suffix}`;
    } else {
      await expect(cells).toHaveCount(0);
      line = `Not found on ${gridName}: ${caption}${suffix}`;
    }
    console.log(line);
    return line;
  }

  logCreated(caption) {
    const line = `Created master: ${caption}`;
    console.log(line);
    return line;
  }

  /** Hide stuck Ext "Adding field / please wait" masks so toolbar clicks work. */
  async clearExtMasks() {
    await this.page.evaluate(() => {
      if (window.Ext) {
        try {
          Ext.ComponentQuery.query('loadmask').forEach((m) => {
            try { m.hide(); } catch (_) { /* ignore */ }
          });
        } catch (_) { /* ignore */ }
      }
      document.querySelectorAll('.x-mask, [role="progressbar"]').forEach((el) => {
        el.setAttribute('aria-hidden', 'true');
        el.style.display = 'none';
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
      });
    }).catch(() => {});
  }

  /** Short wait for busy indicator; if it sticks, clear it. */
  async settleEditor(maxBusyMs = 20000) {
    const busy = this.page.locator('[role="progressbar"]:visible, .x-mask:visible').first();
    if (await busy.isVisible().catch(() => false)) {
      await busy.waitFor({ state: 'hidden', timeout: maxBusyMs }).catch(() => {});
    }
    if (await busy.isVisible().catch(() => false)) {
      await this.clearExtMasks();
    }
    await this.page.keyboard.press('Escape').catch(() => {});
  }

  async clickWhenReady(locator) {
    await this.settleEditor(15000);
    try {
      await locator.click({ timeout: 10000 });
    } catch {
      await this.clearExtMasks();
      await this.page.waitForTimeout(500);
      await locator.click({ force: true, timeout: 10000 });
    }
  }

  async refreshEditor() {
    await this.clickWhenReady(this.refreshButton);
    await this.settleEditor(15000);
  }

  /**
   * Drive Define Fields Search so ExtJS actually filters (fill alone often does not).
   */
  async filterDefineSearch(text = '') {
    await this.searchField.click();
    await this.searchField.fill('');
    if (text) {
      await this.searchField.pressSequentially(String(text), { delay: 15 });
    }
    await this.page.waitForTimeout(500);
  }

  /** Define Fields ready for the next New Field click. */
  async ensureDefineFieldsReady() {
    if ((await this.defineFieldsTab.getAttribute('aria-pressed').catch(() => null)) !== 'true') {
      await this.defineFieldsTab.click();
    }
    await this.newFieldButton.waitFor({ state: 'visible', timeout: 15000 });
    await this.filterDefineSearch('');
    await this.settleEditor(15000);
  }

  /** Read Define Fields store. Returns { all, shipped, custom }. */
  async listAvailableFields() {
    if ((await this.defineFieldsTab.getAttribute('aria-pressed').catch(() => null)) !== 'true') {
      await this.defineFieldsTab.click();
    }
    await this.newFieldButton.waitFor({ state: 'visible', timeout: 15000 });

    await this.page.waitForFunction(() => {
      if (!window.Ext) return false;
      for (const g of Ext.ComponentQuery.query('grid')) {
        const store = g.getStore && g.getStore();
        if (!store || !store.getCount || store.getCount() < 1) continue;
        const indexes = (g.getColumns ? g.getColumns() : []).map((c) => c.dataIndex);
        if (indexes.includes('caption') && indexes.includes('fieldType') && indexes.includes('system')) {
          return true;
        }
      }
      return false;
    }, null, { timeout: 20000 });

    const fields = await this.page.evaluate(() => {
      let target = null;
      let bestCount = -1;
      for (const g of Ext.ComponentQuery.query('grid')) {
        const store = g.getStore && g.getStore();
        if (!store || !store.getCount) continue;
        const indexes = (g.getColumns ? g.getColumns() : []).map((c) => c.dataIndex);
        if (!(indexes.includes('caption') && indexes.includes('fieldType') && indexes.includes('system'))) continue;
        const count = store.getCount();
        if ((!g.isVisible || g.isVisible()) && count > bestCount) {
          bestCount = count;
          target = g;
        }
      }
      if (!target) return [];

      const typeCol = (target.getColumns ? target.getColumns() : []).find((c) => c.dataIndex === 'fieldType');
      const rows = [];
      target.getStore().each((record) => {
        let fieldType = record.get('fieldType');
        try {
          if (typeCol && typeCol.renderer) fieldType = typeCol.renderer(fieldType, {}, record);
        } catch (_) { /* keep raw */ }
        rows.push({
          caption: record.get('caption'),
          fieldType: String(fieldType || '').replace(/<[^>]+>/g, '').trim(),
          system: !!record.get('system'),
        });
      });
      return rows;
    });

    return {
      all: fields,
      shipped: fields.filter((f) => f.system),
      custom: fields.filter((f) => !f.system),
    };
  }

  async hasFieldCaption(caption) {
    const { all } = await this.listAvailableFields();
    return all.some((f) => f.caption === caption);
  }

  /**
   * Create a field. For Calculated Field pass calculatedSubType: 'Text' | 'Numeric'.
   * Dialog title is "New Field: Calculated (Text)" / "New Field: Calculated (Numeric)".
   */
  async createField(fieldType, caption, calculatedSubType = 'Text') {
    await this.ensureDefineFieldsReady();

    // Open New Field menu; retry if Ext ate the click (common after 2–3 creates).
    let menuOpened = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      await this.clickWhenReady(this.newFieldButton);
      const menuName = fieldType === 'Calculated Field' ? 'Calculated Field' : fieldType;
      const menuItem = this.page.getByRole('menuitem', { name: menuName, exact: true });
      try {
        await menuItem.waitFor({ state: 'visible', timeout: 5000 });
        menuOpened = true;
        break;
      } catch {
        await this.page.keyboard.press('Escape').catch(() => {});
        await this.clearExtMasks();
        await this.page.waitForTimeout(1000);
      }
    }
    if (!menuOpened) {
      throw new Error(`New Field menu did not open for type: ${fieldType}`);
    }

    if (fieldType === 'Calculated Field') {
      await this.page.getByRole('menuitem', { name: 'Calculated Field', exact: true }).hover();
      const calcSubMenu = this.page.getByRole('menu').filter({
        has: this.page.getByRole('menuitem', { name: 'Numeric', exact: true }),
      });
      await calcSubMenu.getByRole('menuitem', { name: calculatedSubType, exact: true }).click();
    } else {
      await this.page.getByRole('menuitem', { name: fieldType, exact: true }).click();
    }

    const dialogTitle = fieldType === 'Calculated Field'
      ? `New Field: Calculated (${calculatedSubType})`
      : `New Field: ${fieldType}`;
    const dialog = this.page.getByRole('dialog').filter({ hasText: dialogTitle });
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    const captionBox = dialog.getByRole('textbox').first();
    await captionBox.click();
    await captionBox.fill(caption);
    await dialog.getByRole('button', { name: 'OK', exact: true }).click();

    try {
      await dialog.waitFor({ state: 'hidden', timeout: 60000 });
    } catch {
      const stuck = (await dialog.innerText().catch(() => '')).trim().slice(0, 200);
      throw new Error(`New Field dialog did not close for "${caption}". UI: ${stuck}`);
    }
    await this.settleEditor(30000);
    await this.refreshEditor();

    // Prefer Ext store (virtualized grid may not paint the row).
    if (!(await this.hasFieldCaption(caption))) {
      await this.refreshEditor();
      if (!(await this.hasFieldCaption(caption))) {
        throw new Error(`Field was not created in store: ${caption}`);
      }
    }

    await this.filterDefineSearch(caption);
    const cell = this.gridCell('define', caption);
    try {
      await cell.waitFor({ state: 'visible', timeout: 15000 });
    } catch {
      // Store already confirmed; grid filter can lag — still try once more.
      await this.filterDefineSearch('');
      await this.filterDefineSearch(caption);
      await cell.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    }
    await this.filterDefineSearch('');
    await this.settleEditor(10000);
  }

  /** Select a Define Fields row via that tab's Search Field. */
  async selectDefineFieldsRow(caption) {
    await this.ensureDefineFieldsReady();
    await this.filterDefineSearch(caption);
    const cell = this.gridCell('define', caption);
    if (!(await cell.isVisible({ timeout: 8000 }).catch(() => false))) {
      await this.filterDefineSearch('');
      return false;
    }
    await cell.click();
    return true;
  }

  /** Select an Allocate-tab row via that tab's Search Field. */
  async selectAllocatedRow(caption) {
    await this.openAllocateTab();
    await this.allocateSearchField.fill(caption);
    const cell = this.gridCell('allocate', caption);
    if (!(await cell.isVisible({ timeout: 8000 }).catch(() => false))) {
      await this.allocateSearchField.fill('');
      return false;
    }
    await cell.click();
    return true;
  }

  /**
   * Attempt to delete a master field from Define Fields.
   * When the field is still allocated, the app blocks delete and shows an info message.
   */
  async tryDeleteMasterField(caption) {
    await this.ensureDefineFieldsReady();
    if (!(await this.selectDefineFieldsRow(caption))) {
      return { blocked: false, deleted: false, message: '' };
    }

    await this.clickWhenReady(this.deleteFieldButton);
    const dialog = this.page.getByRole('alertdialog').first();
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    const message = (await dialog.innerText()).trim();
    const yesBox = dialog.getByRole('textbox');

    if (!(await yesBox.isVisible().catch(() => false))) {
      await dialog.getByRole('button', { name: 'OK', exact: true }).click();
      await dialog.waitFor({ state: 'hidden', timeout: 15000 });
      await this.filterDefineSearch('');
      return { blocked: true, deleted: false, message };
    }

    await yesBox.fill('Yes');
    await dialog.getByRole('button', { name: 'OK', exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });

    const followup = this.page.getByRole('alertdialog').first();
    if (await followup.isVisible({ timeout: 4000 }).catch(() => false)) {
      const followupText = (await followup.innerText()).trim();
      await followup.getByRole('button', { name: 'OK', exact: true }).click();
      await followup.waitFor({ state: 'hidden', timeout: 15000 });
      const stillThere = await this.hasFieldCaption(caption);
      return { blocked: stillThere, deleted: !stillThere, message: followupText };
    }

    await this.filterDefineSearch('');
    await this.refreshEditor();
    await this.filterDefineSearch(caption);
    const stillThere = await this.gridCell('define', caption).isVisible().catch(() => false);
    await this.filterDefineSearch('');
    return { blocked: stillThere, deleted: !stillThere, message };
  }

  /** Delete leftover automation fields (PW_*). Prefer running when the list is small. */
  async deleteAutomationFields(prefix = 'PW_') {
    const { custom } = await this.listAvailableFields();
    const captions = custom.map((f) => f.caption).filter((c) => String(c).startsWith(prefix));
    if (captions.length === 0) return 0;
    await this.deleteFieldsExcept(null, captions);
    return captions.length;
  }

  /** Delete created fields; leave keepCaption for inclusion (pass null to delete all listed). */
  async deleteFieldsExcept(keepCaption, captions) {
    for (const caption of captions) {
      if (keepCaption != null && caption === keepCaption) continue;

      const selected = await this.selectDefineFieldsRow(caption);
      if (!selected) continue;

      await this.clickWhenReady(this.deleteFieldButton);
      const confirm = this.page.getByRole('alertdialog', { name: 'Confirm Delete' });
      await confirm.waitFor({ state: 'visible', timeout: 10000 });
      await confirm.getByRole('textbox').fill('Yes');
      await confirm.getByRole('button', { name: 'OK', exact: true }).click();
      await confirm.waitFor({ state: 'hidden', timeout: 15000 });
      await this.refreshEditor();
    }
  }

  async openAllocateTab() {
    if ((await this.allocateTab.getAttribute('aria-pressed').catch(() => null)) !== 'true') {
      await this.allocateTab.click();
    }
    await this.linkTypeSelector.waitFor({ state: 'visible', timeout: 15000 });
  }

  /** Open Allocate and pick a link type. force=true re-selects so Add Fields reloads after a create. */
  async selectLinkType(linkTypeName, { force = false } = {}) {
    await this.openAllocateTab();
    const current = await this.linkTypeSelector.inputValue().catch(() => '');
    if (!force && current === linkTypeName) {
      return;
    }

    await this.linkTypeSelector.click();
    await this.page.getByRole('gridcell', { name: linkTypeName, exact: true }).click();
    await this.addFieldButton.waitFor({ state: 'visible', timeout: 10000 });
  }

  /** Fields already included for the selected link type. */
  async listAllocatedFields() {
    await this.openAllocateTab();

    if (await this.page.getByText('No fields found', { exact: true }).isVisible().catch(() => false)) {
      return [];
    }

    return this.page.evaluate(() => {
      if (!window.Ext) return [];
      const addBtn = Ext.ComponentQuery.query('button').find((b) => (
        b.getText && b.getText() === 'Add Field' && (!b.isVisible || b.isVisible())
      ));
      const panel = addBtn && (addBtn.up('panel') || addBtn.up('container'));
      const g = panel && panel.down && panel.down('grid');
      if (!g || !g.getStore) return [];

      const typeCol = (g.getColumns ? g.getColumns() : []).find((c) => c.dataIndex === 'fieldType');
      const rows = [];
      g.getStore().each((record) => {
        let fieldType = record.get('fieldType');
        try {
          if (typeCol && typeCol.renderer) fieldType = typeCol.renderer(fieldType, {}, record);
        } catch (_) { /* keep raw */ }
        rows.push({
          caption: record.get('caption'),
          fieldType: String(fieldType || '').replace(/<[^>]+>/g, '').trim(),
        });
      });
      return rows;
    });
  }

  async isFieldAllocated(caption) {
    const allocated = await this.listAllocatedFields();
    return allocated.some((f) => f.caption === caption);
  }

  /**
   * Include one master field on the currently selected link type.
   * Returns false when already allocated or not offered in Add Fields.
   * Dialog is "Add Fields" with OK / Cancel.
   */
  async addFieldToLinkType(caption) {
    if (await this.isFieldAllocated(caption)) {
      return false;
    }

    await this.addFieldButton.click();
    const dialog = this.page.getByRole('dialog').filter({ hasText: 'Add Fields' });
    await dialog.waitFor({ state: 'visible', timeout: 10000 });

    await dialog.getByPlaceholder('Search fields').fill(caption);
    const fieldCell = dialog.getByRole('gridcell', { name: caption, exact: true });
    if (!(await fieldCell.isVisible({ timeout: 5000 }).catch(() => false))) {
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await dialog.waitFor({ state: 'hidden', timeout: 10000 });
      return false;
    }

    await fieldCell.click();
    await dialog.getByRole('button', { name: 'OK', exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });

    await this.page.waitForFunction((name) => {
      if (!window.Ext) return false;
      const addBtn = Ext.ComponentQuery.query('button').find((b) => (
        b.getText && b.getText() === 'Add Field' && (!b.isVisible || b.isVisible())
      ));
      const panel = addBtn && (addBtn.up('panel') || addBtn.up('container'));
      const g = panel && panel.down && panel.down('grid');
      const store = g && g.getStore && g.getStore();
      return !!(store && store.findRecord && store.findRecord('caption', name, 0, false, true, true));
    }, caption, { timeout: 15000 });

    return true;
  }

  /**
   * Reusable allocate entry point.
   * Accepts a newly created caption, an existing field name, or a list of names.
   *
   * @param {string} linkTypeName - e.g. process.env.LINK_TYPE_PRIMARY
   * @param {string|string[]} fieldCaptions - one caption or many
   * @returns {{ added: string[], skipped: string[] }}
   *
   * Examples:
   *   await page.allocateFieldsToLinkType('Composed Of', newlyCreatedCaption);
   *   await page.allocateFieldsToLinkType('Composed Of', 'My Existing Field');
   *   await page.allocateFieldsToLinkType('Composed Of', ['Field A', 'Field B']);
   */
  async allocateFieldsToLinkType(linkTypeName, fieldCaptions) {
    const captions = (Array.isArray(fieldCaptions) ? fieldCaptions : [fieldCaptions])
      .map((c) => String(c).trim())
      .filter(Boolean);

    if (captions.length === 0) {
      return { added: [], skipped: [] };
    }

    await this.selectLinkType(linkTypeName, { force: true });
    await this.clickWhenReady(this.allocateRefreshButton);

    const added = [];
    const skipped = [];
    for (const caption of captions) {
      const wasAdded = await this.addFieldToLinkType(caption);
      if (wasAdded) {
        added.push(caption);
      } else {
        skipped.push(caption);
      }
    }

    return { added, skipped };
  }

  /**
   * Remove an included field from the currently selected link type.
   * Pass confirm:false to click Cancel (field stays allocated).
   */
  async removeFieldFromLinkType(caption, { confirm = true } = {}) {
    await this.openAllocateTab();
    if (!(await this.selectAllocatedRow(caption))) {
      throw new Error(`Allocated field not found: ${caption}`);
    }

    await this.clickWhenReady(this.allocateDeleteButton);
    const dialog = this.page.getByRole('alertdialog').first();
    await dialog.waitFor({ state: 'visible', timeout: 10000 });

    if (!confirm) {
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await dialog.waitFor({ state: 'hidden', timeout: 15000 });
      await this.allocateSearchField.fill('');
      return;
    }

    const yesBox = dialog.getByRole('textbox');
    if (await yesBox.isVisible().catch(() => false)) {
      await yesBox.fill('Yes');
    }
    await dialog.getByRole('button', { name: 'OK', exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
    await this.settleEditor(15000);
    await this.allocateSearchField.fill('');
    await this.clickWhenReady(this.allocateRefreshButton);
  }

  /**
   * TC-514972: whether a caption is offered in the Allocate "Add Fields" picker.
   * Closes the dialog with Cancel.
   */
  async isOfferedInAddFields(caption) {
    await this.openAllocateTab();
    await this.addFieldButton.click();
    const dialog = this.page.getByRole('dialog').filter({ hasText: 'Add Fields' });
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    await dialog.getByPlaceholder('Search fields').fill(caption);
    const offered = await dialog.getByRole('gridcell', { name: caption, exact: true })
      .isVisible({ timeout: 3000 })
      .catch(() => false);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 10000 });
    return offered;
  }

  /**
   * TC-488485: property pane after selecting an allocated field.
   * Caption should be locked; Usage Hint (rich editor Bold) stays usable for Text.
   */
  async allocatedPropertyLocks() {
    const captionBox = this.allocatePanel.getByRole('textbox', { name: 'Field Caption:' });
    await captionBox.waitFor({ state: 'visible', timeout: 10000 });
    const captionLockedMessage = await this.allocatePanel
      .getByText('You cannot modify caption of this field.')
      .isVisible()
      .catch(() => false);
    const captionDisabled = await captionBox.isDisabled().catch(() => false);
    const hintEditorOn = await this.allocatePanel.getByRole('button', { name: 'Bold' }).isEnabled().catch(() => false);
    return {
      captionReadonly: captionLockedMessage || captionDisabled,
      usageHintEditable: hintEditorOn,
    };
  }
}

module.exports = { LinkTypeFieldsPage };
