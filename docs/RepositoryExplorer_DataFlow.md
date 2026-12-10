# Repository Explorer — Data Flow Diagram (DFD)

This repo is a **Playwright test suite** for the **TopTeam “Repository Explorer”** feature.
It drives the TopTeam web UI (ExtJS) in a browser, validates menus/wizards, and produces Playwright
artifacts (HTML report, trace, screenshots, videos) for review.

## 1) Key building blocks

**Inputs (data sources)**

- `.env` — runtime configuration and credentials (loaded via `dotenv`).
  - `BASE_URL`, `APPLICATION_URL` (optional deep-link override)
  - `TOPTEAM_USERNAME`, `TOPTEAM_PASSWORD`
  - `PROJECT_NAME` (default project when the Select Project dialog appears)
  - `TEST_DATA_CONFIG` (optional path override for test data JSON)
- `config/testData.json` — test dataset used by the specs.
- `config/testData.js` — loader that stamps unique names per run.

**Runner configuration**

- `playwright.config.js` sets the important execution behavior:
  - `workers: 1` (serial by default; more stable for shared-session flows)
  - browser project: `webkit` (Playwright WebKit on Windows)
  - trace: `PW_TRACE` (defaults to `on`)
  - headless: `PW_HEADLESS=1` to force headless

**Core processes (code modules)**

- `tests/*.spec.js` — test suites (E2E, new menu checks, wizard checks, accessibility checks).
- `tests/fixtures/test.js` — shared fixtures that:
  - load test data
  - call `helpers/repositoryExplorerReady.js` once per test to ensure RE is ready
  - run “script error” checks after each test
- `helpers/repositoryExplorerReady.js` — “get into the app and leave Repository Explorer ready”.
- `pages/*.js` — page objects (Repository Explorer toolbar & wizards, detail editor, traceability, etc.).
- `components/TreeNavigator.js` — reusable tree scrolling/clicking helpers.
- `shared/` (in this repo) — shared login / project selection / navigation /
  common locators and utilities.

**Outputs (data sinks / artifacts)**

- `playwright-report/` — HTML report.
- `test-results/` — attachments like traces, screenshots, videos (Playwright default output).
- Console output — progress logs from page objects and wizard-completion tests.

## 2) DFD — Level 0 (Context)

At the highest level, the suite takes config + test data, drives the TopTeam UI, and emits reports.

```mermaid
flowchart LR
  %% External Entities
  QA[QA / Automation Engineer]
  APP[TopTeam Web Application]

  %% Processes
  RUN((Playwright Test Runner))

  %% Data Stores
  ENV[(.env)]
  TD[(testData.json / TEST_DATA_CONFIG)]
  OUT[(Reports: HTML report, traces, screenshots, videos)]

  QA -->|runs npm scripts| RUN
  ENV -->|BASE_URL, creds, PROJECT_NAME| RUN
  TD -->|test inputs & expectations| RUN
  RUN -->|UI automation (browser actions)| APP
  APP -->|HTML/JS responses + UI state| RUN
  RUN -->|artifacts + results| OUT
```

## 3) DFD — Level 1 (Internal Module Flow)

This expands what happens *inside* the test runner when you execute `npm run test:*`.

```mermaid
flowchart TB
  %% External
  QA[QA / Automation Engineer]
  APP[TopTeam Web Application]

  %% Data Stores
  ENV[(.env)]
  TD[(config/testData.json)]
  ART[(playwright-report/, test-results/)]

  %% Processes (repo modules)
  NPM((npm script))
  PW((Playwright runner\nplaywright.config.js))
  SPECS((tests/*.spec.js))
  FIX((tests/fixtures/test.js))
  READY((helpers/repositoryExplorerReady.js))
  PAGES((pages/*.js\n+ components/TreeNavigator.js))
  COMMON[[shared/\n(shared login/nav/util)]]
  BROWSER((Playwright Browser\nContext + Page))

  QA --> NPM --> PW
  PW --> SPECS

  ENV -->|dotenv loads| PW
  TD -->|loadTestData()\n+ unique stamping| FIX
  FIX --> SPECS

  SPECS -->|use fixtures| FIX
  FIX -->|repositoryExplorerReady(page, testData)| READY
  READY --> COMMON
  READY -->|returns| PAGES

  SPECS -->|call page object methods\n(create project/package/story/etc.)| PAGES
  PAGES --> COMMON
  COMMON -->|login/select/nav helpers| BROWSER
  PAGES -->|locators + actions| BROWSER
  BROWSER -->|requests + UI events| APP
  APP -->|UI renders + responses| BROWSER

  SPECS -->|assertions (expect)| PW
  PW -->|trace/screenshot/video/reporters| ART
```

## 4) What “repositoryExplorerReady” actually does (important)

`helpers/repositoryExplorerReady.js` is the main “bootstrap” flow used by most specs.

1. **Read inputs**
   - project name: `testData.project_to_select` → `.env PROJECT_NAME` → fallback `Kitchen-Sink`
   - username/password: `testData.sysadmin_username/password` → `.env TOPTEAM_USERNAME/PASSWORD`
2. **Login + project selection**
   - calls `loginAndSelectProject(page, { ... })` from `shared/`
3. **Ensure Repository Explorer UI is open**
   - if RE toolbar not visible, tries `#ReposExplorer` deep-link
   - if still not visible, uses the left-side panel navigation to open Repository Explorer
4. **Return a ready-to-use `RepositoryExpPage` page object**

Result: every spec can assume the RE toolbar is visible and interactable.

## 5) Main test flows (what we are doing)

### 5.1 E2E (tests/repository-explorer/e2e.spec.js)

This is a **serial** scenario that intentionally shares one browser page across all steps.

1. Login as sysadmin
2. Select a project
3. Navigate to *Manage User Accounts*
4. Create a new author user
5. Verify the user exists in the grid
6. Logout
7. Login as the newly created user and select project
8. Navigate to Repository Explorer
9. Create a new project via “Create Project Wizard”
10. Navigate to an existing package and create a **User Story**
11. Create a traced **Test Case** via **Traceability**

### 5.2 New menu options (tests/repository-explorer/new-menu*.spec.js)

- Validates the **presence** of configured “New” menu options.
- Opens each option and verifies the correct wizard/dialog title is shown, then closes it.

### 5.3 Wizard completion (tests/complete-all-wizards.spec.js)

- Runs multiple create flows back-to-back:
  - Create Package (Single Record Type)
  - Create Package (Multiple Record Types)
  - Add Folder
- Continues even after failures so the report shows all failed workflows.

### 5.4 Accessibility menu checks (tests/accessibility.spec.js)

- Verifies each toolbar control is visible.
- Opens dropdown menus and checks expected options exist:
  - New / Branch / Integration / Baseline / More / Tools

## 6) Failure handling & evidence

This suite treats a TopTeam **“Script Error”** dialog as a **product bug**.

- After each test (fixture + some suites), `failIfScriptErrorPresent(page, testInfo)`:
  - detects the dialog
  - captures a screenshot
  - attaches a text log to the Playwright run
  - closes the dialog (best-effort)
  - fails the test

Separately, Playwright is configured to retain:

- traces (`PW_TRACE=on` by default)
- screenshots/videos on failure
- HTML report output in `playwright-report/`

## 7) Where to look when you want to change behavior

- “How do we enter the app and get to Repository Explorer?”
  - `helpers/repositoryExplorerReady.js`
- “Where do menu/wizard actions live?”
  - `pages/repository-explorer/RepositoryExpPage.js`
- “Where does test data come from and how is it made unique?”
  - `config/testData.js`
- “Why did a test fail due to a Script Error?”
  - `shared/helpers/appScriptError.js`

