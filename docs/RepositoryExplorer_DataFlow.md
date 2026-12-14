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
  - Repository Explorer browser: installed **Google Chrome** (`channel: 'chrome'`, maximized)
  - setup project `repository-explorer-setup` writes storage state; main project reuses it
  - trace: `PW_TRACE` (defaults to `retain-on-failure`)
  - headless: `PW_HEADLESS=1` to force headless

**Core processes (code modules)**

- `tests/repository-explorer/*.spec.js` — feature specs (right-click, Info Screen menus, wizards, …).
- `tests/repository-explorer/auth.setup.js` — one-time login; writes `.auth/repository-explorer.json`.
- `tests/repository-explorer/fixtures/test.js` — fixtures for focused specs (storageState page → RE ready).
- `helpers/repository-explorer/reSession.js` — owned session for long serial suites (Info Screen / right-click).
- `helpers/repository-explorer/repositoryExplorerReady.js` — `ensureRepositoryExplorerReady` from authenticated page.
- `pages/repository-explorer/*` — Repository Explorer page objects and mixins.
- `pages/admin/ManageUserAccountsPage.js` — Administration (used by e2e journey).
- `shared/` — login / project selection / Ext UI helpers / common locators.

**Outputs (data sinks / artifacts)**

- `playwright-report/` — HTML report.
- `test-results/` — attachments like traces, screenshots, videos (Playwright default output).
- Console output — progress logs from page objects and wizard-completion tests.

## 2) DFD — Level 0 (Context)

At the highest level, the suite takes config + test data, drives the TopTeam UI, and emits reports.

```mermaid
flowchart LR
  ENV[".env + testData"] --> PW["Playwright RE project"]
  PW --> UI["TopTeam Repository Explorer"]
  PW --> ART["HTML report / trace / screenshots"]
```

## 3) Auth and ready path

```mermaid
flowchart TD
  SETUP["auth.setup.js"] --> LOGIN["loginAndSelectProject"]
  LOGIN --> READY["ensureRepositoryExplorerReady"]
  READY --> STATE["AUTH_STATE_PATH storageState"]
  STATE --> FIX["fixtures/test.js OR createReSession"]
  FIX --> REPO["RepositoryExpPage"]
```

## 4) Ownership map

See [Coverage_Owner_Matrix.md](Coverage_Owner_Matrix.md) for TC → spec → helper → page.

Phase 2 browser notes (organisational): [_phase2_browser_notes.md](_phase2_browser_notes.md).
