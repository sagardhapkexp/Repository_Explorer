/**
 * Document-order helpers for Expand To / Expand All proofs.
 *
 * ChangeId : 2026-12-13-02-40-00
 * Changed Dt : 13-12-2026
 * Changed by : ShubhamB
 * Project Name : TopTeam-Automation Repository Explorer
 * Changes log : Pairwise caption document-order assert for buffered tree
 *  - Shorter poll ceilings; skip re-scroll when caption already in DOM
 *  - Lazy subtree snapshot only on assert failure (no happy-path scan)
 *  - expectCaptionInDom: one scroll then poll presence (no scroll-every-tick)
 *  - expectCaptionNotInDom: optional underAncestor scopes absence to a subtree
 * Reviewer : SourabhR
 * Status : Pending
 * Review Dt :
 */
const { expect } = require('@playwright/test');

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} packageName
 * @param {string} baseMessage
 * @param {unknown} err
 */
async function rethrowWithSubtreeSnapshot(repo, packageName, baseMessage, err) {
  const snap = await repo.getSubtreeDepthSnapshot(packageName).catch(() => []);
  const detail = err && err.message ? String(err.message) : String(err);
  throw new Error(`${baseMessage} Snapshot=${JSON.stringify(snap)}\n${detail}`);
}

/**
 * Strictly increasing tree document order (consecutive pairs; buffered-safe).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string[]} captions
 * @param {string} packageName
 */
async function assertCaptionsInDocumentOrder(repo, captions, packageName) {
  for (const name of captions) {
    if (await repo.isTreeCaptionInDom(name)) continue;
    expect(
      await repo.scrollTreeUntilCaption(name, 10000),
      `Expected "${name}" renderable before document-order assert`,
    ).toBe(true);
  }

  for (let i = 0; i < captions.length - 1; i++) {
    const upper = captions[i];
    const lower = captions[i + 1];
    if (!(await repo.isTreeCaptionInDom(upper))) {
      await repo.scrollTreeUntilCaption(upper, 8000);
    }
    if (!(await repo.isTreeCaptionInDom(lower))) {
      await repo.scrollTreeUntilCaption(lower, 8000);
    }
    const [uIdx, lIdx] = await repo.getCaptionOrderIndexes([upper, lower]);
    const ok = uIdx >= 0 && lIdx > uIdx;
    if (ok) continue;
    const base = `Expected "${upper}" before "${lower}" (indexes=${uIdx},${lIdx}). Chain=${JSON.stringify(captions)}.`;
    const snap = await repo.getSubtreeDepthSnapshot(packageName).catch(() => []);
    throw new Error(`${base} Snapshot=${JSON.stringify(snap)}`);
  }
}

/**
 * Ensure caption is in DOM (one bounded scroll if needed, then poll presence).
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} name
 * @param {string} packageName
 * @param {string} levelLabel
 */
async function expectCaptionInDom(repo, name, packageName, levelLabel) {
  if (await repo.isTreeCaptionInDom(name)) return;

  await repo.scrollTreeUntilCaption(name, 6000);

  const base = `After Expand To ${levelLabel}: expected "${name}" in tree DOM.`;
  try {
    await expect
      .poll(async () => repo.isTreeCaptionInDom(name), {
        timeout: 8000,
        message: base,
      })
      .toBe(true);
  } catch (err) {
    await rethrowWithSubtreeSnapshot(repo, packageName, base, err);
  }
}

/**
 * @param {import('../../../pages/repository-explorer/RepositoryExpPage').RepositoryExpPage} repo
 * @param {string} name
 * @param {string} packageName
 * @param {string} levelLabel
 * @param {{ underAncestor?: string }} [opts] when set, only require absence under that ancestor
 */
async function expectCaptionNotInDom(
  repo,
  name,
  packageName,
  levelLabel,
  opts = {},
) {
  const ancestor = opts.underAncestor;
  const base = ancestor
    ? `After Expand To ${levelLabel}: expected "${name}" NOT under "${ancestor}".`
    : `After Expand To ${levelLabel}: expected "${name}" NOT in tree DOM.`;
  try {
    await expect
      .poll(
        async () => {
          if (ancestor) {
            const snap = await repo
              .getSubtreeDepthSnapshot(ancestor)
              .catch(() => []);
            const norm = (s) =>
              String(s || '')
                .toLowerCase()
                .replace(/\s*\[[^\]]+\]\s*$/, '')
                .trim();
            const want = norm(name);
            return !snap.some(
              (row) =>
                norm(row.caption) === want ||
                norm(row.caption).includes(want),
            );
          }
          return !(await repo.isTreeCaptionInDom(name));
        },
        {
          timeout: 8000,
          message: base,
        },
      )
      .toBe(true);
  } catch (err) {
    await rethrowWithSubtreeSnapshot(repo, ancestor || packageName, base, err);
  }
}

module.exports = {
  assertCaptionsInDocumentOrder,
  expectCaptionInDom,
  expectCaptionNotInDom,
};
