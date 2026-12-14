# TopTeam Automation — Coverage Blueprint

Living blueprint for coverage status, scope rules, and how this suite is designed.
Use this document for manager demos, progress reporting, and deciding what to automate next.

**Related files**

- Per-TC rows: [RE_Actions_InfoScreen_TC_Map.json](RE_Actions_InfoScreen_TC_Map.json)
- Spec ownership: [Coverage_Owner_Matrix.md](Coverage_Owner_Matrix.md)
- Partial → Covered checklist: [RE_Partial_Coverage_Review.md](RE_Partial_Coverage_Review.md)
- Run commands: [Command_Cheatsheet.md](Command_Cheatsheet.md)

---

## 1. What this project is

**TopTeam Automation** is one Playwright UI test repository that automates two TopTeam areas:

1. **Repository Explorer (RE)** — tree, menus, right-click, wizards, Info Screen, check-in/out, etc.
2. **Configure Link Type Fields** — Admin editor for defining fields, list values, and allocate/remove rules.

It does **not** call TopTeam backend APIs for these scenarios. It drives the real web UI in a browser the same way a user would, then asserts a **product outcome** (e.g. child still visible after Check In), not just that a click happened.

**Stack:** JavaScript + Playwright + dotenv. Config lives in `.env` (never committed).

---

## 2. Design principles

| Principle | What it means in practice |
|-----------|---------------------------|
| Page Object Model | Locators and clicks live in `pages/`; specs stay as “do X, prove Y”. |
| Shared vs feature-specific | Login/project select are shared; RE tree logic stays under RE folders only. |
| Login once where it helps | RE saves browser session after one login; Link Type logs in fresh each run. |
| Disposable unique data | Tests create uniquely named packages/fields so they do not corrupt Kitchen Sink shared data. |
| Prove outcomes | Assertions check persistence, visibility, blocked delete, etc. — not “button clicked”. |
| Keep architecture small | No second action engine or heavy framework layers — helpers call page objects directly. |
| Stable ExtJS runs | `workers: 1` (serial) so Ext masks/dialogs do not race across parallel browsers. |

> We log in once for Repository Explorer, open the real UI through page objects, put multi-step flows in small helpers, use unique disposable data, and assert real product results.

**Rule:** Changing `shared/` or `pages/common/` requires re-running **both** suites.

---

## 3. Folder layout

```text
TopTeam-Automation/
  shared/                    # env, login helper, timeouts, Ext helpers (BOTH suites)
  pages/common/              # Login, Project Select, Side Panel, My Account (BOTH)
  pages/repository-explorer/ # RE page objects (tree, menus, wizards)
  pages/link-type/           # Link Type editor page objects
  pages/admin/               # Admin pages used by RE e2e journey
  helpers/repository-explorer/
  helpers/link-type/
  config/                    # RE testData.json (+ unique name stamping)
  tests/repository-explorer/
  tests/link-type/
  playwright.config.js       # projects, Chrome vs Chromium, auth dependency
  docs/                      # coverage blueprint, matrix, cheatsheet
```

---

## 4. How everything works end-to-end

### 4.1 Inputs → runner → UI → artifacts

```mermaid
flowchart LR
  env[".env + testData"] --> pw["Playwright projects"]
  pw --> reUI["TopTeam RE UI Chrome"]
  pw --> ltUI["Link Type UI Chromium"]
  pw --> art["HTML report / trace / screenshot / video"]
```

- **RE:** Google Chrome (`channel: 'chrome'`)
- **Link Type:** Playwright Chromium
- Trace / screenshot / video retained on failure
- HTML report via `npm run report`

### 4.2 Repository Explorer auth and ready path

```mermaid
flowchart TD
  setup["auth.setup.js once"] --> login["loginAndSelectProject"]
  login --> ready["ensureRepositoryExplorerReady"]
  ready --> state[".auth/repository-explorer.json"]
  state --> pathA["Focused specs: fixtures/test.js"]
  state --> pathB["Serial suites: createReSession"]
  pathA --> repo["RepositoryExpPage"]
  pathB --> repo
```

**Three bootstrap styles**

1. **RE focused specs** — saved `storageState` → fixture → `RepositoryExpPage`
2. **RE serial helper suites** — `createReSession` owns context + unique-data JSON
3. **Link Type** — fresh login via `openEditor` + `LINK_TYPE_*` env

### 4.3 Layer responsibilities (RE)

| Layer | Responsibility | Example |
|-------|----------------|---------|
| Spec | Scenario + expected result | “Check In keeps child; Cancel Checkout discards child” |
| Helper | Multi-step reusable workflow | `checkInOut.js`, `rightClick/expandCollapse.js` |
| Page object | Locators + single UI actions | `selectNodeByName`, `runRightClickAction` |
| Shared | Cross-suite login/env | `loginAndSelectProject`, `env.js` |

Right-click helpers call `RepositoryExpPage` directly — there is **no** separate action catalog.

---

## 5. Coverage blueprint (RE Actions / Info Screen)

### 5.1 Out of scope — do not verify again

**Role / privilege / non-sysadmin matrix TCs are out of scope** for this automation project.
Do not plan, implement, demo, or re-open them as coverage gaps.

| TC ID | Title (short) |
|-------|----------------|
| TC-210081 | Info Screen as **viewer** |
| TC-210082 | Info Screen as **external** user |
| TC-210083 | Info Screen as **team member** |
| TC-210007 | Display Option in Standard vs Authoring **edition** |
| TC-210085 | Create Root Project with specific **privilege** |
| TC-210086 | Create Project when user does **NOT** have privilege |
| TC-210088 | Create as **Project Manager** of selected project |
| TC-210089 | Project creation with **Low Power** user |
| TC-210118 | Lock/Unlock with **Low Power** user |
| TC-210288 | New dropdown based on **User Privileges** |
| TC-210309 | New Drop Down **as per privileges** |
| TC-278394 | New Package by **Non System admin** |
| TC-278396 | New OneView by **Non System admin** |
| TC-278400 | New System Folder by **Non System admin** |
| TC-281900 | Find within for **author** |
| TC-281901 | Find within for **collaborator** |
| TC-281902 | Find within for **viewer** |

**17 TCs** removed from the denominator. Sysadmin-only paths stay in scope.
Privilege-matrix “waivers” on Covered right-click TCs mean sysadmin only — not unfinished work.

### 5.2 Coverage marks

| Mark | Meaning |
|------|---------|
| **Covered** | Spec asserts this TC expected result end-to-end — **replace** that manual regression path |
| **Partial** | Related automation exists (often menu presence) — **reduce** manual; not fully done |
| **Not Covered** | No matching assert/helper — keep full manual until automated |
| **Out of scope** | Role/privilege TCs — never count as unfinished work |

### 5.3 In-scope scorecard (147 TCs)

Raw map has **164** rows; **report progress using in-scope only**.

| Mark | Count | % of 147 |
|------|------:|--------:|
| **Covered** | **26** | **17.7%** |
| **Partial** | **59** | **40.1%** |
| **Not Covered** | **62** | **42.2%** |
| **Out of scope (roles/privileges)** | **17** | — |
| Document total | 164 | 147 in scope + 17 out of scope |

**Progress line:** Fully implemented for replacement = **26 / 147 in-scope (~18%)**. Do not say “26 / 164”.

### 5.4 By feature area (full 164 map)

| Feature | Covered | Partial | Not Covered | Total |
|---------|--------:|--------:|------------:|------:|
| Toolbar Actions by node | 9 | 43 | 27 | 79 |
| Search in Repository | 2 | 8 | 19 | 29 |
| Search Action | 1 | 7 | 17 | 25 |
| Editing in Repository | 12 | 0 | 4 | 16 |
| Info Screen / Actions visibility | 1 | 1 | 4 | 6 |
| Preferences | 0 | 0 | 5 | 5 |
| Miscellaneous | 1 | 1 | 1 | 3 |
| Baseline Mode | 0 | 0 | 1 | 1 |

### 5.5 All 26 Covered TCs (replace manual)

| TC ID | What is proven |
|-------|----------------|
| TC-278878 | Check Out / Check In / Cancel Checkout on package |
| TC-210117 | Lock / Unlock section |
| TC-210119 | Locked package blocks create under it |
| TC-210488 | Locked folder blocks create under it |
| TC-210116 | Delete disposable package (gone from tree) |
| TC-210296 | No Configure on System Package |
| TC-210289 | No New Child on Package |
| TC-210303 | No New Child on Group |
| TC-210299 | Group action availability negatives (Quick Add / Reuse / New Child) |
| TC-210305 | Project/Project Group: no Detail Editor; Info Panel visible |
| TC-210422 | Search option available in RE |
| TC-281921 | Search component visible above hierarchy |
| TC-281872 | Search-within magnifier hint + Ctrl+Shift+F |
| TC-210426 | Refresh Child Records (agreed Covered) |
| TC-210485 | Drag-and-drop move |
| TC-210486 | Move Up/Down for single-record selection |
| TC-210487 | Indent Left/Right rules / outcomes |
| TC-210430 / 210481 | OneView right-click actions (sysadmin) |
| TC-210431 | System Package right-click |
| TC-210432 / 210483 | Package right-click |
| TC-210433 | Group right-click |
| TC-210434 / 210484 | Folder right-click |
| TC-210435 | Record right-click / move |

Also automated as working product paths (may still be Partial in the JSON for some create TCs): Expand/Collapse levels, Configure Package rename, Search within find-hit, Arrange A–Z, Disp.Id prefs, wizard creates, New menu labels. Do not inflate the Covered count beyond **26** without updating the TC map JSON.

### 5.6 Why Partial (59 in-scope)

- **Menu/trigger presence only** — label visible; wizard/outcome not executed (clone, rename project, Recycle Bin, Reorganize, baselines compare, Publish, …).
- **Happy-path create without placement variants** — package/folder/OneView/Project Group create exists; placement-above-System-Packages / CanCreate PIT filtering may still be thin.
- **Search thin** — name locate or soft label check; no ID/RefId/Disp.Id/mode/scope-chip/popup matrix.
- **TC-210080 Info Screen** — strong multi-node menu coverage (~90%) but Component Publish softExpected; System Folder waived as Folder.

Do **not** treat “missing privilege variant” as a Partial reason to fix.

### 5.7 In-scope Not Covered (~62) — why

#### Search / find-within matrix (~35)

Examples: TC-281922 Ctrl+F, TC-281875 Ctrl+Shift+F, search by Disp.Id/Id/Ref.Id, popup/auto-query/Enter, popup fields/menus, Advanced Search, 50-char / ignored-char messages, scope enable/disable, successive overwrite, clear on switch project, query modes, full-text setting variants, etc.

**Why:** no matching assert for that expected result (search helper is name-based / incomplete).

#### Preferences / display / explorer modes (~7)

TC-210006 / 008 / 009 / 010 Display Options; TC-464393 Show Formatted Title; TC-281890 scope clear on query-mode change; TC-210421 baseline-mode actions.

**Why:** no gear / preferences / baseline-mode helpers or specs.

#### Toolbar / Quick Add / bulk / structure (~8)

Quick Add TCs; package structure New dropdown; bulk edit multi-select rules.

**Why:** those controls are not in automated checks.

#### More-menu / reuse edge (~3)

TC-210302 Reuse under Group; TC-210123 Reuse hidden on empty package; TC-210124 product “Not yet Implemented”.

#### Create/delete/rename gaps (~2+)

TC-210115 clone package; TC-210287 New Template; project delete/rename outcomes still not executed (labels may be Partial).

#### Detail Editor depth (1)

TC-483449 OneView Package Properties sections — no field-level asserts.

#### Other / no evidence (~7)

Project-node right-click; Group dialog caption/hint; boundary create; New Text; System Folder focus/edit/delete; etc.

---

## 6. Target area — Toolbar Actions by node (79 TCs)

**Implementation steps for every left TC:** [FullCoveragePlan.md](FullCoveragePlan.md)

**Map total:** 79  
**Out of scope (roles/privileges):** 10 — ignore forever  
**In scope:** 69  
**Done (Covered):** 9  
**Left to finish:** **60** (42 Partial + 18 Not Covered)

| In-scope status | Count |
|-----------------|------:|
| Covered | 9 |
| Partial (left) | 42 |
| Not Covered (left) | 18 |
| **Left total** | **60** |

### 6.1 Out of scope in this feature (10) — do not work

| TC ID | Status in map | Title (short) |
|-------|---------------|---------------|
| TC-210085 | Partial | Create Root Project with privilege |
| TC-210086 | Not Covered | Create Project without privilege |
| TC-210088 | Not Covered | Project Manager create |
| TC-210089 | Not Covered | Low Power project creation |
| TC-210118 | Not Covered | Lock/Unlock Low Power User |
| TC-210288 | Not Covered | New dropdown by User Privileges |
| TC-210309 | Not Covered | New Drop Down as per privileges |
| TC-278394 | Not Covered | New Package Non System admin |
| TC-278396 | Not Covered | New OneView Non System admin |
| TC-278400 | Not Covered | New System Folder Non System admin |

### 6.2 Covered already (9) — replace manual

| TC ID | Proven |
|-------|--------|
| TC-278878 | Check Out / Check In / Cancel Checkout |
| TC-210117 | Lock / Unlock |
| TC-210119 | Locked package blocks create |
| TC-210488 | Locked folder blocks create |
| TC-210116 | Delete package |
| TC-210296 | No Configure on System Package |
| TC-210289 | No New Child on Package |
| TC-210303 | No New Child on Group |
| TC-210299 | Group negatives (Quick Add / Reuse / New Child) |

### 6.3 Left — Partial (42) — promote to Covered

| TC ID | % | What’s missing (gap) |
|-------|--:|----------------------|
| TC-210084 | 60 | Sysadmin New Project happy path exists; assert full create outcome cleanly |
| TC-210087 | 60 | Child project create outcome |
| TC-210090 | 55 | Clone Project — finish clone, assert new project (today: open/dismiss only) |
| TC-210091 | 50 | Configure Project — outcome beyond trigger visible |
| TC-210092 | 40 | Delete Project — execute delete outcome (not label only) |
| TC-210094 | 70 | New Package on Project — harden as Covered (happy path strong) |
| TC-210110 | 25 | New shows only CanCreate=true PITs — wire helper to a spec |
| TC-210114 | 45 | Configure Package — full expected action list / OV rules |
| TC-210122 | 30 | Reuse records — complete reuse wizard, not presence only |
| TC-210284 | 25 | New dropdown Can Create filter — wire helper to a spec |
| TC-210291 | 70 | Project New dropdown options — mark Covered when list assert is complete for sysadmin |
| TC-210300 | 35 | Delete Group — outcome (node gone) |
| TC-210301 | 50 | Edit Group — edit outcome |
| TC-210307 | 40 | Detail Editor on a generic created record (not only Ideas) |
| TC-210313 | 30 | Reuse records — same as 210122 |
| TC-278391 | 65 | OneView placed above System Packages |
| TC-278392 | 65 | Folder placed above System Packages |
| TC-278393 | 70 | New Package by Sysadmin — promote when happy path is enough |
| TC-278395 | 65 | New OneView by Sysadmin — promote / placement |
| TC-278399 | 65 | New System Folder by Sysadmin — placement |
| TC-278401 | 75 | Component / Catalog Project create (+ Publish separate) |
| TC-278402 | 80 | Project Group create — promote near Covered |
| TC-278403 | 30 | Reuse package with contents from another project |
| TC-278404 | 45 | Create Branch — execute, not menu label |
| TC-278405 | 45 | Create Baseline — execute |
| TC-278406 | 45 | Compare Baselines — execute |
| TC-278407 | 45 | Open Baseline List — verify UI |
| TC-278408 | 55 | Publish Component Project — outcome |
| TC-278473 | 40 | Reorganize Projects — outcome |
| TC-278802 | 40 | Rename Project/Group — outcome |
| TC-278803 | 40 | Recycle Bin — open/verify |
| TC-278804 | 25 | Reuse Records Manager — label match + outcome |
| TC-278874 | 55 | New Group under package — full menu matrix |
| TC-278876 | 30 | Bulk Add on package — outcome |
| TC-278877 | 50 | Edit Package — outcome |
| TC-278879 | 55 | Move to another Project — complete move (not cancel-only) |
| TC-278880 | 40 | Promote to Library — outcome |
| TC-278926 | 40 | Add to Collection — outcome |
| TC-278927 | 40 | Tag this record — outcome |
| TC-278928 | 40 | Change Record Type — outcome |
| TC-278929 | 40 | Follow — outcome |
| TC-278930 | 40 | Derive Artifacts — outcome |

### 6.4 Left — Not Covered (18) — build from scratch

| TC ID | What’s missing |
|-------|----------------|
| TC-210115 | Clone Package outcome |
| TC-210123 | Reuse hidden on empty package |
| TC-210124 | Reuse package under package — product title says Not yet Implemented; skip or park |
| TC-210286 | Package Structure limits New dropdown |
| TC-210287 | New Template action visibility |
| TC-210292 | Boundary conditions for Package/Folder/OneView create |
| TC-210293 | Actions when System Folder in focus |
| TC-210294 | Edit System Folder |
| TC-210295 | Delete System Folder |
| TC-210297 | Quick Add button |
| TC-210302 | Reuse Records under a Group |
| TC-210304 | Quick Add for Package |
| TC-210308 | New Drop down (generic — clarify TC intent) |
| TC-210310 | Package Structure New options |
| TC-210311 | Quick Add only when ETP_SYS_FLAG7… |
| TC-210312 | Quick Add only for User Story & Requirement |
| TC-278875 | New Text under package |
| TC-518765 | Create Group dialog caption + name-field hint |

### 6.5 Suggested attack order for this feature

1. **Quick wins (Partial → Covered):** TC-210094 / 278393 package create, TC-278402 Project Group, TC-210291 Project New list, placement TCs 278391/278392/278399.  
2. **Outcome upgrades:** Delete Group (210300), Edit Package/Group, Rename, Configure Project/Package.  
3. **Branch / Baseline / Publish / Recycle / Reorganize** — one outcome each.  
4. **Reuse / Bulk Add / More actions** (Collection, Tag, Follow, …) — outcome layer.  
5. **Not Covered block:** Quick Add cluster, System Folder, Clone Package, empty-package Reuse; park TC-210124 until product implements it.

---

## 7. Link Type (outside the 164 RE map)

| Automated (replace/reduce) | Still manual |
|----------------------------|--------------|
| Create all field types | Form layout / screen config |
| List Allowed Values persist | Audit log |
| Allocate include / remove | Dependent lists |
| TC-491617 delete blocked while allocated | Calculated DB integrity |
| TC-514972 system fields not offered | Many size/constraint TCs |
| TC-488485 caption lock / Usage Hint | Reuse system-list edge cases |

---

## 8. Manager / status one-pager

1. Document has **164** TCs; **17** role/privilege TCs are **out of scope**.
2. **In-scope = 147.** Fully Covered (replace manual) = **26 (~18%)**.
3. Partial (reduce manual) = **59 (~40%)**.
4. In-scope Not Covered = **62 (~42%)** — mainly search matrix, preferences, Quick Add/bulk, advanced More actions — **not** roles.
5. Separate Link Type suite: allocate/LOV/create-types automated; layout/audit still manual.
6. Next investment: search popup/scope matrix, preferences, promote Partial create/baseline from “label only” → outcome asserts. **Do not** invest in role storageStates.

---

## 9. Demo run sequence (optional)

```text
npm run test:repository-explorer:headed
npx playwright test right-click-check-in-out.spec.js --project=repository-explorer --headed
npm run test:link-type:slow
npm run report
```

More filters: [Command_Cheatsheet.md](Command_Cheatsheet.md).

---

## 10. How to update this blueprint

1. Change coverage only when a focused spec proves the TC expected result.
2. Update [RE_Actions_InfoScreen_TC_Map.json](RE_Actions_InfoScreen_TC_Map.json) `coverage` / `gap` for that TC.
3. Update [Coverage_Owner_Matrix.md](Coverage_Owner_Matrix.md) ownership row.
4. Refresh the counts in **section 5.3** of this file.
5. Never re-add out-of-scope role/privilege TCs to “Not Covered” work lists.
