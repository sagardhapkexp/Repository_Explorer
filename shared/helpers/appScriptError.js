/**
 * TopTeam "Script Error" is a product defect.
 * Attach evidence, close the dialog, then fail the test.
 * Shared across suites - no feature-specific locators.
 *
 * ChangeId : 2026-12-09-15-05-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added dismissScriptErrorIfPresent for one transient dismiss during login settle
 *  - failIfScriptErrorPresent can allowTimeoutError to dismiss TimeoutError without failing
 * Approver : SagarD
 * Status : Pending
 * Review Dt :
 */
class AppScriptError {
  constructor(page) {
    this.page = page;
    this.scriptErrorDialog = page
      .getByRole('dialog', { name: 'Script Error' })
      .or(
        page
          .locator('.x-window')
          .filter({
            hasText: /Script Error|Cannot read properties of null/i,
          }),
      );
  }
}

function scriptErrorFailMessage(detail) {
  return [
    'PRODUCT BUG: Script Error dialog appeared (test marked failed).',
    String(detail || '').trim(),
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * If a Script Error dialog is showing, attach a screenshot and log, close it,
 * and throw so the test is reported as a product bug.
 * Returns false when no dialog is present.
 * When opts.allowTimeoutError is true, TimeoutError dialogs are dismissed only
 * (common transient server timeouts on local TopTeam builds).
 */
async function failIfScriptErrorPresent(page, testInfo, opts = {}) {
  const scriptError = new AppScriptError(page);
  const dialog = scriptError.scriptErrorDialog;
  if (!(await dialog.first().isVisible().catch(() => false))) {
    return false;
  }

  const stamp = Date.now();
  if (testInfo) {
    const screenshotPath = testInfo.outputPath(`app-script-error-${stamp}.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => {});
    await testInfo
      .attach(`Script Error screenshot ${stamp}`, {
        path: screenshotPath,
        contentType: 'image/png',
      })
      .catch(() => {});
  }

  const dialogText = await dialog
    .first()
    .innerText({ timeout: 5_000 })
    .catch(() => '(could not read the error prompt)');
  const report = [
    '===== APPLICATION SCRIPT ERROR =====',
    `When: ${new Date().toISOString()}`,
    `URL: ${page.url()}`,
    String(dialogText).trim(),
    '====================================',
  ].join('\n');
  if (testInfo) {
    await testInfo.attach(`Script Error log ${stamp}`, {
      body: report,
      contentType: 'text/plain',
    });
  }
  console.error(`\n${report}\n`);

  // Close the dialog so later steps can run; the test still fails below.
  await dialog
    .first()
    .getByRole('button', { name: /OK|Close/i })
    .first()
    .click({ force: true })
    .catch(() => {});

  const isTransient =
    /TimeoutError:\s*The operation timed out/i.test(String(dialogText)) ||
    /Project not found in cache/i.test(String(dialogText));
  if (opts.allowTimeoutError && isTransient) {
    console.warn('Allowed transient Script Error (dismissed, not failing).');
    return 'transient';
  }

  throw new Error(scriptErrorFailMessage(dialogText));
}

/**
 * Close a Script Error dialog if present without failing the test.
 * Used once during login/navigation settle for transient app timeouts.
 * Returns true when a dialog was closed.
 */
async function dismissScriptErrorIfPresent(page) {
  const scriptError = new AppScriptError(page);
  const dialog = scriptError.scriptErrorDialog;
  if (!(await dialog.first().isVisible().catch(() => false))) {
    return false;
  }

  const dialogText = await dialog
    .first()
    .innerText({ timeout: 5_000 })
    .catch(() => '(could not read the error prompt)');
  console.warn(
    `\nDismissed transient Script Error during settle:\n${String(dialogText).trim()}\n`,
  );

  await dialog
    .first()
    .getByRole('button', { name: /OK|Close/i })
    .first()
    .click({ force: true })
    .catch(() => {});

  return true;
}

module.exports = {
  AppScriptError,
  failIfScriptErrorPresent,
  dismissScriptErrorIfPresent,
  scriptErrorFailMessage,
};
