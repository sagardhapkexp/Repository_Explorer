/**
 * ExtJS chrome that has no locatable Close (loadmasks, stuck windows, busy overlay).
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

/** Close a stuck Ext window by title when there is no Close button. */
async function closeExtWindowByTitle(page, titlePattern) {
  await page
    .evaluate((patternSource) => {
      if (typeof Ext === 'undefined') return;
      const re = new RegExp(patternSource, 'i');
      (Ext.ComponentQuery.query('window') || []).forEach((w) => {
        try {
          if (w.isVisible && !w.isVisible()) return;
          const title = String((w.getTitle && w.getTitle()) || w.title || '');
          if (!re.test(title)) return;
          if (typeof w.close === 'function') w.close();
          else if (typeof w.hide === 'function') w.hide();
        } catch (_) {
          /* ignore */
        }
      });
    }, titlePattern.source || String(titlePattern))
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
  closeExtWindowByTitle,
  settleBusy,
};
