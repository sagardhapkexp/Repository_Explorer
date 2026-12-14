/**
 * Data-driven Allowed Values Management (CLLG-491817).
 * One List field; cases from tests/link-type/data/list-allowed-values.cases.js.
 *
 * ChangeId : 2026-12-13-13-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Link Type
 * Changes log : Use shared LT fixtures/test.js; drop redundant dotenv
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test, expect, openEditor } = require('./fixtures/test');
const cases = require('./data/list-allowed-values.cases');

test.describe.configure({ mode: 'serial' });

test('List Allowed Values — data-driven', async ({ page, fieldsPage }, testInfo) => {
  test.setTimeout(420_000);

  const editor = fieldsPage.splitEditor;
  const caption = `PW_LOV_${Date.now()}`;
  const evidence = [];

  await openEditor(page, fieldsPage);

  await test.step('Create List field and open Customize Values', async () => {
    await fieldsPage.createField('List', caption);
    evidence.push(fieldsPage.logCreated(caption));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, { present: true, reason: 'after create' }));
    expect(await fieldsPage.selectDefineFieldsRow(caption)).toBe(true);
    await editor.chooseDefineValues();
    await editor.openCustomizeValues();
  });

  await test.step('createOk — Value / Hint / Weightage save to grid', async () => {
    for (const row of cases.createOk) {
      await editor.addListValue({
        value: row.value,
        weightage: row.weightage,
        usageHint: row.usageHint,
      });
      evidence.push(`${row.tc} OK: ${row.note} → ${String(row.value).slice(0, 40)}`);
    }
  });

  await test.step('trimCases — leading/trailing spaces trimmed on save', async () => {
    for (const row of cases.trimCases) {
      const result = await editor.tryAddListValue({
        value: row.typed,
        weightage: row.weightage,
        usageHint: '',
      });
      expect(result.ok, `${row.tc} ${row.note}`).toBe(true);
      await editor.expectValueOnGrid(row.expectValue, { weightage: row.weightage });
      evidence.push(`${row.tc} OK: ${row.note} "${row.typed}" → "${row.expectValue}"`);
    }
  });

  await test.step('createReject — invalid value/hint/weightage blocked', async () => {
    for (const row of cases.createReject) {
      const result = await editor.tryAddListValue({
        value: row.value,
        weightage: row.weightage,
        usageHint: row.usageHint,
      });
      expect(result.ok, `${row.tc} should reject: ${row.note} | msg=${result.message}`).toBe(false);
      evidence.push(`${row.tc} REJECT: ${row.note} | msg=${(result.message || '').slice(0, 80)}`);
    }
  });

  await test.step('duplicateAdd — exact / trim / case duplicates blocked', async () => {
    for (const row of cases.duplicateAdd) {
      const result = await editor.tryAddListValue({
        value: row.typed,
        weightage: '1',
        usageHint: '',
      });
      expect(result.ok, `${row.tc} ${row.note}`).toBe(false);
      evidence.push(`${row.tc} REJECT dup: ${row.note} typed="${row.typed}"`);
    }
  });

  await test.step('editOk — edit existing value and hint', async () => {
    for (const row of cases.editOk) {
      await editor.addListValue({ value: row.from, weightage: '1', usageHint: 'old' });
      const result = await editor.tryEditListValue(row.from, {
        value: row.to,
        usageHint: row.usageHint,
        weightage: row.weightage,
      });
      expect(result.ok, `${row.tc} ${row.note}`).toBe(true);
      await editor.expectValueOnGrid(row.to, { usageHint: row.usageHint, weightage: row.weightage });
      await editor.expectValueAbsent(row.from);
      evidence.push(`${row.tc} OK: ${row.note} ${row.from} → ${row.to}`);
    }
  });

  await test.step('duplicateEdit — cannot edit into an existing value', async () => {
    await editor.addListValue({ value: 'Highest', weightage: '1', usageHint: '' });
    await editor.addListValue({ value: 'NeedNow', weightage: '1', usageHint: '' });
    for (const row of cases.duplicateEdit) {
      const result = await editor.tryEditListValue(row.from, {
        value: row.to,
        weightage: '1',
        usageHint: '',
      });
      expect(result.ok, `${row.tc} ${row.note}`).toBe(false);
      await editor.expectValueOnGrid(row.from);
      evidence.push(`${row.tc} REJECT edit-dup: ${row.note}`);
    }
  });

  await test.step('Save field, reopen Customize Values, values still present', async () => {
    await editor.closeCustomizeValues();
    await editor.saveField();
    expect(await fieldsPage.selectDefineFieldsRow(caption)).toBe(true);
    await editor.openCustomizeValues();
    await editor.expectValueOnGrid('Medium');
    await editor.expectValueOnGrid('Edited');
    evidence.push('Persisted after Save field + reopen: Medium, Edited');
  });

  await test.step('arrange — Move Up/Top/Bottom + Alphabetically', async () => {
    // Fresh values for order checks
    for (const name of cases.arrangeSeed) {
      const exists = await editor.valueCell(name).isVisible().catch(() => false);
      if (!exists) {
        await editor.addListValue({ value: name, weightage: '1', usageHint: '' });
      }
    }

    for (const row of cases.arrangeCases) {
      await editor.selectValueRow(row.select);
      const { disabled } = await editor.arrange(row.action);
      evidence.push(`${row.tc} arrange ${row.action} on ${row.select} disabled=${disabled}`);
      if (row.expectOrder) {
        const order = await editor.listValueOrder();
        const filtered = order.filter((v) => cases.arrangeSeed.includes(v));
        expect(filtered, row.note).toEqual(row.expectOrder);
        evidence.push(`${row.tc} order=${filtered.join(',')}`);
      }
    }
  });

  await test.step('Leave field and return — order/values persist', async () => {
    await editor.closeCustomizeValues();
    await editor.saveField();
    // Select another field then come back
    await fieldsPage.filterDefineSearch('PW_');
    await page.waitForTimeout(500);
    expect(await fieldsPage.selectDefineFieldsRow(caption)).toBe(true);
    await editor.openCustomizeValues();
    await editor.expectValueOnGrid('Medium');
    const order = (await editor.listValueOrder()).filter((v) => cases.arrangeSeed.includes(v));
    expect(order).toEqual(['Alpha', 'Bravo', 'Charlie']);
    evidence.push(`After leave/return arrange order=${order.join(',')}`);
    await editor.closeCustomizeValues();
    await editor.saveField();
  });

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});
