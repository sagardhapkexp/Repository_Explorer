/**
 * Scroll and click helpers for the repository tree.
 *
 * ChangeId : 2026-12-09-16-50-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added selectNodeByName and rightClickNode for accessibility menu checks
 *  - selectProjectNode uses exact caption (no :has-text substring)
 *  - rightClickNode prefers the selected row (level-2 Component vs project same caption)
 *  - Owns basic tree node locate/scroll/click; hierarchy outcomes live in rightClickTreeOutcomes.js
 *  - rightClickNode uses force:true so overlays do not swallow context menu
 *  - nodeByName / captionMatch: allow optional Show Record Disp.Id suffix "Name [TYPE-n]"
 *  - selectNodeByName uses force click so Disp.Id / Ext tips do not intercept
 *  - selectProjectNode clicks aria-level=1 row only (avoids stuck child selection)
 *  - selectNodeByName retries when Ext virtualized tree detaches the node mid-click
 * Status : Pending
 * Review Dt :
 */

/**
 * Match bare caption or caption with RE Disp.Id suffix, e.g. Mind Maps [PKG-10131].
 * @param {string} nodeName
 * @returns {RegExp}
 */
function captionMatch(nodeName) {
  const escaped = String(nodeName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Already includes Disp.Id brackets — exact string only.
  if (/\[[^\]]+\]\s*$/.test(String(nodeName))) {
    return new RegExp(`^${escaped}$`);
  }
  return new RegExp(`^${escaped}(?:\\s*\\[[^\\]]+\\])?$`);
}

const {
  Timeouts,
  locators: { CLASS_X_TREE_SCROLLER, CLASS_X_GRID_VIEW },
} = require('../../shared');

class TreeNavigator {
  constructor(page) {
    this.page = page;
    this.treeScroller = page.locator(CLASS_X_TREE_SCROLLER).first();
    this.treeView = page.locator('.x-tree-view').first();
    this.gridView = page.locator(CLASS_X_GRID_VIEW).first();
  }

  /**
   * Visible tree node text locator (gridcell or tree node text).
   * Accepts bare name or name with optional Disp.Id suffix when Show Record Disp.Id is on.
   * @param {string} nodeName
   */
  nodeByName(nodeName) {
    const match = captionMatch(nodeName);
    const byCell = this.page
      .getByRole('gridcell', { name: match })
      .filter({ visible: true })
      .first();
    const bySpan = this.page
      .locator('span.x-tree-node-text')
      .getByText(match)
      .filter({ visible: true })
      .first();
    return { byCell, bySpan };
  }

  async scrollToTop() {
    if ((await this.treeScroller.count()) > 0) {
      await this.treeScroller.evaluate((el) => {
        el.scrollTop = 0;
      });
    }
  }

  async scrollToBottom() {
    if ((await this.treeScroller.count()) > 0) {
      await this.treeScroller.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
    } else if ((await this.gridView.count()) > 0) {
      await this.gridView.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }

  async waitTreeVisible(timeoutMs = Timeouts.PAGE_LOAD) {
    await this.treeView.waitFor({ state: 'visible', timeout: timeoutMs });
  }

  async clickNodeByText(nodeText, timeoutMs = Timeouts.ELEMENT_VISIBLE) {
    // Exact caption only — :has-text() substring can hit the wrong node.
    const { byCell, bySpan } = this.nodeByName(nodeText);
    const node = (await byCell.isVisible().catch(() => false)) ? byCell : bySpan;
    await node.waitFor({ state: 'visible', timeout: timeoutMs });
    await node.scrollIntoViewIfNeeded();
    await node.click();
  }

  /**
   * Selects a project node by exact caption. Callers that need toolbar readiness
   * should wait for the toolbar themselves (no fixed post-click sleep).
   * Always targets aria-level=1 so a package with a similar name cannot steal the click.
   */
  async selectProjectNode(projectName, timeoutMs = 10000) {
    const name = projectName === 'Kitchen' ? 'Kitchen-Sink' : projectName;
    await this.waitTreeVisible(timeoutMs);
    await this.scrollToTop();
    const match = captionMatch(name);
    const level1Row = this.page
      .locator(
        '.x-tree-view [role="row"][aria-level="1"], .tsIntroExplorerTree [role="row"][aria-level="1"]',
      )
      .filter({
        has: this.page.getByRole('gridcell', { name: match }),
      })
      .filter({ visible: true })
      .first();
    if (await level1Row.isVisible().catch(() => false)) {
      const text = level1Row.locator('span.x-tree-node-text').first();
      const cell = level1Row.getByRole('gridcell', { name: match }).first();
      const target = (await text.isVisible().catch(() => false)) ? text : cell;
      await target.scrollIntoViewIfNeeded().catch(() => {});
      // Detail Editor / Ext tips often swallow normal clicks; DOM click is reliable.
      try {
        await target.click({ force: true, timeout: 5000 });
      } catch {
        await target.evaluate((el) => el.click());
      }
      const selected = level1Row.evaluate(
        (el) =>
          el.classList.contains('x-grid-item-selected') ||
          el.getAttribute('aria-selected') === 'true',
      );
      if (!(await selected.catch(() => false))) {
        await target.evaluate((el) => el.click());
      }
      return;
    }
    await this.selectNodeByName(name, timeoutMs);
  }

  /**
   * Select any tree node by exact caption (project, package, folder, etc.).
   * Retries when Ext virtualization detaches the node between visible-check and click.
   * @param {string} nodeName
   * @param {number} [timeoutMs]
   */
  async selectNodeByName(nodeName, timeoutMs = 15000) {
    await this.waitTreeVisible(timeoutMs);
    const deadline = Date.now() + timeoutMs;
    let lastErr;
    while (Date.now() < deadline) {
      try {
        const { byCell, bySpan } = this.nodeByName(nodeName);
        // force: true — Ext tips (e.g. after Show Record Disp.Id) intercept mid-click.
        if (await byCell.isVisible().catch(() => false)) {
          await byCell.scrollIntoViewIfNeeded();
          await byCell.click({ force: true });
          return;
        }
        await bySpan.waitFor({
          state: 'visible',
          timeout: Math.min(5000, Math.max(1000, deadline - Date.now())),
        });
        await bySpan.scrollIntoViewIfNeeded();
        await bySpan.click({ force: true });
        return;
      } catch (e) {
        lastErr = e;
        const msg = String((e && e.message) || e);
        if (!/not attached|detached|Element is not attached/i.test(msg)) {
          throw e;
        }
        await this.page.waitForTimeout(200);
      }
    }
    throw lastErr ||
      new Error(`selectNodeByName("${nodeName}"): failed after detach retries`);
  }

  /**
   * Open the context menu on a tree node by exact caption.
   * @param {string} nodeName
   * @param {number} [timeoutMs]
   */
  async rightClickNode(nodeName, timeoutMs = 15000) {
    await this.waitTreeVisible(timeoutMs);
    // Prefer the already-selected row so duplicate captions (project root vs
    // level-2 primary Component with the same name) do not always hit level-1.
    const selectedRow = this.page
      .locator(
        '.x-tree-view [role="row"].x-grid-item-selected, .x-tree-view [role="row"][aria-selected="true"], .tsIntroExplorerTree [role="row"].x-grid-item-selected, .tsIntroExplorerTree [role="row"][aria-selected="true"]',
      )
      .filter({
        has: this.page.getByRole('gridcell', {
          name: captionMatch(nodeName),
        }),
      })
      .filter({ visible: true })
      .first();
    const { byCell, bySpan } = this.nodeByName(nodeName);
    const target = (await byCell.isVisible().catch(() => false))
      ? byCell
      : bySpan;
    await target.waitFor({ state: 'visible', timeout: timeoutMs });
    await target.scrollIntoViewIfNeeded();

    // Prefer the caption cell — row-level right-click sometimes misses Ext handlers.
    if (await selectedRow.isVisible().catch(() => false)) {
      const cellInSelected = selectedRow
        .getByRole('gridcell', { name: captionMatch(nodeName) })
        .first();
      if (await cellInSelected.isVisible().catch(() => false)) {
        await cellInSelected.click({ button: 'right', force: true });
        return;
      }
      await selectedRow.click({ button: 'right', force: true });
      return;
    }

    await target.click({ button: 'right', force: true });
  }
}

module.exports = { TreeNavigator, captionMatch };
