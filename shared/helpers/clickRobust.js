/**
 * Click a locator; if Playwright reports it outside the viewport or blocked
 * (ExtJS wizard footers under headless / masks), fall back to a DOM click.
 *
 * ChangeId : 2026-12-13-15-05-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation
 * Changes log : Scroll into view before click; DOM fallback for outside-viewport Ext buttons
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
async function clickRobust(locator, timeout = 10_000) {
  await locator.waitFor({ state: 'attached', timeout }).catch(() => {});
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  try {
    await locator.click({ timeout });
  } catch {
    try {
      await locator.click({ force: true, timeout: Math.min(timeout, 5000) });
    } catch {
      // Short evaluate timeout — avoid hanging 15s when the node already detached.
      await locator.evaluate((el) => el.click(), { timeout: 3000 });
    }
  }
}

module.exports = { clickRobust };
