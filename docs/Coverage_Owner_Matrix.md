# Coverage Owner Matrix

**Coverage blueprint (scope rules, scorecard, out-of-scope roles):** [Coverage_Blueprint.md](Coverage_Blueprint.md).

**How to read this:** Test case ID → Spec file (test title) → Helper → Page → Coverage mark.

| Mark | Meaning |
|------|---------|
| **Covered** | Spec asserts this TC’s expected result end-to-end |
| **Partial** | Related automation exists; expected result incomplete (e.g. menu presence only) |
| **Smoke** | Opens/dismisses UI or journey path — not primary TC ownership |

Do **not** double-count `e2e.spec.js` against focused specs. Deep RE Actions/Info Screen TC review: [RE_Partial_Coverage_Review.md](RE_Partial_Coverage_Review.md) and [RE_Actions_InfoScreen_Traceability_Coverage.md](RE_Actions_InfoScreen_Traceability_Coverage.md).

## Suite index (how to run)

| Area | Command |
|------|---------|
| All Repository Explorer | `npm run test:repository-explorer` |
| Right-click (all feature specs) | `npm run test:right-click` |
| Info Screen menus (TC-210080) | `npm run test:info-screen` |
| Menu negatives | `npx playwright test menu-negatives.spec.js --project=repository-explorer` |
| Wizards | `npm run test:wizards` |
| New menu | `npm run test:new-menu` |
| E2E journey smoke | `npm run test:e2e` |

## Repository Explorer — TC ownership

| TC ID | Spec file | Helper / owner | Page | Coverage |
|-------|-----------|----------------|------|----------|
| TC-210080 | `info-screen-menus.spec.js` | `infoScreenActions.js` + `infoScreenExpectedMenus.json` | `RepositoryExpPage` | Partial (menu/trigger presence) |
| TC-210305 | `info-panel-vs-detail-editor.spec.js` | `infoPanelVsDetailEditor.js` mixin | `RepositoryExpPage` | Covered (scoped) |
| TC-210296 | `menu-negatives.spec.js` | fixtures + page | `RepositoryExpPage` | Covered (negative) |
| TC-210289 / 210303 / 210299 | `menu-negatives.spec.js` | fixtures + page | `RepositoryExpPage` | Covered (negative) |
| TC-210422 / TC-281921 | `right-click-expand-collapse.spec.js` | inline search assert in spec | `RepositoryExpPage` | Covered (visibility) |
| TC-281872 | `right-click-expand-collapse.spec.js` / package scenario | `rightClick/configure.js` | `RepositoryExpPage` | Covered (hint) |
| TC-210117 | `right-click-lock-unlock.spec.js` | `lockUnlock.js` + `dispIdPrefs.js` | `RepositoryExpPage` | Covered (banner) |
| TC-210119 / TC-210488 | `right-click-lock-unlock.spec.js` | `lockUnlock.js` | `RepositoryExpPage` | Covered |
| TC-278878 | `right-click-check-in-out.spec.js` | `checkInOut.js` | `RepositoryExpPage` | Covered |

### Right-click feature specs (no single TC in title)

| Spec file | What it proves | Helper |
|-----------|----------------|--------|
| `right-click-expand-collapse.spec.js` | Expand To / Expand All / Collapse All | `rightClick/expandCollapse.js` |
| `right-click-package-configure.spec.js` | Refresh + Configure open/rename | `rightClick/configure.js` + `testData/packageScenario.js` |
| `right-click-package-move.spec.js` | Move Up/Down/To + drag | `rightClick/moveIndent.js` + packageScenario |
| `right-click-package-search-arrange.spec.js` | Search within, Arrange, Delete | `rightClick/searchArrange.js` |
| `right-click-disp-id.spec.js` | Show Disp.Id + Cached/On Demand search | `dispIdPrefs.js` |
| `right-click-indent.spec.js` | Indent Right/Left | `rightClick/moveIndent.js` + `testData/indentScenario.js` |

### Other specs

| Spec file | Role |
|-----------|------|
| `new-menu.spec.js` / `new-menu-execution.spec.js` | New menu labels / open-dismiss smoke |
| `complete-all-wizards.spec.js` | Finish package/folder creates |
| `e2e.spec.js` | Journey smoke (user create → project → US → trace) — **not** primary TC owner |
| `auth.setup.js` | Login once; storage state |

## File responsibility cheat sheet

| Need | Start here |
|------|------------|
| Login / project | `shared/helpers/loginAndSelectProject.js` |
| RE ready | `repositoryExplorerReady.js` |
| Serial session | `reSession.js` |
| Tree right-click | `helpers/repository-explorer/rightClick/*` (calls page directly — no action catalog) |
| Disp.Id / prefs | `dispIdPrefs.js` (not under rightClick) |
| Lock / Unlock | `lockUnlock.js` |
| Check In / Out | `checkInOut.js` |
| Info Screen menus | `infoScreenActions.js` + `infoScreenMenus.js` + JSON |
| Info Panel vs editor | `infoPanelVsDetailEditor.js` (mixin on `RepositoryExpPage.mixins`) |

## Honest status line

Many Actions/Info Screen TCs remain **Partial** in the bulk map. Use this matrix for **ownership**; use the Partial review docs for promoting Partial → Covered.
