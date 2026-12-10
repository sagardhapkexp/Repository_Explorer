require('dotenv').config();
const { test, expect } = require('@playwright/test');
const { LinkTypeFieldsPage } = require('../../pages/link-type/LinkTypeFieldsPage');
const { openEditor } = require('./openEditor');

/**
 * TC-491626 — explicit confirm required to remove a field from a link type
 * TC-491632 — after confirm, master field still exists on Define Fields
 */
test('Allocate Remove — cancel keeps field; confirm removes it; master is preserved', async ({ page }, testInfo) => {
  test.setTimeout(180_000);

  const fieldsPage = new LinkTypeFieldsPage(page);
  const linkType = process.env.LINK_TYPE_PRIMARY || 'Composed Of';
  const caption = `PW_AllocRemove_${Date.now()}`;
  const evidence = [];

  await test.step('Login and open editor', async () => {
    await openEditor(page, fieldsPage);
  });

  await test.step('Create one Text master field and allocate it', async () => {
    await fieldsPage.createField('Text', caption);
    evidence.push(fieldsPage.logCreated(caption));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, { present: true, reason: 'after create' }));

    const result = await fieldsPage.allocateFieldsToLinkType(linkType, caption);
    expect(result.added).toContain(caption);
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: true,
      reason: `included on ${linkType}`,
    }));
  });

  await test.step('TC-491626 — Cancel on confirm leaves the field allocated', async () => {
    await fieldsPage.removeFieldFromLinkType(caption, { confirm: false });
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: true,
      reason: 'after cancel remove',
    }));
  });

  await test.step('TC-491626 / TC-491632 — Confirm remove; master field remains', async () => {
    await fieldsPage.removeFieldFromLinkType(caption, { confirm: true });
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: false,
      reason: 'removed from link type',
    }));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, {
      present: true,
      reason: 'master preserved',
    }));
  });

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});
