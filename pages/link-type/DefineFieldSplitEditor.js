const { expect } = require('@playwright/test');

/**
 * Define Fields split editor (right-hand property pane).
 * Full edit lives here. After Allocate, only Caption + Usage Hint stay editable.
 */
class DefineFieldSplitEditor {
  constructor(page, definePanel) {
    this.page = page;
    this.panel = definePanel;

    this.captionField = page.getByRole('textbox', { name: 'Field Caption:' });
    this.fieldTypeDisplay = page.getByRole('textbox', { name: 'Field Type:' });
    this.usageHintBold = definePanel.getByRole('button', { name: 'Bold', exact: true });

    this.defineValuesRadio = page.getByRole('radio', { name: 'Define Values specific for this Field', exact: true });
    this.reuseSystemListRadio = page.getByRole('radio', { name: 'Reuse Values from System List', exact: true });
    this.dependentCheckbox = page.getByRole('checkbox', {
      name: /Are allowed values for this field dependent on the values in another field/i,
    });
    this.dependentOnCombo = page.getByRole('combobox', { name: 'Allowed Values are Dependent On:' });
    this.listSourceCombo = page.getByRole('combobox', { name: 'List Source:' });

    this.editListOfValuesButton = page.getByRole('button', { name: 'Edit List Of Values', exact: true });
    this.cancelButton = definePanel.getByRole('button', { name: 'Cancel', exact: true });

    this.customizeDialog = page.getByRole('dialog').filter({ hasText: 'Customize Values' });
    this.valueForm = page.locator('.x-window').filter({ has: page.getByRole('textbox', { name: 'Value:' }) });
  }

  async chooseDefineValues() {
    await this.defineValuesRadio.check({ force: true }).catch(async () => {
      await this.defineValuesRadio.click();
    });
  }

  async chooseReuseSystemList() {
    await this.reuseSystemListRadio.check({ force: true }).catch(async () => {
      await this.reuseSystemListRadio.click();
    });
  }

  async setDependent(on) {
    const checked = await this.dependentCheckbox.isChecked().catch(() => false);
    if (checked !== on) {
      await this.dependentCheckbox.click();
    }
  }

  async openCustomizeValues() {
    await this.editListOfValuesButton.click();
    await this.customizeDialog.waitFor({ state: 'visible', timeout: 10000 });
    return this.customizeDialog;
  }

  async closeCustomizeValues() {
    if (await this.valueForm.isVisible().catch(() => false)) {
      await this.valueForm.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {});
      await this.valueForm.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }
    if (await this.customizeDialog.isVisible().catch(() => false)) {
      await this.customizeDialog.getByRole('button', { name: 'Close', exact: true }).click();
      await this.customizeDialog.waitFor({ state: 'hidden', timeout: 10000 });
    }
  }

  valueCell(value) {
    return this.customizeDialog.getByRole('gridcell', { name: String(value), exact: true });
  }

  async expectValueOnGrid(value, { usageHint, weightage } = {}) {
    await expect(this.valueCell(value)).toBeVisible({ timeout: 10000 });
    // Row accessible name is like: "Drag to Move Medium hint-ok 65"
    let pattern = String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (usageHint != null && usageHint !== '') {
      const needle = String(usageHint).length > 40 ? String(usageHint).slice(0, 20) : String(usageHint);
      pattern += `.*${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`;
    }
    if (weightage != null && weightage !== '') {
      pattern += `.*${String(weightage).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`;
    }
    await expect(this.customizeDialog.getByRole('row', { name: new RegExp(pattern) })).toBeVisible();
    console.log(`Found on Customize Values grid: ${value}`
      + (usageHint ? ` | hint~${String(usageHint).slice(0, 24)}` : '')
      + (weightage != null && weightage !== '' ? ` | weight=${weightage}` : ''));
  }

  async expectValueAbsent(value) {
    await expect(this.valueCell(value)).toHaveCount(0);
    console.log(`Not found on Customize Values grid: ${value}`);
  }

  async listValueOrder() {
    return this.customizeDialog.evaluate((root) => {
      const cells = [...root.querySelectorAll('[role="gridcell"]')];
      // Value column cells that are not Icon/Actions headers — keep non-empty unique-ish texts in row order
      const rows = [...root.querySelectorAll('[role="row"]')].slice(1);
      return rows.map((row) => {
        const parts = [...row.querySelectorAll('[role="gridcell"]')]
          .map((c) => (c.textContent || '').trim())
          .filter((t) => t && t !== 'Actions');
        // columns: Actions?, Icon, Value, Usage Hint, Weightage — Value is usually index 1 or 0
        return parts[1] || parts[0] || '';
      }).filter(Boolean);
    });
  }

  async fillValueForm({ value, weightage, usageHint }) {
    const valueBox = this.valueForm.getByRole('textbox', { name: 'Value:' });
    await valueBox.waitFor({ state: 'visible', timeout: 10000 });
    await valueBox.fill('');
    await valueBox.fill(String(value ?? ''));

    const weight = this.valueForm.getByRole('spinbutton', { name: 'Weightage:' });
    if (weightage != null) {
      await weight.click();
      await weight.fill('');
      await weight.pressSequentially(String(weightage), { delay: 20 });
    }
    if (usageHint != null) {
      await this.valueForm.getByRole('textbox', { name: 'Usage Hint:' }).fill(String(usageHint));
    }
  }

  async dismissValueForm() {
    if (!(await this.valueForm.isVisible().catch(() => false))) return;

    // Invalid NumberField can block Cancel — reset weightage to a valid value first.
    const weight = this.valueForm.getByRole('spinbutton', { name: 'Weightage:' });
    if (await weight.isVisible().catch(() => false)) {
      await weight.click().catch(() => {});
      await weight.fill('0').catch(() => {});
    }

    await this.valueForm.getByRole('button', { name: 'Cancel', exact: true })
      .click({ force: true })
      .catch(() => {});

    const box = this.page.locator('.x-message-box:visible, [role="alertdialog"]:visible').first();
    if (await box.isVisible({ timeout: 1500 }).catch(() => false)) {
      const no = box.getByRole('button', { name: /^(No|Cancel)$/i }).first();
      if (await no.isVisible().catch(() => false)) await no.click({ force: true });
      else await box.getByRole('button', { name: 'OK', exact: true }).click({ force: true }).catch(() => {});
      await box.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
    }

    await this.valueForm.waitFor({ state: 'hidden', timeout: 4000 }).catch(() => {});

    // Last resort: close Ext window hosting the Value field.
    if (await this.valueForm.isVisible().catch(() => false)) {
      await this.page.evaluate(() => {
        if (!window.Ext) return;
        Ext.ComponentQuery.query('window').forEach((w) => {
          try {
            const el = w.getEl && w.getEl();
            if (!el || !el.dom) return;
            if (!el.dom.querySelector('input') || !/Value/i.test(el.dom.innerText || '')) return;
            if (/Customize Values/i.test(el.dom.innerText || '') && !/New Value|Edit Value/i.test(el.dom.innerText || '')) return;
            if (/New Value|Edit Value/i.test(el.dom.innerText || '') || el.dom.querySelector('[name*="value" i], input')) {
              if (/New Value|Edit Value/i.test(w.title || '') || /New Value|Edit Value/i.test(el.dom.innerText || '')) {
                w.hide();
              }
            }
          } catch (_) { /* ignore */ }
        });
        document.querySelectorAll('.x-mask').forEach((m) => {
          m.style.display = 'none';
          m.style.pointerEvents = 'none';
        });
      }).catch(() => {});
      await this.valueForm.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    }
  }

  async readValidationMessage() {
    const under = this.valueForm.locator('.x-form-invalid-under, .x-form-error-msg, [role="listitem"]');
    if (await under.first().isVisible().catch(() => false)) {
      return (await under.first().innerText().catch(() => '')).trim();
    }
    const tip = this.page.locator('.x-tip:visible, .x-message-box:visible').first();
    if (await tip.isVisible().catch(() => false)) {
      return (await tip.innerText().catch(() => '')).trim();
    }
    return '';
  }

  /**
   * Try to add a list value. Returns { ok, message }.
   * Reject = New Value form still open with aria-invalid (or validation tip).
   * Success = value visible on Customize Values grid after Save.
   */
  async tryAddListValue({ value, weightage = '0', usageHint = '' }) {
    if (await this.valueForm.isVisible().catch(() => false)) {
      await this.dismissValueForm();
    }

    await this.customizeDialog.getByRole('button', { name: 'New', exact: true }).click();
    await this.fillValueForm({ value, weightage, usageHint });
    await this.valueForm.getByRole('button', { name: 'Save', exact: true }).click();
    await this.page.waitForTimeout(800);

    const formOpen = await this.valueForm.isVisible().catch(() => false);
    if (formOpen) {
      const weightInvalid = (await this.valueForm.getByRole('spinbutton', { name: 'Weightage:' })
        .getAttribute('aria-invalid').catch(() => null)) === 'true';
      const valueInvalid = (await this.valueForm.getByRole('textbox', { name: 'Value:' })
        .getAttribute('aria-invalid').catch(() => null)) === 'true';
      const hintInvalid = (await this.valueForm.getByRole('textbox', { name: 'Usage Hint:' })
        .getAttribute('aria-invalid').catch(() => null)) === 'true';
      const message = await this.readValidationMessage();
      if (weightInvalid || valueInvalid || hintInvalid || message) {
        await this.dismissValueForm();
        return { ok: false, message };
      }
    }

    const shown = String(value ?? '').trim();
    const appeared = shown
      ? await this.valueCell(shown).isVisible({ timeout: 8000 }).catch(() => false)
      : false;
    if (appeared) {
      await this.valueForm.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      return { ok: true, message: '' };
    }

    if (formOpen) await this.dismissValueForm();
    return { ok: false, message: await this.readValidationMessage() };
  }

  async addListValue(opts) {
    const result = await this.tryAddListValue(opts);
    expect(result.ok, result.message || 'addListValue failed').toBe(true);
    const shown = opts.expectValue != null ? opts.expectValue : String(opts.value).trim();
    await this.expectValueOnGrid(shown, {
      usageHint: opts.usageHint,
      weightage: opts.weightage,
    });
    return result;
  }

  async openEditValue(existingValue) {
    await this.selectValueRow(existingValue);
    await this.customizeDialog.getByRole('button', { name: 'Edit', exact: true }).click();
    await this.valueForm.getByRole('textbox', { name: 'Value:' }).waitFor({ state: 'visible', timeout: 10000 });
  }

  async tryEditListValue(existingValue, { value, weightage, usageHint }) {
    await this.openEditValue(existingValue);
    const nextValue = value != null ? value : existingValue;
    await this.fillValueForm({ value: nextValue, weightage, usageHint });
    await this.valueForm.getByRole('button', { name: 'Save', exact: true }).click();
    await this.page.waitForTimeout(800);

    const message = await this.readValidationMessage();
    const formOpen = await this.valueForm.isVisible().catch(() => false);
    if (formOpen) {
      await this.valueForm.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {});
      await this.valueForm.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
      const okBtn = this.page.getByRole('button', { name: 'OK', exact: true });
      if (await okBtn.isVisible().catch(() => false)) await okBtn.click().catch(() => {});
      return { ok: false, message };
    }

    const renamed = String(nextValue).trim() !== String(existingValue).trim();
    if (renamed) {
      const newVisible = await this.valueCell(String(nextValue).trim()).isVisible().catch(() => false);
      const oldVisible = await this.valueCell(existingValue).isVisible().catch(() => false);
      // Success: new name present and old gone. Fail (dup): old still there.
      return { ok: newVisible && !oldVisible, message };
    }

    return { ok: true, message };
  }

  async arrange(action) {
    await this.customizeDialog.getByRole('button', { name: 'Arrange', exact: true }).click();
    const labels = {
      up: /Move [Uu]p/,
      down: /Move [Dd]own/,
      top: /Move to [Tt]op/,
      bottom: /Move to [Bb]ottom/,
      alpha: /Alphabetically|Arrange Alphabetically/,
    };
    const item = this.page.getByRole('menuitem', { name: labels[action] });
    await item.waitFor({ state: 'visible', timeout: 5000 });
    const disabled = (await item.getAttribute('aria-disabled')) === 'true'
      || (await item.getAttribute('class') || '').includes('x-disabled')
      || (await item.getAttribute('class') || '').includes('x-menu-item-disabled');
    if (!disabled) {
      await item.click();
      await this.page.waitForTimeout(400);
    }
    return { disabled };
  }

  async selectValueRow(value) {
    await this.valueCell(value).click();
  }

  /** Save the master field in the Define Fields split editor. */
  async saveField() {
    const save = this.page.locator('a[role="button"]').filter({ hasText: /^Save$/ }).filter({ visible: true }).first()
      .or(this.page.getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).first());
    if (!(await save.isVisible().catch(() => false))) {
      return false;
    }
    await save.click();
    await this.page.waitForTimeout(1000);
    await this.page.locator('[role="progressbar"]:visible, .x-mask:visible').first()
      .waitFor({ state: 'hidden', timeout: 20000 })
      .catch(() => {});
    return true;
  }
}

module.exports = { DefineFieldSplitEditor };
