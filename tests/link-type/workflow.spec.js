require('dotenv').config();
const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/common/LoginPage');
const { ProjectSelectPage } = require('../../pages/common/ProjectSelectPage');
const { LinkTypeFieldsPage } = require('../../pages/link-type/LinkTypeFieldsPage');
const { reloadAfterScriptError } = require('../../helpers/link-type/reloadAfterScriptError');

test('Configure Link Type Fields - end-to-end workflow', async ({ page }, testInfo) => {
  test.setTimeout(600000);

  const loginPage = new LoginPage(page);
  const projectSelectPage = new ProjectSelectPage(page);
  const fieldsPage = new LinkTypeFieldsPage(page);

  await test.step('1. Login', async () => {
    await loginPage.open(process.env.LINK_TYPE_URL);
    if (await loginPage.loginUsername.isVisible().catch(() => false)) {
      await loginPage.login(process.env.LINK_TYPE_USERNAME, process.env.LINK_TYPE_PASSWORD);
    }
  });

  await test.step('2. Select a Project', async () => {
    if (await projectSelectPage.projectSelectSearch.isVisible().catch(() => false)) {
      await projectSelectPage.selectProject(process.env.LINK_TYPE_PROJECT_NAME);
    }
    await expect(fieldsPage.newFieldButton).toBeVisible({ timeout: 20000 });
  });

  await test.step('3. List shipping fields on Define Fields', async () => {
    const inventory = await fieldsPage.listAvailableFields();
    const report = [
      `Total: ${inventory.all.length} | Shipped: ${inventory.shipped.length} | Custom: ${inventory.custom.length}`,
      '',
      ...inventory.shipped.map((f) => `${f.caption} | ${f.fieldType}`),
    ].join('\n');
    console.log(`\nShipped fields:\n${report}\n`);
    if (inventory.custom.filter((f) => String(f.caption).startsWith('PW_')).length > 30) {
      console.log('Note: many PW_* leftovers slow create/save — prefer cleaning them when idle.');
    }
    await testInfo.attach('Shipped fields', { body: report, contentType: 'text/plain' });
    expect(inventory.shipped.length).toBeGreaterThan(0);
  });

  const runId = Date.now();
  const createdFields = [];
  const fieldTypes = [
    'Text',
    'Large Text',
    'Rich Text',
    'Date and Time',
    'Date Only',
    'Time Only',
    'Number',
    'Decimal',
    'List',
    'Multi-Value',
    'True/False',
    'User',
    'Calculated Field',
  ];

  await test.step('4. Create one field of every type', async () => {
    for (const fieldType of fieldTypes) {
      const caption = `PW_${fieldType.replace(/[^A-Za-z0-9]/g, '')}_${runId}`;
      const subType = fieldType === 'Calculated Field' ? 'Text' : undefined;

      try {
        await fieldsPage.createField(fieldType, caption, subType);
      } catch (error) {
        const recovered = await reloadAfterScriptError(page, testInfo);
        if (!recovered) {
          // Mask/menu race — clear and retry once before failing the type.
          await fieldsPage.clearExtMasks();
          await fieldsPage.ensureDefineFieldsReady();
          try {
            await fieldsPage.createField(fieldType, caption, subType);
          } catch (retryError) {
            if (!(await reloadAfterScriptError(page, testInfo))) throw retryError;
            if (!(await fieldsPage.hasFieldCaption(caption))) {
              await fieldsPage.createField(fieldType, caption, subType);
            }
          }
        } else if (!(await fieldsPage.hasFieldCaption(caption))) {
          await fieldsPage.createField(fieldType, caption, subType);
        }
      }

      if (await reloadAfterScriptError(page, testInfo)) {
        if (!(await fieldsPage.hasFieldCaption(caption))) {
          await fieldsPage.createField(fieldType, caption, subType);
        }
      }

      createdFields.push(caption);
      // Let Ext finish between consecutive creates (fails often on field 3–4 otherwise).
      await page.waitForTimeout(1500);
    }

    for (const caption of createdFields) {
      expect(await fieldsPage.hasFieldCaption(caption), caption).toBe(true);
    }
  });

  const keepField = createdFields[0];

  await test.step('5. Delete created fields except one for inclusion', async () => {
    await fieldsPage.deleteFieldsExcept(keepField, createdFields);
    expect(await fieldsPage.hasFieldCaption(keepField)).toBe(true);
  });

  // Allocate P0 coverage lives in tests/allocate-include.spec.js
});
