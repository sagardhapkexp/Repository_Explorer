require('dotenv').config();
const { test, expect } = require('@playwright/test');
const { LinkTypeFieldsPage } = require('../../pages/link-type/LinkTypeFieldsPage');
const { openEditor } = require('./openEditor');

/**
 * TC-491617 — cannot delete a master field while it is still allocated to a link type.
 * After it is removed from the link type, master delete is allowed.
 */
test('TC-491617 — cannot delete master field while allocated', async ({ page }, testInfo) => {
  test.setTimeout(180_000);

  const fieldsPage = new LinkTypeFieldsPage(page);
  const linkType = process.env.LINK_TYPE_PRIMARY || 'Composed Of';
  const caption = `PW_AllocBlockDel_${Date.now()}`;
  const evidence = [];

  await test.step('Login and open editor', async () => {
    await openEditor(page, fieldsPage);
  });

  await test.step('Create Text field and allocate to link type', async () => {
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

  await test.step('Delete master is blocked while allocated', async () => {
    const attempt = await fieldsPage.tryDeleteMasterField(caption);
    expect(attempt.blocked).toBe(true);
    expect(attempt.deleted).toBe(false);
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, {
      present: true,
      reason: 'blocked delete, master remains',
    }));
  });

  await test.step('Remove from link type, then master delete is allowed', async () => {
    await fieldsPage.selectLinkType(linkType, { force: true });
    await fieldsPage.removeFieldFromLinkType(caption, { confirm: true });
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: false,
      reason: 'removed from link type',
    }));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, {
      present: true,
      reason: 'master still there after unlink',
    }));

    const attempt = await fieldsPage.tryDeleteMasterField(caption);
    expect(attempt.blocked).toBe(false);
    expect(attempt.deleted).toBe(true);
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, {
      present: false,
      reason: 'master deleted after unlink',
    }));
  });

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});
