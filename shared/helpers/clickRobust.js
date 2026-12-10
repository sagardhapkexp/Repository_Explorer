/**
 * Click a locator; if Playwright reports it outside the viewport or blocked
 * (seen with WebKit + ExtJS), fall back to a DOM click.
 */
async function clickRobust(locator, timeout = 10_000) {
  try {
    await locator.click({ timeout });
  } catch {
    await locator.evaluate((el) => el.click());
  }
}

module.exports = { clickRobust };
