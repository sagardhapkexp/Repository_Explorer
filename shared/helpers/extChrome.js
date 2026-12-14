/**
 * Ext JS UI helpers (loadmasks / busy overlay) — not Google Chrome browser.
 *
 * ChangeId : 2026-12-13-13-50-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Clarify Ext UI purpose; remove unused closeExtWindowByTitle
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */

/** Hide stuck Ext loadmasks so toolbar / pane clicks work. */
async function clearExtMasks(page) {
  await page
    .evaluate(() => {
      if (window.Ext) {
        try {
          Ext.ComponentQuery.query('loadmask').forEach((m) => {
            try {
              m.hide();
            } catch (_) {
              /* ignore */
            }
          });
        } catch (_) {
          /* ignore */
        }
      }
      document
        .querySelectorAll('.x-mask, [role="progressbar"]')
        .forEach((el) => {
          el.setAttribute('aria-hidden', 'true');
          el.style.display = 'none';
          el.style.visibility = 'hidden';
          el.style.pointerEvents = 'none';
        });
    })
    .catch(() => {});
}

/**
 * Wait for visible Ext busy overlay to hide; if it sticks, clear masks.
 */
async function settleBusy(page, maxBusyMs = 20000) {
  const busy = page
    .locator('[role="progressbar"]:visible, .x-mask:visible')
    .first();
  if (await busy.isVisible().catch(() => false)) {
    await busy.waitFor({ state: 'hidden', timeout: maxBusyMs }).catch(() => {});
  }
  if (await busy.isVisible().catch(() => false)) {
    await clearExtMasks(page);
  }
  return busy;
}

module.exports = {
  clearExtMasks,
  settleBusy,
};
