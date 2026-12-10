/**
 * Scroll and click helpers for the repository tree.
 *
 * ChangeId : 2026-12-09-16-50-00
 * Changed Dt : 09-12-2026
 * Changed by : SagarD
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Added selectNodeByName and rightClickNode for accessibility menu checks
 * Status : Pending
 * Review Dt :
 */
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
   * @param {string} nodeName
   */
  nodeByName(nodeName) {
    const byCell = this.page
      .getByRole('gridcell', { name: nodeName, exact: true })
      .filter({ visible: true })
      .first();
    const bySpan = this.page
      .locator('span.x-tree-node-text')
      .getByText(nodeName, { exact: true })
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
    const node = this.page
      .locator(`span.x-tree-node-text:has-text("${nodeText}")`)
      .filter({ visible: true })
      .first();
    await node.waitFor({ state: 'visible', timeout: timeoutMs });
    await node.scrollIntoViewIfNeeded();
    await node.click();
  }

  /**
   * Selects a project node. Callers that need toolbar readiness should wait
   * for the toolbar themselves (no fixed post-click sleep).
   */
  async selectProjectNode(projectName, timeoutMs = 10000) {
    const name = projectName === 'Kitchen' ? 'Kitchen-Sink' : projectName;
    await this.waitTreeVisible(timeoutMs);
    await this.scrollToTop();
    await this.clickNodeByText(name, timeoutMs);
  }

  /**
   * Select any tree node by exact caption (project, package, folder, etc.).
   * @param {string} nodeName
   * @param {number} [timeoutMs]
   */
  async selectNodeByName(nodeName, timeoutMs = 15000) {
    await this.waitTreeVisible(timeoutMs);
    const { byCell, bySpan } = this.nodeByName(nodeName);

    if (await byCell.isVisible().catch(() => false)) {
      await byCell.scrollIntoViewIfNeeded();
      await byCell.click();
      return;
    }

    await bySpan.waitFor({ state: 'visible', timeout: timeoutMs });
    await bySpan.scrollIntoViewIfNeeded();
    await bySpan.click();
  }

  /**
   * Open the context menu on a tree node by exact caption.
   * @param {string} nodeName
   * @param {number} [timeoutMs]
   */
  async rightClickNode(nodeName, timeoutMs = 15000) {
    await this.waitTreeVisible(timeoutMs);
    const { byCell, bySpan } = this.nodeByName(nodeName);
    const target = (await byCell.isVisible().catch(() => false))
      ? byCell
      : bySpan;
    await target.waitFor({ state: 'visible', timeout: timeoutMs });
    await target.scrollIntoViewIfNeeded();
    await target.click({ button: 'right' });
  }
}

module.exports = { TreeNavigator };
