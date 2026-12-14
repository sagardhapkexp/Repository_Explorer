/**
 * Right-click tree outcomes — expand/order/siblings/drag/Non-Trace Links proof.
 * Wired onto RepositoryExpPage so right-click helpers still call repo.* methods.
 *
 * ChangeId : 2026-12-11-11-40-00
 * Changed Dt : 11-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Right-click tree outcome methods (functionality-named file)
 *  - Renamed from mixins/rightClickExtras.js → rightClickTreeOutcomes.js
 *  - isTreeCaptionInDom + getSubtreeDepthSnapshot for Expand/Collapse (lazy DOM, no search)
 *  - isTreeNodeUnderParent honors expandParent:false (do not reload collapsed children)
 *  - scrollTreeUntilCaption for buffered/virtualized tree after Expand All
 *  - createChildRecordUnderPackage: settleAfterCreateSubmit + Information dismiss
 *  - createChildRecordUnderPackage: select parent via scroll/search (virtualized tree)
 *  - createChildRecordUnderPackage: expand QA + refresh before child visibility proof
 *  - clearTreeSearch: opts.dismissInformation (default true)
 *  - getSubtreeDepthSnapshot: one page.evaluate batch (failure-message use)
 *  - dragTreeNodeOntoNode: scroll both captions into view before dragTo
 *  - isTreeCaptionInDom / getCaptionOrderIndexes tolerate Show Record Disp.Id suffix
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');
const { settleBusy, Timeouts } = require('../../shared');
const { TreeNavigator, captionMatch } = require('./TreeNavigator');
const { selectNode } = require('../../helpers/repository-explorer/selectNode');

/** @param {string} caption */
function stripDispIdSuffix(caption) {
  return String(caption)
    .replace(/\s*\[[^\]]+\]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = {
  /**
   * Click an enabled horizontal tool on the open context menu by qtip/title.
   * @param {string} label
   */
  async clickContextMenuHorizontalTool(label) {
    const want = this.normalizeMenuLabel(label);
    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      const menus = this.page.locator('.x-menu').filter({ visible: true });
      const menuCount = await menus.count();
      let menu = menus.last();
      for (let m = 0; m < menuCount; m++) {
        const candidate = menus.nth(m);
        if (
          (await candidate.locator('.x-toolbar .x-btn').count().catch(() => 0)) >
          0
        ) {
          menu = candidate;
          break;
        }
      }
      await menu.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
      const buttons = menu.locator('.x-toolbar .x-btn').filter({ visible: true });
      const count = await buttons.count();
      for (let i = 0; i < count; i++) {
        const btn = buttons.nth(i);
        const disabled =
          (await btn.getAttribute('aria-disabled').catch(() => null)) ===
            'true' ||
          (await btn
            .evaluate(
              (el) =>
                el.classList.contains('x-item-disabled') ||
                el.classList.contains('x-btn-disabled'),
            )
            .catch(() => false));
        if (disabled) continue;
        const tip = await btn
          .evaluate((el) => {
            const t =
              el.getAttribute('data-qtip') ||
              el.getAttribute('title') ||
              el.innerText ||
              '';
            return String(t)
              .replace(/<br[\s\S]*/i, '')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
          })
          .catch(() => '');
        const got = this.normalizeMenuLabel(tip);
        if (
          got === want ||
          got.startsWith(want) ||
          want.startsWith(got) ||
          got === want.replace(/\s+/g, '')
        ) {
          await btn.evaluate((el) => el.click()).catch(async () => {
            await btn.click({ force: true });
          });
          await settleBusy(this.page, 5000);
          return;
        }
      }
      await this.page.waitForTimeout(Timeouts.POLL_MS);
    }
    throw new Error(
      `Horizontal context-menu tool "${label}" is not visible/enabled`,
    );
  },

  /**
   * Right-click node then click a horizontal toolbar tool.
   * @param {string} nodeName
   * @param {string} label
   */
  async runRightClickHorizontalTool(nodeName, label) {
    await this.openContextMenuOnNode(nodeName);
    await this.clickContextMenuHorizontalTool(label);
  },

  /**
   * @param {string} nodeName
   * @returns {Promise<string|null>} 'true' | 'false' | null
   */
  async getTreeNodeExpandedState(nodeName) {
    const tree = new TreeNavigator(this.page);
    const { byCell, bySpan } = tree.nodeByName(nodeName);
    const label = (await byCell.isVisible().catch(() => false)) ? byCell : bySpan;
    if (!(await label.isVisible().catch(() => false))) return null;
    const row = label
      .locator('xpath=ancestor::*[@role="row"][1]')
      .or(label.locator('xpath=ancestor::tr[1]'));
    return row.first().getAttribute('aria-expanded').catch(() => null);
  },

  /**
   * @param {string} nodeName
   * @returns {Promise<number>}
   */
  async getTreeNodeAriaLevel(nodeName) {
    const tree = new TreeNavigator(this.page);
    const { byCell, bySpan } = tree.nodeByName(nodeName);
    const label = (await byCell.isVisible().catch(() => false)) ? byCell : bySpan;
    if (!(await label.isVisible().catch(() => false))) return 0;
    const row = label
      .locator('xpath=ancestor::*[@role="row"][1]')
      .or(label.locator('xpath=ancestor::tr[1]'));
    return Number(
      (await row.first().getAttribute('aria-level').catch(() => null)) || 0,
    );
  },

  /**
   * Visible tree captions in document order (exact text of node labels).
   * @returns {Promise<string[]>}
   */
  async getVisibleTreeCaptionsInOrder() {
    const texts = await this.page
      .locator('span.x-tree-node-text')
      .filter({ visible: true })
      .allInnerTexts()
      .catch(() => []);
    return (texts || [])
      .map((t) => String(t).replace(/\s+/g, ' ').trim())
      .filter(Boolean);
  },

  /**
   * Index order of sibling captions among visible tree labels.
   * @param {string[]} captions
   * @returns {Promise<number[]>}
   */
  async getCaptionOrderIndexes(captions) {
    const all = await this.getVisibleTreeCaptionsInOrder();
    const stripped = all.map(stripDispIdSuffix);
    return captions.map((c) => {
      const exact = all.indexOf(c);
      if (exact >= 0) return exact;
      return stripped.indexOf(stripDispIdSuffix(c));
    });
  },

  /**
   * Whether a context-menu vertical item or horizontal tool matches label.
   * Opens the menu on the node; does not click the action.
   * @param {string} nodeName
   * @param {string} label
   * @param {{ submenuLabel?: string }} [opts]
   */
  async hasContextMenuAction(nodeName, label, opts = {}) {
    await this.openContextMenuOnNode(nodeName);
    const want = this.normalizeMenuLabel(label);
    const matches = (got) => {
      const g = this.normalizeMenuLabel(got);
      return (
        g === want ||
        g.startsWith(want) ||
        want.startsWith(g) ||
        g.includes(want) ||
        want.includes(g)
      );
    };

    const vertical = await this.getVisibleMenuItemNames();
    const horizontal = await this.getVisibleContextMenuHorizontalToolNames();
    const topHit = [...vertical, ...horizontal].some(matches);

    if (!opts.submenuLabel) {
      await this.closeOpenMenus().catch(() => {});
      return topHit;
    }

    if (!topHit && !vertical.some(matches)) {
      await this.closeOpenMenus().catch(() => {});
      return false;
    }

    try {
      await this.hoverMenuItem(label);
      const childNames = await this.getVisibleMenuItemNames({
        topMostOnly: true,
      });
      const wantChild = this.normalizeMenuLabel(opts.submenuLabel);
      const hit = childNames.some((t) => {
        const g = this.normalizeMenuLabel(t);
        return (
          g === wantChild ||
          g.startsWith(wantChild) ||
          wantChild.startsWith(g)
        );
      });
      await this.closeOpenMenus().catch(() => {});
      return hit;
    } catch {
      await this.closeOpenMenus().catch(() => {});
      return false;
    }
  },

  /**
   * Direct children captions under parent (visible tree, aria-level = parent+1).
   * @param {string} parentName
   * @returns {Promise<string[]>}
   */
  async getDirectChildCaptions(parentName) {
    await this.expandTreeNode(parentName).catch(() => {});
    const tree = new TreeNavigator(this.page);
    const parentLabel = tree.nodeByName(parentName);
    const pEl = (await parentLabel.byCell.isVisible().catch(() => false))
      ? parentLabel.byCell
      : parentLabel.bySpan;
    if (!(await pEl.isVisible().catch(() => false))) return [];

    const pRow = pEl.locator('xpath=ancestor::*[@role="row"][1]');
    const pLevel = Number(
      (await pRow.getAttribute('aria-level').catch(() => null)) || 0,
    );
    if (!pLevel) return [];

    const rows = this.page.locator(
      '.x-tree-view [role="row"], [role="tree"] [role="row"]',
    );
    const count = await rows.count();
    let started = false;
    const kids = [];
    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);
      if (!(await row.isVisible().catch(() => false))) continue;
      const level = Number(
        (await row.getAttribute('aria-level').catch(() => null)) || 0,
      );
      const text = (
        (await row
          .locator('span.x-tree-node-text')
          .first()
          .innerText()
          .catch(() => '')) || ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) continue;
      if (!started) {
        if (text === parentName || text.includes(parentName)) {
          started = true;
        }
        continue;
      }
      if (level > 0 && level <= pLevel) break;
      if (level === pLevel + 1) kids.push(text);
    }
    return kids;
  },

  /**
   * Immediate upper / node / lower among direct children of parent.
   * @param {string} parentName
   * @param {string} nodeName
   * @returns {Promise<{ upper: string|null, node: string, lower: string|null, order: string[] }>}
   */
  async getSiblingTriplet(parentName, nodeName) {
    const order = await this.getDirectChildCaptions(parentName);
    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .replace(/\s*\[[^\]]+\]\s*$/, '')
        .trim();
    const want = norm(nodeName);
    const idx = order.findIndex(
      (c) => norm(c) === want || norm(c).includes(want),
    );
    if (idx < 0) {
      const all = await this.getVisibleTreeCaptionsInOrder();
      const i = all.indexOf(nodeName);
      if (i < 0) {
        return { upper: null, node: nodeName, lower: null, order: [] };
      }
      return {
        upper: i > 0 ? all[i - 1] : null,
        node: nodeName,
        lower: i < all.length - 1 ? all[i + 1] : null,
        order: all,
      };
    }
    return {
      upper: idx > 0 ? order[idx - 1] : null,
      node: order[idx],
      lower: idx < order.length - 1 ? order[idx + 1] : null,
      order,
    };
  },

  /**
   * Drag a tree node caption onto another tree node (Move via drag-and-drop).
   * @param {string} sourceName
   * @param {string} targetName
   */
  async dragTreeNodeOntoNode(sourceName, targetName) {
    this.log(`Drag tree node "${sourceName}" onto "${targetName}"`);
    await this.scrollTreeUntilCaption(targetName, 15000);
    await this.scrollTreeUntilCaption(sourceName, 15000);
    if (!(await this.isTreeCaptionInDom(targetName))) {
      await this.scrollTreeUntilCaption(targetName, 15000);
    }
    const tree = new TreeNavigator(this.page);
    const src = tree.nodeByName(sourceName);
    const dst = tree.nodeByName(targetName);
    const source = (await src.byCell.isVisible().catch(() => false))
      ? src.byCell
      : src.bySpan;
    const target = (await dst.byCell.isVisible().catch(() => false))
      ? dst.byCell
      : dst.bySpan;
    await source.waitFor({ state: 'visible', timeout: 15000 });
    await target.waitFor({ state: 'visible', timeout: 15000 });
    await this.closeOpenMenus().catch(() => {});
    await source.scrollIntoViewIfNeeded();
    await target.scrollIntoViewIfNeeded();
    // force: true — virtualized tree / side panels often intercept mid-drag.
    await source.dragTo(target, { force: true });
    await this.waitForMaskToDisappear();
    await settleBusy(this.page, 10000);
    await this.confirmVisibleDialog({ accept: true }).catch(() => {});
    await this.waitForMaskToDisappear();
  },

  /**
   * Create a record under a package via record New menu (e.g. Group or Mind Map).
   * @param {string} packageName
   * @param {string} childName
   * @param {string} [recordType]
   */
  async createChildRecordUnderPackage(
    packageName,
    childName,
    recordType = 'Group',
  ) {
    this.log(
      `Creating "${childName}" (${recordType}) under package "${packageName}"`,
    );
    await this.returnToRepositoryExplorer();
    // Virtualized tree: bare selectNodeByName times out when the package is off-screen.
    await selectNode(this, packageName, { allowSearch: true });
    await this.selectRecordNewMenuOption(recordType);
    await this.waitForMaskToDisappear();
    await this.submitNamedCreate(childName);
    await this.settleAfterCreateSubmit();
    await this.forceCloseAllWindows().catch(() => {});
    await this.returnToRepositoryExplorer();
    await this.dismissInfoDialogIfPresent().catch(() => {});
    // Groups under Mind Map packages often nest under Quality Assurance.
    await this.expandTreeNode(packageName).catch(() => {});
    await this.expandTreeNode('Quality Assurance').catch(() => {});
    try {
      await this.ensureCreatedNodeVisible(childName, { parentName: packageName });
    } catch {
      await this.refreshExplorer().catch(() => {});
      await this.expandTreeNode(packageName).catch(() => {});
      await this.expandTreeNode('Quality Assurance').catch(() => {});
      await this.ensureCreatedNodeVisible(childName, { parentName: packageName });
    }
    await expect
      .poll(
        async () => {
          if (await this.isTreeCaptionInDom(childName)) return true;
          await this.expandTreeNode(packageName).catch(() => {});
          await this.expandTreeNode('Quality Assurance').catch(() => {});
          if (await this.scrollTreeUntilCaption(childName, 4000).catch(() => false)) {
            return true;
          }
          try {
            await this.selectNodeViaSearch(childName, {
              waitForEditor: false,
              parentName: packageName,
            });
            return this.isTreeCaptionInDom(childName);
          } catch {
            return false;
          }
        },
        {
          timeout: 25000,
          message: `Expected created "${childName}" visible in RE tree after create`,
        },
      )
      .toBe(true);
  },

  /**
   * Clear RE Name/Title search so filtered tree does not poison later asserts.
   * @param {{ dismissInformation?: boolean }} [opts] dismissInformation defaults true
   */
  async clearTreeSearch(opts = {}) {
    await this._clearTreeSearchBox(opts);
  },

  /**
   * True when caption exists as an attached tree node text (lazy-load aware).
   * Collapsed / never-expanded children are typically absent from the DOM.
   * Never uses tree search.
   * @param {string} caption
   */
  async isTreeCaptionInDom(caption) {
    const count = await this.page
      .locator('.x-tree-view span.x-tree-node-text, [role="tree"] span.x-tree-node-text')
      .getByText(captionMatch(caption))
      .count()
      .catch(() => 0);
    return count > 0;
  },

  /**
   * Scroll the RE tree scroller until caption is rendered (buffered store).
   * Does not use Search. Returns false if still absent after timeout.
   * @param {string} caption
   * @param {number} [timeoutMs]
   */
  async scrollTreeUntilCaption(caption, timeoutMs = 20000) {
    if (await this.isTreeCaptionInDom(caption)) return true;
    const tree = new TreeNavigator(this.page);
    const scroller = tree.treeScroller;
    if ((await scroller.count().catch(() => 0)) === 0) {
      return this.isTreeCaptionInDom(caption);
    }
    await tree.scrollToTop();
    const deadline = Date.now() + timeoutMs;
    let lastTop = -1;
    while (Date.now() < deadline) {
      if (await this.isTreeCaptionInDom(caption)) return true;
      const top = await scroller
        .evaluate((el) => el.scrollTop)
        .catch(() => 0);
      await scroller
        .evaluate((el) => {
          el.scrollTop = Math.min(el.scrollTop + 280, el.scrollHeight);
        })
        .catch(() => {});
      await this.page.waitForTimeout(Timeouts.POLL_MS);
      const next = await scroller
        .evaluate((el) => el.scrollTop)
        .catch(() => 0);
      if (next === lastTop) {
        // Reached bottom — one more top→bottom pass then stop.
        if (top === 0 || lastTop === next) {
          await tree.scrollToBottom();
          await this.page.waitForTimeout(Timeouts.POLL_MS);
          if (await this.isTreeCaptionInDom(caption)) return true;
          break;
        }
      }
      lastTop = next;
    }
    return this.isTreeCaptionInDom(caption);
  },

  /**
   * DOM-present rows under package (until next peer/ancestor level).
   * Does not expand nodes — only what is already loaded.
   * One page.evaluate batch (for failure messages; avoid per-row Playwright IPC).
   * @param {string} packageName
   * @returns {Promise<Array<{ caption: string, ariaLevel: number, index: number }>>}
   */
  async getSubtreeDepthSnapshot(packageName) {
    return this.page.evaluate((pkg) => {
      const rows = Array.from(
        document.querySelectorAll(
          '.x-tree-view [role="row"], [role="tree"] [role="row"]',
        ),
      );
      let started = false;
      let pLevel = 0;
      /** @type {Array<{ caption: string, ariaLevel: number, index: number }>} */
      const out = [];
      let index = 0;
      for (const row of rows) {
        const textEl = row.querySelector('span.x-tree-node-text');
        const text = (textEl && textEl.textContent
          ? textEl.textContent
          : ''
        )
          .replace(/\s+/g, ' ')
          .trim();
        if (!text) continue;
        const level = Number(row.getAttribute('aria-level') || 0);
        if (!started) {
          if (text === pkg) {
            started = true;
            pLevel = level;
            if (!pLevel) return [];
            out.push({ caption: text, ariaLevel: level, index: index++ });
          }
          continue;
        }
        if (level > 0 && level <= pLevel) break;
        out.push({ caption: text, ariaLevel: level, index: index++ });
      }
      return out;
    }, packageName);
  },

  /**
   * True when child caption is visible under an expanded parent in the RE tree.
   * Search hits alone are not enough — requires parent then child in tree order
   * with child aria-level deeper than parent.
   * @param {string} childName
   * @param {string} parentName
   * @param {{ expandParent?: boolean }} [opts] expandParent:false after Collapse All
   */
  async isTreeNodeUnderParent(childName, parentName, opts = {}) {
    if (opts.expandParent !== false) {
      await this.expandTreeNode(parentName).catch(() => {});
    }
    if (!(await this.isTreeNodeVisible(parentName))) return false;
    if (!(await this.isTreeNodeVisible(childName))) return false;

    const tree = new TreeNavigator(this.page);
    const parentLabel = tree.nodeByName(parentName);
    const childLabel = tree.nodeByName(childName);
    const pEl = (await parentLabel.byCell.isVisible().catch(() => false))
      ? parentLabel.byCell
      : parentLabel.bySpan;
    const cEl = (await childLabel.byCell.isVisible().catch(() => false))
      ? childLabel.byCell
      : childLabel.bySpan;
    const pRow = pEl.locator('xpath=ancestor::*[@role="row"][1]');
    const cRow = cEl.locator('xpath=ancestor::*[@role="row"][1]');
    const pLevel = Number(
      (await pRow.getAttribute('aria-level').catch(() => null)) || 0,
    );
    const cLevel = Number(
      (await cRow.getAttribute('aria-level').catch(() => null)) || 0,
    );
    if (pLevel > 0 && cLevel > 0 && cLevel <= pLevel) return false;

    const [pIdx, cIdx] = await this.getCaptionOrderIndexes([
      parentName,
      childName,
    ]);
    return pIdx >= 0 && cIdx > pIdx;
  },

  /**
   * Open right-rail Non-Trace Links panel (Children / parent-child membership).
   * Must not click Share / Permalink (detail toolbar) — those are different.
   */
  async openNonTraceLinksPanel() {
    const panelTitle = this.page
      .getByText(/Non-Trace Links/i)
      .filter({ visible: true })
      .first();
    if (await panelTitle.isVisible().catch(() => false)) return;

    const tipOf = async (btn) => {
      const raw =
        (await btn.getAttribute('data-qtip').catch(() => null)) ||
        (await btn.getAttribute('title').catch(() => null)) ||
        (await btn.getAttribute('aria-label').catch(() => null)) ||
        '';
      return String(raw)
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    };
    const isShareish = (tip) =>
      /share|permalink|export|print|reqif|report/i.test(tip);
    const isLinksTool = (tip) =>
      /non-trace/.test(tip) ||
      (/^links?$/.test(tip) && !isShareish(tip)) ||
      (/non[\s-]?trace[\s-]?links/.test(tip) && !isShareish(tip));

    const scopes = [
      this.page.locator(
        '.x-region-east .x-btn, .x-docked-east .x-btn, .x-docked-right .x-btn, .x-toolbar-vertical .x-btn',
      ),
      this.page.locator('.x-btn[data-qtip], a.x-btn[data-qtip], .x-btn[title]'),
    ];

    let clicked = false;
    for (const scope of scopes) {
      const btns = scope.filter({ visible: true });
      const n = await btns.count();
      for (let pass = 0; pass < 2 && !clicked; pass++) {
        for (let i = 0; i < n; i++) {
          const b = btns.nth(i);
          const tip = await tipOf(b);
          if (!tip || isShareish(tip)) continue;
          if (pass === 0 && !/non-trace/.test(tip)) continue;
          if (pass === 1 && !isLinksTool(tip) && !/link/.test(tip)) continue;
          await b.click({ force: true });
          clicked = true;
          break;
        }
      }
      if (clicked) break;
    }

    if (!clicked) {
      throw new Error(
        'Could not find right-rail Non-Trace Links control (avoided Share/Permalink)',
      );
    }

    await panelTitle.waitFor({ state: 'visible', timeout: 15000 });
    await settleBusy(this.page, 3000);
  },

  /**
   * Captions listed under Non-Trace Links → Children for the selected record/package.
   * @returns {Promise<string[]>}
   */
  async getNonTraceChildrenCaptions() {
    await this.openNonTraceLinksPanel();
    const panel = this.page
      .locator('.x-panel, .x-window, [class*="link"]')
      .filter({ visible: true })
      .filter({ hasText: /Non-Trace Links/i })
      .last();
    const childrenHeader = panel
      .getByText(/^Children$/i)
      .filter({ visible: true })
      .first()
      .or(this.page.getByText(/^Children$/i).filter({ visible: true }).first());
    await childrenHeader
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(() => {});

    const rows = panel
      .locator(
        '.x-grid-cell-inner, .x-grid-item, .x-tree-node-text, a, .x-component',
      )
      .filter({ visible: true });
    const texts = await rows.allInnerTexts().catch(() => []);
    const cleaned = (texts || [])
      .map((t) => String(t).replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .filter((t) => !/^children$/i.test(t))
      .filter((t) => !/^non-trace links$/i.test(t))
      .filter((t) => !/^parents$/i.test(t))
      .filter((t) => t.length > 1);
    return [...new Set(cleaned)];
  },

  /**
   * True when childCaption appears in Non-Trace Links Children of the selected node.
   * @param {string} childCaption
   */
  async isChildInNonTraceLinks(childCaption) {
    const want = String(childCaption || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    const kids = await this.getNonTraceChildrenCaptions();
    return kids.some((k) => {
      const got = k.toLowerCase();
      const base = got.replace(/\s*\[[^\]]+\]\s*$/, '').trim();
      return (
        got === want ||
        base === want ||
        got.includes(want) ||
        want.includes(base)
      );
    });
  },
};
