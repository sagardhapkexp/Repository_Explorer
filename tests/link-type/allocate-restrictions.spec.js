/**
 * Allocate field restrictions (system fields + locked caption).
 *
 * ChangeId : 2026-12-13-13-55-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Link Type
 * Changes log : Use shared LT fixtures/test.js for fieldsPage + openEditor
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { test, expect, openEditor } = require('./fixtures/test');
const { env } = require('../../shared');

test('TC-514972 — restricted/system fields are not offered in Add Fields', async ({
  page,
  fieldsPage,
}, testInfo) => {
  test.setTimeout(180_000);

  const linkType = env.linkTypePrimary;
  const evidence = [];

  await openEditor(page, fieldsPage);

  const { shipped } = await fieldsPage.listAvailableFields();
  expect(shipped.length).toBeGreaterThan(0);
  const sample = shipped.slice(0, 3);
  evidence.push(`Shipped/system masters sampled: ${sample.map((f) => f.caption).join(', ')}`);

  await fieldsPage.selectLinkType(linkType, { force: true });

  for (const field of sample) {
    const offered = await fieldsPage.isOfferedInAddFields(field.caption);
    evidence.push(`Add Fields offered "${field.caption}": ${offered}`);
    expect(offered, field.caption).toBe(false);
  }

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});

test('TC-488485 — included Text field caption is locked; Usage Hint stays editable', async ({
  page,
  fieldsPage,
}, testInfo) => {
  test.setTimeout(180_000);

  const linkType = env.linkTypePrimary;
  const caption = `PW_AllocProps_${Date.now()}`;
  const evidence = [];

  await openEditor(page, fieldsPage);

  await fieldsPage.createField('Text', caption);
  evidence.push(fieldsPage.logCreated(caption));
  evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, { present: true, reason: 'after create' }));

  const result = await fieldsPage.allocateFieldsToLinkType(linkType, caption);
  expect(result.added).toContain(caption);
  evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
    present: true,
    reason: `included on ${linkType}`,
  }));

  expect(await fieldsPage.selectAllocatedRow(caption)).toBe(true);
  const locks = await fieldsPage.allocatedPropertyLocks();
  evidence.push(`Caption readonly: ${locks.captionReadonly}; Usage Hint editable: ${locks.usageHintEditable}`);
  expect(locks.captionReadonly).toBe(true);
  expect(locks.usageHintEditable).toBe(true);

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});
