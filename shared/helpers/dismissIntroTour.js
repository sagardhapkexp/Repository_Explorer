/**
 * Global dismiss for TopTeam intro tours (RE / Detail Editor / Traceability).
 * All three use the same introjs-floating host + Skip/Done.
 *
 * ChangeId : 2026-12-14-17-30-00
 * Changed Dt : 14-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Shared dismissIntroTourIfPresent — introJs.exit, Skip/Done,
 *  introjs-floating cleanup, RE quick tour, optional Trace Getting Started
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { INTRO_SKIP_BUTTON } = require('../config/locators');

const INTROJS_CLEANUP_SELECTOR = [
  '.introjsFloatingElement',
  '[class*="introjs-floating"]',
  '[class*="introjsFloating"]',
  '.introjs-overlay',
  '.introjs-helperLayer',
  '.introjs-tooltipReferenceLayer',
  '.introjs-tooltip',
  '.introjs-disableInteraction',
].join(', ');

/**
 * Best-effort clear of introjs-floating tours and related overlays.
 * Safe when no tour is present. Use from any page/helper with a Playwright page.
 *
 * @param {import('@playwright/test').Page} page
 */
async function dismissIntroTourIfPresent(page) {
  if (!page) return;

  // Prefer intro.js API exit when the library is loaded.
  await page
    .evaluate(() => {
      try {
        if (typeof introJs === 'function') {
          const api = introJs();
          if (api && typeof api.exit === 'function') {
            return Promise.resolve(api.exit(true)).catch(() => {});
          }
        }
        if (
          typeof introJs !== 'undefined' &&
          introJs &&
          typeof introJs.tour === 'function'
        ) {
          const tour = introJs.tour();
          if (tour && typeof tour.exit === 'function') {
            return Promise.resolve(tour.exit(true)).catch(() => {});
          }
        }
      } catch {
        // introJs not available
      }
    })
    .catch(() => {});

  // Same Skip/Done for RE, Detail Editor, Traceability.
  const skipOrDone = page
    .locator(`${INTRO_SKIP_BUTTON}, .introjs-skipbutton, .introjs-donebutton`)
    .filter({ visible: true })
    .first();
  if (await skipOrDone.isVisible().catch(() => false)) {
    await skipOrDone.click({ force: true }).catch(() => {});
  }

  // RE land welcome (Ext dialog — not introjs-floating).
  const quickTour = page
    .getByRole('dialog')
    .filter({ hasText: /quick tour of TopTeam/i })
    .filter({ visible: true })
    .first();
  if (await quickTour.isVisible().catch(() => false)) {
    const close = quickTour
      .getByRole('button', { name: '×', exact: true })
      .or(quickTour.locator('.x-tool-close, a.x-tool-close'))
      .filter({ visible: true })
      .first();
    if (await close.isVisible().catch(() => false)) {
      await close.click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await quickTour.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }

  // Optional Trace Ext dialog if still open after introjs.
  const gettingStarted = page
    .getByRole('dialog')
    .filter({ hasText: /Getting Started with Traceability/i })
    .filter({ visible: true })
    .first();
  if (await gettingStarted.isVisible().catch(() => false)) {
    const dismiss = gettingStarted
      .getByRole('button', { name: /Skip|Close|Done/i })
      .filter({ visible: true })
      .first();
    if (await dismiss.isVisible().catch(() => false)) {
      await dismiss.click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Escape').catch(() => {});
    }
    await gettingStarted
      .waitFor({ state: 'hidden', timeout: 5000 })
      .catch(() => {});
  }

  // Must clear introjs-floating (and peers) — leftover nodes block New / Trace clicks.
  const leftover = page.locator(INTROJS_CLEANUP_SELECTOR);
  if ((await leftover.count().catch(() => 0)) > 0) {
    await page
      .evaluate((sel) => {
        document.querySelectorAll(sel).forEach((el) => el.remove());
      }, INTROJS_CLEANUP_SELECTOR)
      .catch(() => {});
  }
}

module.exports = { dismissIntroTourIfPresent, INTROJS_CLEANUP_SELECTOR };
