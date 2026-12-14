/**
 * Shared Repository Explorer tree selection policy.
 * Used by right-click helpers, testData fixtures, lock/CIO, and Info Screen setup.
 *
 * ChangeId : 2026-12-13-14-20-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Moved selectNode out of rightClick/ so fixtures do not import rightClick path
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */

/**
 * Select a tree node (scroll when needed). Search off by default.
 * @param {import('../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} nodeName
 * @param {{ allowSearch?: boolean, parentName?: string }} [opts]
 */
async function selectNode(repo, nodeName, opts = {}) {
  const allowSearch = opts.allowSearch === true;
  if (await repo.isTreeNodeVisible(nodeName)) {
    await repo.selectNodeByName(nodeName, 8000, { waitForEditor: false });
    return;
  }
  if (!allowSearch) {
    const rendered = await repo.scrollTreeUntilCaption(nodeName, 20000);
    if (!rendered && !(await repo.isTreeNodeVisible(nodeName))) {
      throw new Error(
        `Cannot select "${nodeName}" — not in tree DOM (search forbidden)`,
      );
    }
    await repo.selectNodeByName(nodeName, 8000, { waitForEditor: false });
    return;
  }
  await repo.selectNodeViaSearch(nodeName, {
    waitForEditor: false,
    parentName: opts.parentName,
  });
}

module.exports = { selectNode };
