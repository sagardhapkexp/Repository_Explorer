/**
 * Link Type workflow-only Script Error policy.
 *
 * Default across the framework (Repository Explorer and most suites):
 * fail the test via shared/helpers/appScriptError.js (failIfScriptErrorPresent).
 *
 * This helper is the exception for tests/link-type/workflow.spec.js only:
 * screenshot/attach, reload, wait for New Field, then continue. Do not use it
 * to hide product defects in outcome-focused allocate/LOV tests.
 */
async function reloadAfterScriptError(page, testInfo) {
  const dialog = page.getByRole('dialog', { name: 'Script Error' });
  if (!(await dialog.isVisible().catch(() => false))) {
    return false;
  }

  const stamp = Date.now();
  const screenshotPath = testInfo.outputPath(`app-script-error-${stamp}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach(`Script Error screenshot ${stamp}`, {
    path: screenshotPath,
    contentType: 'image/png',
  });

  const dialogText = await dialog.innerText({ timeout: 5_000 }).catch(() => '(could not read the error prompt)');
  const report = [
    '===== APPLICATION SCRIPT ERROR (reload and continue) =====',
    `When: ${new Date().toISOString()}`,
    `URL: ${page.url()}`,
    String(dialogText).trim(),
    '==========================================================',
  ].join('\n');
  await testInfo.attach(`Script Error log ${stamp}`, { body: report, contentType: 'text/plain' });
  console.error(`\n${report}\n`);

  // Reload only — no re-login / project / hash work
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'New Field', exact: true }).waitFor({
    state: 'visible',
    timeout: 20_000,
  });
  return true;
}

module.exports = { reloadAfterScriptError };
