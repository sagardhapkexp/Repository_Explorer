# Full Coverage Plan — Toolbar Actions by node (in-scope left)

**Scope:** Finish the **60** in-scope left TCs from Toolbar Actions by node (42 Partial + 18 Not Covered).  
**Out of scope:** All role/privilege TCs — do not implement (see [Coverage_Blueprint.md](Coverage_Blueprint.md) §5.1 / §6.1).  
**Park:** TC-210124 (product “Not yet Implemented”) — do not fake.

Parent blueprint: [Coverage_Blueprint.md](Coverage_Blueprint.md). Per-TC map: [RE_Actions_InfoScreen_TC_Map.json](RE_Actions_InfoScreen_TC_Map.json).

---

## Wave 0 — Assert-only promote (do this first)

**Goal:** Promote Partial → Covered with **existing helpers + outcome asserts**, no major new wizards.

**In this wave (13 TCs):**

| TC ID | Assert to add (minimum proof) | Reuse |
|-------|-------------------------------|--------|
| TC-210094 | Package visible under project after create | `createSingleRecordPackage` |
| TC-278393 | Same (Sysadmin New Package) | same |
| TC-278402 | Project Group visible after create | `createProjectGroup` |
| TC-278401 | Component / Catalog project visible after create | `createComponentProject` |
| TC-210084 | New Project visible after create | `createProject` |
| TC-210087 | Child project visible under parent after create | `createProject` after select parent |
| TC-210291 | Project New menu shows expected sysadmin options | `verifyNewMenuOptions` / Info Screen expected New list |
| TC-278391 | OneView visible **and** above System Packages | `createOneViewDocument` + tree order |
| TC-278392 | Folder visible **and** above System Packages | `createNewFolder` + tree order |
| TC-278399 | System Folder visible **and** above System Packages | folder/system-folder create + tree order |
| TC-278395 | OneView by Sysadmin — node visible (placement with 278391 if same create) | `createOneViewDocument` |
| TC-278874 | Group visible under package after New Group | `createGroupUnderPackage` |
| TC-210307 | Detail Editor visible on a **created** record under package (not only Ideas) | create package+record + `isDetailEditorVisible` |

**Out of Wave 0 (need finish-flow or new UI — later waves):** Clone, Move confirm, Reuse wizards, Edit/Rename/Delete Project, Branch/Baseline/Publish, More-menu outcomes, Quick Add, etc.

### Wave 0 implementation steps

1. Browser-spot-check one create of each type (package, folder, OneView, project group, component, group) on disposable names.
2. Add focused spec(s), preferred file: `tests/repository-explorer/toolbar-create-outcomes.spec.js` (or split if too long), using fixtures/`createReSession` like other RE specs.
3. Each test title: `TC-xxxxxx: …` and assert tree visibility / order / Detail Editor as in the table.
4. Run: `npx playwright test toolbar-create-outcomes --project=repository-explorer --headed`
5. On green only: set those 13 rows in `RE_Actions_InfoScreen_TC_Map.json` to `Covered` / `covered_pct: 100` / update `gap`.
6. Refresh [Coverage_Blueprint.md](Coverage_Blueprint.md) §6 counts (Covered 9→22, Partial 42→29 for Toolbar in-scope).

**Expected Toolbar in-scope after Wave 0:** Covered **22**, Partial **29**, Not Covered **18** (plus 10 OOS unchanged).

---

## 0. Rules for every TC (do these every time)

1. **Browser-first:** Open TopTeam as sysadmin → Repository Explorer → perform the TC steps once by hand on disposable data. Record exact button/menu labels and the observable result.
2. **Do not** put feature logic in `shared/` or `pages/common/`.
3. **Reuse first:** Search `RepositoryExpPage.js`, `wizardCreates.js`, `helpers/repository-explorer/**` before adding methods.
4. **Unique disposable names:** timestamp / `uniqueName` — never delete shared Kitchen Sink system data unless the TC requires it and cleanup is safe.
5. **Prove outcome, not click:** After the action, re-read UI (tree caption, dialog title, banner, grid) and assert the TC expected result.
6. **Spec:** Prefer a focused `tests/repository-explorer/*.spec.js` (or extend an existing right-click/wizard/info-screen file). Title must include `TC-xxxxxx` and what is proven.
7. **Promote map only after green:** Update `RE_Actions_InfoScreen_TC_Map.json` → `coverage: "Covered"`, clear/fill `gap`, set `covered_pct: 100`, then refresh counts in `Coverage_Blueprint.md` §6.
8. **Run:** Narrowest test first (`npx playwright test <file> --project=repository-explorer --headed`), then related suite if shared helpers changed.

### Shared code map (start here)

| Need | Existing entry point |
|------|----------------------|
| Session / RE ready | `auth.setup` + fixtures, or `createReSession` |
| Create Project | `RepositoryExpPage#createProject` → `wizardCreates.createProject` |
| Create Project Group | `createProjectGroup` |
| Create Component Project | `createComponentProject` |
| Create Package | `createSingleRecordPackage` / `createMultipleRecordPackage` |
| Create Folder / OneView / Group | `createNewFolder`, `createOneViewDocument`, `createGroupUnderPackage` |
| New menu labels | `verifyNewMenuOptions` / `new-menu.spec.js` / Info Screen JSON |
| CanCreate PIT filter helper | `RepositoryExpPage#_verifyNewMenuRecordTypes` (wire to a real spec) |
| More menu click | `runMoreMenuAction` |
| Right-click actions | `helpers/repository-explorer/rightClick/*` |
| Configure Package | `rightClick/configure.js` + `right-click-package-configure.spec.js` |
| Delete package outcome | already Covered pattern in search-arrange delete test |
| Lock / Check-in | `lockUnlock.js`, `checkInOut.js` (patterns for outcome asserts) |
| Tree order / visibility | `rightClick/treeOrder.js`, `selectNodeByName`, `isTreeNodeVisible` |
| Info Panel vs Detail Editor | `info-panel-vs-detail-editor.spec.js` |

---

## 1. Partial (42) — exact steps to reach Covered

### Wave A — Promote create happy paths (quick wins)

#### TC-210094 / TC-278393 — New Package (Sysadmin)

1. Explore: Project node → New → Package → finish with unique name → node under project.
2. Reuse: `createSingleRecordPackage` (already used in wizards / right-click setup).
3. Spec: focused test `TC-210094 / TC-278393: create package appears under project`.
4. Assert: package caption **visible** under project after create (and after Refresh if needed).
5. Map: mark both Covered; gap = sysadmin happy path only (roles OOS).

#### TC-278402 — New Project Group

1. Explore: Project → New → Project Group → finish → group visible.
2. Reuse: `createProjectGroup`.
3. Assert: Project Group node visible in tree with created name.
4. Spec title includes TC-278402; promote Covered.

#### TC-278401 — Component / Catalog Project

1. Explore: New → Component / Catalog Project → finish wizard.
2. Reuse: `createComponentProject`.
3. Assert: component project node visible.
4. Leave Publish to TC-278408; promote create Covered when node proven.

#### TC-210084 / TC-210087 — New Project / child project

1. Explore: create root project; create child under selected project (exact New path from UI).
2. Reuse: `createProject` (e2e already uses it). For child: select parent project first, then create with child semantics as product requires.
3. Assert: new project caption in tree; for 210087 parent/child relationship visible.
4. Use disposable project names; cleanup only if safe (or leave unique orphans documented).
5. Promote Covered for sysadmin path only.

#### TC-210291 — Project New dropdown options

1. Explore: Project selected → open New → list all visible items.
2. Reuse: Info Screen / `verifyNewMenuOptions` / `infoScreenExpectedMenus.json` project New list.
3. Spec: assert expected sysadmin New labels (Package, OneView, Folder, Clone Project, Project, Component, Project Group, … per current product).
4. Promote Covered when list matches TC expected for sysadmin.

#### TC-278391 / TC-278392 / TC-278399 / TC-278395 — Create + placement above System Packages

1. Explore: create OneView / Folder / System Folder / OneView under project; note order vs Ideas (or System Packages).
2. Reuse: matching `create*` methods.
3. Assert: `getVisibleCaptions` / document order — new node appears **above** System Packages (use `treeOrder` helpers).
4. One spec (or parameterized) covering 278391, 278392, 278399, 278395 placement.
5. Promote each when placement assert is green.

#### TC-278874 — New Group under package

1. Explore: select package → New → Group → OK with unique name.
2. Reuse: `createGroupUnderPackage`.
3. Assert: group visible under that package; optionally New menu contains Group.
4. Promote Covered.

---

### Wave B — Configure / Edit / Delete / Rename outcomes

#### TC-210091 — Configure Project

1. Explore: Project → Configure Project → change a safe field (e.g. description) → save → reopen and re-read.
2. Add page methods if missing: open Configure Project, fill field, save, reopen.
3. Assert: changed value **persists** on reopen (not merely dialog opened).
4. Spec + Covered.

#### TC-210114 — Configure Package (full)

1. Explore: configured vs unconfigured package (OV rules if TC requires).
2. Reuse: `openConfigurePackage` / rename flow in `right-click-package-configure.spec.js`.
3. Extend asserts: after configure, expected actions visible (New / Configure Package / Edit / More per TC); if TC requires unconfigured OV cannot configure — add that negative on disposable OV package.
4. Promote Covered only when those expected results are asserted.

#### TC-278877 / TC-210301 — Edit Package / Edit Group

1. Explore: Edit → change name or field → save → tree/Detail Editor shows new value.
2. Helper: open Edit from Info Panel, save, re-select node.
3. Assert: edited identity visible after re-read.
4. Promote Covered.

#### TC-210300 — Delete Group

1. Explore: create disposable group → More → Delete → confirm → gone.
2. Mirror package delete pattern in `right-click-package-search-arrange.spec.js`.
3. Assert: group caption **not** in tree.
4. Promote Covered.

#### TC-278802 — Rename Project / Group

1. Explore: More → Rename → new unique name → confirm.
2. Assert: old name gone; new name selected/visible.
3. Prefer rename **group** or disposable project — avoid renaming shared Kitchen Sink project.
4. Promote Covered.

#### TC-210092 — Delete Project

1. Explore: create disposable project → More → Delete → confirm.
2. Assert: project gone from switch-project list / tree.
3. Hard-fail if delete blocked; do not delete shared projects.
4. Promote Covered only with disposable project.

#### TC-210307 — Detail Editor on focused record

1. Explore: create package + record (or User Story) → select record → Detail Editor field area visible.
2. Reuse: `infoPanelVsDetailEditor` / `isDetailEditorVisible`.
3. Assert on **created** record under package (not only Ideas).
4. Promote Covered.

---

### Wave C — Clone / Move / Bulk / Reuse

#### TC-210090 — Clone Project

1. Explore: New → Clone Project → complete wizard with unique name → finish.
2. Today: open/dismiss only — replace with full finish.
3. Assert: cloned project visible in tree/list.
4. Promote Covered.

#### TC-278879 — Move package to another Project

1. Explore: More/Move To another Project → pick disposable target → confirm (not Cancel).
2. Today: cancel-only — add confirm path on disposable package + target project.
3. Assert: package under **target** project after move; absent under source.
4. Promote Covered.

#### TC-278876 — Bulk Add

1. Explore: package → New/Bulk Add → complete minimal bulk create → records appear.
2. Add helper for Bulk Add dialog fields observed in browser.
3. Assert: at least one created child visible under package.
4. Promote Covered.

#### TC-210122 / TC-210313 / TC-278403 — Reuse

1. Explore each TC path: Reuse records / reuse package with contents from another project.
2. Complete wizard to a disposable destination; do not stop at button visible.
3. Assert: reused node(s) visible under destination with expected identity.
4. Shared helper OK if steps match; three specs or one parameterized by TC id.
5. Promote each Covered when its expected result is proven.

#### TC-210110 / TC-210284 — CanCreate=true New filter

1. Explore: package New list vs known CanCreate flags (from product/TC).
2. Wire `_verifyNewMenuRecordTypes` into a dedicated spec with expected allow-list.
3. Assert: only allowed types present; forbidden types absent.
4. Promote Covered.

---

### Wave D — Branch / Baseline / Publish / Recycle / Reorganize / Manager

For each: explore once → implement open + complete (or open + verify target UI) → assert product result → Covered.

| TC | Steps |
|----|--------|
| **TC-278404** Create Branch | Project → Branch → Create Branch → finish dialog → assert branch created UI/tree evidence from TC |
| **TC-278405** Create Baseline | Baselines → Create → finish → baseline exists in list |
| **TC-278406** Compare Baselines | Baselines → Compare → select two → assert compare UI opened with expected markers |
| **TC-278407** Baseline List | Baselines → Open Baseline List → assert list dialog/grid visible |
| **TC-278408** Publish | Select Component Project → Publish → confirm → assert published state/message per TC |
| **TC-278473** Reorganize Projects | More → Reorganize Projects → assert reorganize UI; perform one safe reorder if TC requires persistence |
| **TC-278803** Recycle Bin | More → Recycle Bin → assert Recycle Bin UI opened |
| **TC-278804** Reuse Records Manager | More → exact label **Reuse Records Manager** (fix cluster mismatch) → assert manager UI opened |

---

### Wave E — More-menu actions (label → outcome)

Shared pattern for **TC-278880, 278926, 278927, 278928, 278929, 278930**:

1. Explore on disposable package: More → action → complete or assert the dialog that proves “user is able to…”.
2. Helper: `runMoreMenuAction('<exact label>')` then TC-specific finish/assert.
3. Minimum Covered bar (pick what TC expected result requires):
   - **Promote to Library** — dialog/success + evidence library state or confirmation.
   - **Add to Collection** — collection dialog opens and confirm/add succeeds or dialog proves capability.
   - **Tag** — tag UI accepts tag and saves.
   - **Change Record Type** — type change completes or confirmation proves flow.
   - **Follow** — follow state toggles / confirmation.
   - **Derive Artifacts** — derive wizard opens and reaches a verifiable step/finish.
4. Do not mark Covered on “menu contains label” alone.
5. Prefer disposable package; cleanup tags/follows if they pollute shared data.

---

## 2. Not Covered (18) — exact steps to implement

### Park

| TC | Action |
|----|--------|
| **TC-210124** | Leave Not Covered / document “product Not yet Implemented”. No automation until product ships. |

### Quick Add cluster — TC-210297, 210304, 210311, 210312

1. Explore: which nodes show Quick Add; User Story & Requirement only; flag ETP_SYS_FLAG7 behavior.
2. Add locators on Info Panel for Quick Add control (do not guess CSS — inspect live).
3. Helpers: `isQuickAddVisible()`, `clickQuickAdd()`, create via Quick Add if TC requires.
4. Specs:
   - 210297 / 210304 — visible on allowed package/record.
   - 210312 — visible for US & Requirement; absent for a type that must not have it.
   - 210311 — with/without flag condition (may need known fixture node; if flag cannot be toggled safely, document blocker).
5. Assert visibility / absence; if TC says “able to add”, complete one Quick Add create and assert child exists.

### Package Structure New — TC-210286, 210310

1. Explore: apply Package Structure to a section; open New; note restricted options.
2. Need disposable package with structure applied (or known test package).
3. Assert: New menu options match structure-allowed types only.
4. Promote Covered when both TCs’ expected lists are asserted.

### System Folder — TC-210293, 210294, 210295

1. Explore: System Folder focus → available actions; Edit; Delete (use **disposable** System Folder if product allows create via 278399 path — never delete shared Ideas).
2. Fixture: create System Folder via existing create path, then:
   - 210293 — assert action availability set.
   - 210294 — Edit → persist change.
   - 210295 — Delete → gone.
3. If product forbids delete of System Folder type, assert blocked message and document as Covered for “cannot delete” only if that is the expected result.

### Clone Package — TC-210115

1. Explore: Clone Package path (New or More).
2. Finish clone with unique name.
3. Assert: clone visible under expected parent.
4. Covered.

### Reuse negatives / Group reuse — TC-210123, 210302

1. **210123:** create empty disposable package → assert Reuse **not** visible.
2. **210302:** select Group → Reuse Records → complete → records under group.
3. Covered each separately.

### New Template — TC-210287

1. Explore: which record types show New Template.
2. Assert visibility for types that have templates; absence otherwise (per TC).
3. Covered.

### Boundary create — TC-210292

1. Explore: max name length / invalid chars / empty name for Package, Folder, OneView.
2. Assert: validation messages; invalid create does **not** add node; valid boundary still creates if TC says so.
3. Covered.

### New Text — TC-278875

1. Explore: Package → New → Text → save.
2. Assert: Text record visible under package.
3. Add wizard helper if missing; Covered.

### Group dialog caption — TC-518765

1. Explore: New Group dialog — header caption + name field hint text (exact strings from UI).
2. Assert: header and hint match TC expected (modified Name caption).
3. Covered (presence of correct strings is the outcome).

### Generic New Drop down — TC-210308

1. Re-read TC expected result in source doc; map to Project vs Package New.
2. If duplicate of 210291 / package New — merge assert into existing spec and mark Covered with evidence note.
3. If distinct — add the missing assert only.

---

## 3. Execution checklist per TC (copy/paste)

```text
[ ] Browser-explored this TC on disposable data
[ ] Exact menus/labels/dialogs written down
[ ] Reused existing page/helper or added minimal method in pages/repository-explorer or helpers/repository-explorer
[ ] Spec named with TC-id + proven outcome
[ ] Assert re-reads product result (not click-only)
[ ] Focused Playwright test passed
[ ] RE_Actions_InfoScreen_TC_Map.json → Covered / gap updated
[ ] Coverage_Blueprint.md §6 counts refreshed if batch done
[ ] No role/privilege variant added
```

---

## 4. Suggested build order (same as blueprint §6.5)

| Order | TCs | Goal |
|------:|-----|------|
| 1 | 210094, 278393, 278402, 210291, 278391, 278392, 278399, 278395, 278874, 278401, 210084, 210087 | Partial → Covered creates |
| 2 | 210300, 278877, 210301, 278802, 210091, 210114, 210307, 210092 | Edit/Delete/Configure/Rename/Detail Editor |
| 3 | 210090, 278879, 278876, 210122, 210313, 278403, 210110, 210284 | Clone/Move/Bulk/Reuse/CanCreate |
| 4 | 278404–278408, 278473, 278803, 278804 | Branch/Baseline/Publish/Recycle/Reorganize/Manager |
| 5 | 278880, 278926–278930 | More-menu outcomes |
| 6 | Quick Add, Structure, System Folder, 210115, 210123, 210302, 210287, 210292, 278875, 518765, 210308 | Not Covered block |
| — | 210124 | Park |

---

## 5. Done when

- All **60** in-scope left Toolbar Actions TCs are **Covered** or explicitly **Parked** (210124 only).
- Role/privilege TCs remain out of scope and are not reopened.
- Map JSON + Coverage_Blueprint §6 scorecard match reality.
