const { env } = require('../../shared');
const { test, expect, openEditor } = require('./fixtures/test');

/**
 * P0 Allocate tab: reusable allocateFieldsToLinkType(linkType, caption | captions[])
 */
test('Allocate Fields — include field on link type without re-add', async ({
  page,
  fieldsPage,
}, testInfo) => {
  test.setTimeout(180_000);

  const linkType = env.linkTypePrimary;
  const caption = `PW_AllocInclude_${Date.now()}`;
  const evidence = [];

  await test.step('Login and open editor', async () => {
    await openEditor(page, fieldsPage);
  });

  await test.step('Create one Text master field for inclusion', async () => {
    await fieldsPage.createField('Text', caption);
    evidence.push(fieldsPage.logCreated(caption));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', caption, { present: true, reason: 'after create' }));
  });

  await test.step('Allocate newly created field to link type', async () => {
    const result = await fieldsPage.allocateFieldsToLinkType(linkType, caption);
    expect(result.added).toContain(caption);
    expect(result.skipped).not.toContain(caption);
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: true,
      reason: `included on ${linkType}`,
    }));
  });

  await test.step('Re-allocate same field is skipped', async () => {
    const result = await fieldsPage.allocateFieldsToLinkType(linkType, caption);
    expect(result.added).toEqual([]);
    expect(result.skipped).toContain(caption);
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', caption, {
      present: true,
      reason: 'still a single include',
    }));
  });

  await test.step('Allocate two fields with allocateFieldsToLinkType(string[])', async () => {
    const second = `PW_AllocIncludeB_${Date.now()}`;
    await fieldsPage.createField('Text', second);
    evidence.push(fieldsPage.logCreated(second));
    evidence.push(await fieldsPage.expectCaptionOnGrid('define', second, { present: true, reason: 'after create' }));

    const result = await fieldsPage.allocateFieldsToLinkType(linkType, [caption, second]);
    expect(result.added).toContain(second);
    expect(result.skipped).toContain(caption);
    evidence.push(await fieldsPage.expectCaptionOnGrid('allocate', second, {
      present: true,
      reason: `included on ${linkType}`,
    }));
  });

  await testInfo.attach('field-evidence', { body: evidence.join('\n'), contentType: 'text/plain' });
});
