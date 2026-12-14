# Partial → Fully Covered checklist

How to use this file: for each TC, do **every** step under **To become Covered**. When those asserts exist and the focused test passes, change coverage to **Covered** and treat the TC as passed for automation completeness.

| Field | Detail |
|---|---|
| Fully Covered today | 1 — TC-210114 |
| Partial (this list) | 66 |
| Rule | Covered = TC expected result proven end-to-end (not menu click alone) |

## Your overall comments

_Agree / disagree / prioritize here:_

> 
> 

---

## Info Screen / Actions visibility (1)

### TC-210080 — 90% — Verify that Info Screen is available for following nodes

- **What we have now:** contexts: project, project_group, component_project, package, folder, oneview_document, groups, system_package, defects, quality_assurance; tests/repository-explorer/info-screen-menus.spec.js; helpers/repository-explorer/infoScreenActions.js; pages/repository-explorer/RepositoryExpPage.js#createProjectGroup
- **Why still Partial:** Component Publish remains softExpected (tracked under Publish TC). System Folder waived (=Folder).
- **To become Covered (do all of these):**
  1. Tag every Info Screen New/More/Baselines/Share line from TC prose 1:1 against expected clusters (or document intentional softExpected)
  2. Harden Component Publish from softExpected to required assert (or drop softExpected with product evidence)
  3. Keep System Folder waived only if product confirms same as Folder; otherwise add system_folder context
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

## Miscellaneous (1)

### TC-210489 — 50% — To Verify that data should be sorted by display sequence & name

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Arrange Alphabetically orders Alpha before Zeta; helpers/repository-explorer/rightClick (arrangeAlphabetically|assertCaptionsInDocumentOrder)
- **Why still Partial:** Name sort under package only; display-sequence rules not fully asserted
- **To become Covered (do all of these):**
  1. Assert sort by display sequence where product applies it
  2. Assert name sort matches TC expected order rules (Arrange Alphabetically can support name part)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

## Search Action (8)

### TC-281895 — 60% — Verify context menu action find within in Artifacts Tree

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Search within hierarchy finds in-package child; helpers/repository-explorer/rightClick (searchWithinHierarchy); cluster:rightClickHorizontalTools
- **Why still Partial:** Artifacts Tree path only; scope chip / successive overwrite / query-mode not covered
- **To become Covered (do all of these):**
  1. Keep Search within find-hit on Artifacts Tree
  2. Assert scope chip / parent scope UI after Find within
  3. Assert clear + successive overwrite if TC expected result includes them
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281880 — 50% — Verify user should be able to clear search context using cross icon

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — clear after Search within then Ideas via same box; pages/repository-explorer/rightClickTreeOutcomes.js#clearTreeSearch; RepositoryExpPage#_clearTreeSearchBox + dismissInfoDialogIfPresent
- **Why still Partial:** Clear used as setup; dedicated cross-icon-only assert may still be thin
- **To become Covered (do all of these):**
  1. Enter Search within / scoped search
  2. Click the clear/cross icon only
  3. Assert scope + text cleared and search-ready state restored
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281872 — Covered — Verify right click on package, record, group shows magnifier icon with hint text 'Search within this hierarchy Ctrl+Shift+F'

- **What we have now:** `assertSearchWithinHierarchyHint` on package, group, parent record — tip includes Search within this hierarchy + Ctrl+Shift+F
- **Status:** Covered
- **Your comment:** 

### TC-281877 — 40% — Verify UI of search component is converted to search within package/parent scope when using Find within package

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Search within hierarchy; helpers/repository-explorer/rightClick (searchWithinHierarchy)
- **Why still Partial:** Does not assert every UI conversion detail of the search component
- **To become Covered (do all of these):**
  1. After Find within, assert search component UI shows package/parent scope (chip/name/hint)
  2. Assert conversion from global search UI to scoped search UI
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281896 — 35% — Verify context menu action find within in document view

- **What we have now:** cluster:rightClickHorizontalTools; contexts:* right_click_horizontal_tools (softExpected)
- **Why still Partial:** Only soft-checks menu label presence; no find-within UI/scope/outcome flow
- **To become Covered (do all of these):**
  1. Open Document View
  2. Invoke Find within / Search within from that surface
  3. Assert scoped search hit / UI conversion for Document View
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281894 — 35% — Verify context menu action find within in Quick Explorer

- **What we have now:** cluster:rightClickHorizontalTools; contexts:* right_click_horizontal_tools (softExpected)
- **Why still Partial:** Only soft-checks menu label presence; no find-within UI/scope/outcome flow
- **To become Covered (do all of these):**
  1. Open Quick Explorer
  2. Invoke Find within from that surface
  3. Assert scoped search hit / UI conversion for Quick Explorer
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281874 — 35% — Verify 'Search within this hierarchy ' action is not available for packages not fetching child records

- **What we have now:** cluster:rightClickHorizontalTools; contexts:* right_click_horizontal_tools (softExpected)
- **Why still Partial:** Only soft-checks menu label presence; no find-within UI/scope/outcome flow
- **To become Covered (do all of these):**
  1. Select a package that does not fetch child records
  2. Assert Search within this hierarchy is NOT available
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281873 — 35% — Verify ''Search within this hierarchy ' action should be available only if child of current selected record exist

- **What we have now:** cluster:rightClickHorizontalTools; contexts:* right_click_horizontal_tools (softExpected)
- **Why still Partial:** Only soft-checks menu label presence; no find-within UI/scope/outcome flow
- **To become Covered (do all of these):**
  1. Select a node with no children — assert Search within is NOT available
  2. Select a node with children — assert Search within IS available
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

## Search in Repository (10)

### TC-281927 — 45% — Verify Search record by Name/Title field text

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Search Name/Title, Id picker; pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch|_runTreeSearch
- **Why still Partial:** Name/Title path strong; ID/RefId/Disp.Id matrix incomplete
- **To become Covered (do all of these):**
  1. Search by Name/Title and assert hit (already strong)
  2. If TC requires only Name/Title: document that and mark Covered; else add ID/RefId/Disp.Id cases
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210422 — Covered — To verify that search option is available in the repository explorer to search records.

- **What we have now:** `assertExplorerSearchVisibleAboveHierarchy` — Search Name/Title, Id visible
- **Status:** Covered (shared assert with TC-281921)
- **Your comment:** 

### TC-281921 — Covered — Verify Search component is prominently visible in Repository Explorer above records hierarchy

- **What we have now:** `assertExplorerSearchVisibleAboveHierarchy` — Search bounding box above hierarchy tree
- **Status:** Covered
- **Your comment:** 

### TC-281950 — 35% — Verify clicking Right click context menu magnifier icon on package, group, parent record should place caret in Search Component

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Search within hierarchy; helpers/repository-explorer/rightClick (searchWithinHierarchy)
- **Why still Partial:** Caret placement in Search component not asserted
- **To become Covered (do all of these):**
  1. Right-click magnifier / Search within on package (and group/parent as TC requires)
  2. Assert caret is in the Search component (focused)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210424 — 30% — To verify that user is able to search records on the basis of ID & Title in FULL Mode Repository.

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Name-based locate only; no ID/RefId/mode/scope matrix
- **To become Covered (do all of these):**
  1. Run RE in FULL / Cached mode
  2. Search by ID and by Title
  3. Assert correct records located for both
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281930 — 30% — Verify Search in repository works in records loaded in repository explorer

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Name-based locate only; no ID/RefId/mode/scope matrix
- **To become Covered (do all of these):**
  1. With records already loaded in tree, search and assert hit(s)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210423 — 30% — To verify that user is able to search records on the basis of ID & Title in ON Demand Mode.

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Name-based locate only; no ID/RefId/mode/scope matrix
- **To become Covered (do all of these):**
  1. Run RE in On Demand mode
  2. Search by ID and by Title
  3. Assert correct records located for both
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281931 — 30% — Verify Search in repository works for records not yet loaded in repository explorer

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Name-based locate only; no ID/RefId/mode/scope matrix
- **To become Covered (do all of these):**
  1. Search for a record not yet loaded/expanded in tree
  2. Assert it is found and can be located
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281939 — 30% — Verify search should fetch matching records from current project selected  in repository explorer

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Name-based locate only; no ID/RefId/mode/scope matrix
- **To become Covered (do all of these):**
  1. With a project selected, search
  2. Assert hits are from that project only (per TC)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-281943 — 25% — Verify clicking record in Search Result popup should locate record in repository explorer

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#selectNodeViaSearch
- **Why still Partial:** Can fill search and click a result for name match only; popup field/menu matrix missing
- **To become Covered (do all of these):**
  1. Open Search Result popup
  2. Click a result row
  3. Assert the matching record is selected/located in the Repository Explorer tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

## Toolbar Actions by node (46)

### TC-278402 — 80% — To verify that Sysadmin is able to create a New 'Project Group' in the system.

- **What we have now:** context:project/new_menu → Project Group; context:project_group; helpers/repository-explorer/infoScreenActions.js; pages/repository-explorer/RepositoryExpPage.js#createProjectGroup
- **Why still Partial:** Privilege/placement matrix incomplete
- **To become Covered (do all of these):**
  1. Keep createProjectGroup + tree verify (already present)
  2. Add privilege/placement variants the TC requires, OR document TC scope as sysadmin-happy-path-only and mark Covered after product confirms
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278401 — 75% — To verify that Sysadmin is able to create a New 'Component / Catalog Project' in the system.

- **What we have now:** context:project/new_menu → Component / Catalog Project; context:component_project; helpers/repository-explorer/infoScreenActions.js; pages/repository-explorer/RepositoryExpPage.js#createComponentProject
- **Why still Partial:** Full privilege matrix / Catalog-only variants incomplete; Publish softExpected
- **To become Covered (do all of these):**
  1. Keep createComponentProject + component_project toolbar verify
  2. Assert Publish as required (not softExpected) if this TC needs it, OR leave Publish to TC-278408
  3. Add Catalog-only / privilege variants if TC expected result requires them
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210291 — 70% — To verify New drop-down when focus is on Project Node.

- **What we have now:** context:project/new_menu → projectNew; tests/repository-explorer/info-screen-menus.spec.js
- **Why still Partial:** Expected New options checked for sysadmin; privilege variants missing
- **To become Covered (do all of these):**
  1. Keep sysadmin New dropdown assert
  2. If TC needs privilege variants: add role storageStates; else confirm sysadmin-only scope and mark Covered
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278393 — 70% — Verify New Package action by System admin user

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createSingleRecordPackage; pages/repository-explorer/RepositoryExpPage.js#createMultipleRecordPackage; helpers/repository-explorer/infoScreenActions.js; tests/repository-explorer/complete-all-wizards.spec.js
- **Why still Partial:** Package create happy path strong; privilege/negative variants incomplete
- **To become Covered (do all of these):**
  1. Keep package create happy path
  2. If TC is sysadmin-only: confirm and mark Covered; else add denied/negative variants
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210094 — 70% — Verify New Package action on Project node

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createSingleRecordPackage; pages/repository-explorer/RepositoryExpPage.js#createMultipleRecordPackage; helpers/repository-explorer/infoScreenActions.js; tests/repository-explorer/complete-all-wizards.spec.js
- **Why still Partial:** Package create happy path strong; privilege/negative variants incomplete
- **To become Covered (do all of these):**
  1. Keep package create happy path on Project node
  2. If TC is sysadmin-only: confirm and mark Covered; else add denied/negative variants
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278399 — 65% — Verify New System Folder action by System admin user

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createNewFolder; helpers/repository-explorer/infoScreenActions.js; tests/repository-explorer/complete-all-wizards.spec.js; (removed — focused specs own wizards/Info Screen/new-menu)
- **Why still Partial:** Create Folder happy path covered; placement-above-System-Packages / role variants incomplete
- **To become Covered (do all of these):**
  1. Create Folder as sysadmin
  2. Assert Folder is placed above System Packages in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278392 — 65% — Verify that new Folder record created in the Project is placed above System Packages

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createNewFolder; helpers/repository-explorer/infoScreenActions.js; tests/repository-explorer/complete-all-wizards.spec.js; (removed — focused specs own wizards/Info Screen/new-menu)
- **Why still Partial:** Create Folder happy path covered; placement-above-System-Packages / role variants incomplete
- **To become Covered (do all of these):**
  1. Create Folder
  2. Assert new Folder is placed above System Packages in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278395 — 65% — Verify New OneView Document action by System admin user

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createOneViewDocument; helpers/repository-explorer/infoScreenActions.js; projectNew includes OneView Document
- **Why still Partial:** OneView create happy path exists; placement/role variants incomplete
- **To become Covered (do all of these):**
  1. Create OneView as sysadmin
  2. Assert OneView placed above System Packages
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278391 — 65% — Verify that New OneView Document record created in the Project is placed above System Packages

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createOneViewDocument; helpers/repository-explorer/infoScreenActions.js; projectNew includes OneView Document
- **Why still Partial:** OneView create happy path exists; placement/role variants incomplete
- **To become Covered (do all of these):**
  1. Create OneView
  2. Assert OneView placed above System Packages
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210084 — 60% — To verify that Sysadmin is able to create a New Project in the system.

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createProject; tests/repository-explorer/e2e.spec.js steps 09-10; NEW_MENU_ACTIONS Project opens wizard
- **Why still Partial:** Sysadmin create-project happy path exists; full privilege matrix incomplete
- **To become Covered (do all of these):**
  1. Keep sysadmin create Project
  2. If TC is sysadmin-happy-path only: confirm and mark Covered; else add privilege matrix
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210087 — 60% — To verify that Sysadmin user is able to create a child project.

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createProject; tests/repository-explorer/e2e.spec.js steps 09-10; NEW_MENU_ACTIONS Project opens wizard
- **Why still Partial:** Sysadmin create-project happy path exists; full privilege matrix incomplete
- **To become Covered (do all of these):**
  1. Create child project under parent
  2. Assert child under parent in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210085 — 60% — To verify that user who is having "Create Root Project" privilege at System level is able to create a New Project (Root) in the system.

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createProject; tests/repository-explorer/e2e.spec.js steps 09-10; NEW_MENU_ACTIONS Project opens wizard
- **Why still Partial:** Sysadmin create-project happy path exists; full privilege matrix incomplete
- **To become Covered (do all of these):**
  1. With Create Root Project privilege user (or sysadmin if equivalent)
  2. Create root project
  3. Assert in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278874 — 55% — Verify New Group Action for Package Record selected in explorer

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#createGroupUnderPackage; helpers/repository-explorer/infoScreenActions.js; cluster:systemPackageNewMore includes Group
- **Why still Partial:** Group creation under Ideas works; generic package New→Group menu matrix not fully asserted
- **To become Covered (do all of these):**
  1. From package New menu, choose Group
  2. Create group under that package
  3. Assert group under package in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278879 — 55% — To verify move to another Project action for package record

- **What we have now:** context:package/more_menu → Move To label; tests/repository-explorer/right-click-*.spec.js — Move To opens then cancels; child remains; helpers/repository-explorer/rightClick (moveToThenCancel)
- **Why still Partial:** Dialog open + cancel only; move-to-another-project completion not executed
- **To become Covered (do all of these):**
  1. Complete Move To another Project (not cancel)
  2. Assert record under target project
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210090 — 55% — To verify that user is able to clone a Project.

- **What we have now:** (removed — focused specs own wizards/Info Screen/new-menu) NEW_MENU_ACTIONS Clone Project; tests/repository-explorer/e2e.spec.js step 15; context:project/new_menu includes Clone Project
- **Why still Partial:** Opens Clone Project wizard and closes; clone completion not asserted
- **To become Covered (do all of these):**
  1. Complete Clone Project wizard
  2. Assert cloned project appears in tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278408 — 55% — Verify  Publish Project Action for Component Project

- **What we have now:** context:component_project/publish (softExpected); helpers/repository-explorer/infoScreenActions.js; pages/repository-explorer/RepositoryExpPage.js#createComponentProject
- **Why still Partial:** Publish trigger softExpected; publish outcome not executed
- **To become Covered (do all of these):**
  1. On Component Project, perform Publish action
  2. Assert published / publish UI outcome (not only Publish control visible)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210301 — 50% — To verify Edit action for Group Record

- **What we have now:** context:groups/edit_button
- **Why still Partial:** Edit trigger visibility only; edit outcome not asserted
- **To become Covered (do all of these):**
  1. Click Edit on Group
  2. Change a unique field, save
  3. Reopen/re-read and assert value persisted
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278877 — 50% — Verify Edit action on Package Record

- **What we have now:** context:package/edit_button
- **Why still Partial:** Edit visibility only
- **To become Covered (do all of these):**
  1. Click Edit on Package
  2. Change a unique field, save
  3. Reopen/re-read and assert value persisted
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210091 — 50% — To verify that user is able to configure the selected Project in the Repository explorer

- **What we have now:** context:project/configure_project
- **Why still Partial:** Configure Project trigger visibility only
- **To become Covered (do all of these):**
  1. Open Configure Project
  2. Change a safe setting or assert config pages loaded
  3. Save/re-read if TC requires persistence
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210114 — 45% — To verify that user is able to configure a Package

- **What we have now:** tests/repository-explorer/right-click-*.spec.js — Configure Package opens then dismisses; tests/repository-explorer/right-click-*.spec.js — Configure Package renames package and shows new name in tree; helpers/repository-explorer/rightClick (openConfigurePackage|finishConfigureWizard)
- **Why still Partial:** Source TC expected results also require: configured-package action list (New/Configure Package/Edit/More); unconfigured OneView package cannot configure; Project Manager / Low Power / Viewer privilege matrix; Project Security ON/OFF variants. Automation only proves sysadmin can open Configure and rename on a configured package.
- **To become Covered (do all of these):**
  1. Either automate the privilege/role variant OR get product confirmation that sysadmin-happy-path is the agreed Covered scope
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278406 — 45% — Verify Compare Project baseline Action on project node

- **What we have now:** context:project/baseline_menu → projectBaselines
- **Why still Partial:** Menu label only; compare wizard not executed
- **To become Covered (do all of these):**
  1. Open Compare Project Baselines
  2. Assert compare UI/result
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278405 — 45% — Verify Create Baseline action on project record

- **What we have now:** context:project/baseline_menu → projectBaselines
- **Why still Partial:** Menu label only; create baseline outcome not executed
- **To become Covered (do all of these):**
  1. Create Baseline
  2. Assert baseline created / listed
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278407 — 45% — Verify view Baseline List of project

- **What we have now:** context:project/baseline_menu → projectBaselines
- **Why still Partial:** Menu label only; list UI not verified
- **To become Covered (do all of these):**
  1. Open Baseline List
  2. Assert list UI shows baselines
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278404 — 45% — Verify create project branch action on project node

- **What we have now:** context:project/branch_menu → projectBranch
- **Why still Partial:** Branch menu labels only; branch create not executed
- **To become Covered (do all of these):**
  1. Create Branch
  2. Assert branch created / visible
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278926 — 40% — To verify Add to Collection action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Add to Collection
- **Why still Partial:** Only asserts "Add to Collection" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Open Add to Collection from package More
  2. Complete or assert collection UI outcome per TC
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278928 — 40% — To verify Change record Type action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Change Record Type
- **Why still Partial:** Only asserts "Change Record Type" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Open Change Record Type
  2. Complete type change on disposable record
  3. Re-read type persisted
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278878 — Covered — To verify checkout action for package record

- **What we have now:** `checkOutNode` / `checkInNode` / `cancelCheckOutNode` — Check Out→add Group→Check In child persists; Cancel Checkout discards child (`right-click-*.spec.js` TC-278878; Cached Refresh after create)
- **Status:** Covered (persist + discard outcomes proven on disposable packages via Disp.Id)
- **Your comment:** 

### TC-278930 — 40% — To verify Derive Artifacts action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Derive Artifacts
- **Why still Partial:** Only asserts "Derive Artifacts" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Open Derive Artifacts
  2. Assert wizard/outcome per TC
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278929 — 40% — To verify Follow action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Follow
- **Why still Partial:** Only asserts "Follow" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Follow package record
  2. Assert Followed state; Unfollow if required
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278880 — 40% — To verify Promote to library action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Promote to Library
- **Why still Partial:** Only asserts "Promote to Library" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Promote to Library
  2. Assert promoted state / library presence
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278927 — 40% — To verify Tag this record action for package record

- **What we have now:** context:package/more_menu → recordMoreBase; expected label: Tag this record
- **Why still Partial:** Only asserts "Tag this record" is listed under More; action outcome not executed
- **To become Covered (do all of these):**
  1. Tag this record
  2. Assert tag applied on re-read
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210117 — Covered — To Verify that user is able to Lock/Unlock a section

- **What we have now:** `lockNode` / `unlockNode` — More → Lock → Yes → locked banner; Unlock → Yes → banner gone (`right-click-*.spec.js` TC-210117)
- **Status:** Covered (outcome proven on disposable package via Disp.Id navigation)
- **Your comment:** 

### TC-210119 — Covered — To verify that when a Package Section is locked , user cannot create records under it.

- **What we have now:** `assertCannotCreateUnderLocked` after `lockNode` on disposable package (`right-click-*.spec.js` TC-210119)
- **Status:** Covered (create attempt under locked package does not leave a child; unlock cleanup)
- **Your comment:** 

### TC-210092 — 40% — To verify that user is able to delete a Project.

- **What we have now:** context:project/more_menu → projectMore includes Delete
- **Why still Partial:** Delete label under More; delete project outcome not executed
- **To become Covered (do all of these):**
  1. Delete a disposable Project (or recycle path per product)
  2. Assert Project gone / in Recycle Bin as TC expects
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278803 — 40% — Verify "Recycle Bin" action under more menu

- **What we have now:** context:project/more_menu → projectMore includes Recycle Bin
- **Why still Partial:** Recycle Bin label only
- **To become Covered (do all of these):**
  1. Open Recycle Bin from More
  2. Assert Recycle Bin UI/contents marker
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278802 — 40% — To verify that user is able to Rename a Project / or group

- **What we have now:** context:project/more_menu → projectMore includes Rename
- **Why still Partial:** Rename label only; rename outcome not executed
- **To become Covered (do all of these):**
  1. Rename Project or Group via More → Rename
  2. Assert new caption in tree; old gone
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278473 — 40% — Verify "Reorganize Projects" action on toolbar

- **What we have now:** context:project/more_menu → projectMore includes Reorganize Projects
- **Why still Partial:** Menu label only
- **To become Covered (do all of these):**
  1. Open Reorganize Projects
  2. Assert reorganize UI; perform safe reorder if TC requires
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210307 — 40% — To Verify that detail editor is displayed when a record is in focus.

- **What we have now:** tests/repository-explorer/info-panel-vs-detail-editor.spec.js (Ideas Detail Editor visible); pages/repository-explorer/infoPanelVsDetailEditor.js#isDetailEditorVisible
- **Why still Partial:** Asserts Detail Editor on Ideas system package, not a generic created record under a package
- **To become Covered (do all of these):**
  1. Create or select a disposable record under a package (not only Ideas)
  2. Assert Detail Editor field area visible for that record
  3. Optionally re-select Project and assert Detail Editor gone (contrast)
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210300 — 35% — Verify Delete Group Action

- **What we have now:** context:groups/more_menu → folderMore includes Delete
- **Why still Partial:** Delete appears in More expected list; delete outcome not executed
- **To become Covered (do all of these):**
  1. Delete a disposable Group
  2. Assert Group gone from tree
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278876 — 30% — Verify Bulk add action on package record

- **What we have now:** cluster:systemPackageNew includes Add Records in Bulk; contexts: system_package/defects new_menu
- **Why still Partial:** Label on system package New menu only; package Bulk Add outcome not covered
- **To become Covered (do all of these):**
  1. On package record, run Add Records in Bulk
  2. Assert bulk-added records exist
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210122 — 30% — To verify that user is able to Reuse the records

- **What we have now:** context:project/reuse_button; clusters include Reuse Records under systemPackageNewMore / folderNewMore
- **Why still Partial:** Reuse control presence only; reuse wizard completion not covered for package records
- **To become Covered (do all of these):**
  1. Complete Reuse records wizard under package
  2. Assert reused records visible under target
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278403 — 30% — Verify user can Reuse a package along with contents from another project

- **What we have now:** context:project/reuse_button; clusters include Reuse Records under systemPackageNewMore / folderNewMore
- **Why still Partial:** Reuse control presence only; reuse wizard completion not covered for package records
- **To become Covered (do all of these):**
  1. Reuse a package with contents from another project
  2. Assert package + contents under target
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210313 — 30% — To Verify that user is able to reuse the records

- **What we have now:** context:project/reuse_button; clusters include Reuse Records under systemPackageNewMore / folderNewMore
- **Why still Partial:** Reuse control presence only; reuse wizard completion not covered for package records
- **To become Covered (do all of these):**
  1. Complete Reuse records wizard under package
  2. Assert reused records visible under target
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210110 — 25% — To Verify that New drop-down should display all PITs that has CanCreate=true

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#_verifyNewMenuRecordTypes
- **Why still Partial:** Helper exists but not wired as a TC/spec for package New PIT filtering
- **To become Covered (do all of these):**
  1. Wire _verifyNewMenuRecordTypes for package New
  2. Assert menu shows only CanCreate=true PITs
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-210284 — 25% — To Verify that that 'New' Drop down will show only those record type for which 'Can Create' flag is true

- **What we have now:** pages/repository-explorer/RepositoryExpPage.js#_verifyNewMenuRecordTypes
- **Why still Partial:** Helper exists but not wired as a TC/spec for package New PIT filtering
- **To become Covered (do all of these):**
  1. Wire _verifyNewMenuRecordTypes for package New
  2. Assert menu shows only record types with Can Create = true
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

### TC-278804 — 25% — Verify "Reuse Records Manager" action under more menu

- **What we have now:** context:project/more_menu → projectMore includes Reuse Explorer
- **Why still Partial:** TC says Reuse Records Manager; cluster has Reuse Explorer — label mismatch / outcome missing
- **To become Covered (do all of these):**
  1. Clarify product label Reuse Explorer vs Reuse Records Manager
  2. Open action and assert UI/outcome
- **Then:** mark **Covered** in TC map / review docs when the focused test passes.
- **Your comment:** 

## Theme cheat-sheet

| If the gap is… | Minimum to call Covered |
|---|---|
| Menu label only | Execute action + assert product result on re-read |
| Open then cancel | Only OK if TC is dismiss/cancel; else finish + persist |
| Missing node (e.g. Project Group) | Add that node’s asserts |
| Negative (“must not show”) | Explicit not-visible assert |
| Privilege matrix | Automate roles OR agree sysadmin-only scope in writing |

