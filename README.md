# TopTeam Automation

One Playwright repo for TopTeam UI suites: Repository Explorer and Configure Link Type Fields.

## Layout

- `shared/` — config, helpers and index shared by every suite
- `pages/common/` — shared page objects (login, project select, side panel, my account)
- `pages/admin/` — Administration pages (e.g. Manage User Accounts)
- `pages/repository-explorer/` — Repository Explorer page objects
- `pages/link-type/` — Configure Link Type Fields page objects
- `helpers/repository-explorer/`, `helpers/link-type/` — feature helpers
- `config/` — Repository Explorer test data only
- `tests/repository-explorer/` — Repository Explorer specs
- `tests/link-type/` — Configure Link Type Fields specs
- `docs/Coverage_Blueprint.md` — coverage blueprint (in-scope scorecard, out-of-scope roles, Covered/Partial/Not Covered)
- `docs/Coverage_Owner_Matrix.md` — TC → spec → helper → page ownership for managers

## How tests start (read this first)

Three bootstrap styles exist on purpose:

1. **RE focused specs** (new-menu, wizards, negatives, info-panel, …)  
   Playwright `page` + saved `storageState` from `auth.setup.js` → `tests/repository-explorer/fixtures/test.js` → `ensureRepositoryExplorerReady` → `RepositoryExpPage`.

2. **RE serial helper suites** (Info Screen menus / right-click)  
   `createReSession` in `helpers/repository-explorer/reSession.js` owns context, unique-data JSON, recover/relogin; still uses `ensureRepositoryExplorerReady` underneath. Use this when tests share disposable tree data across a long serial file.

3. **Link Type**  
   Fresh login each run via `tests/link-type/openEditor.js` (`LINK_TYPE_*` env) → `LinkTypeFieldsPage` from `tests/link-type/fixtures/test.js`.

Naming notes:

- Info Screen menus (TC-210080): `info-screen-menus.spec.js`, `infoScreenActions.js` (not WCAG).
- `extChrome` means **Ext JS UI chrome**, not the Chrome browser.
- Disp.Id prefs: `dispIdPrefs.js` — import directly (not via rightClick barrel).
- Right-click specs: `right-click-expand-collapse`, `right-click-package-configure|move|search-arrange`, `right-click-disp-id|lock-unlock|check-in-out`, `right-click-indent`.
- No `repositoryActions` catalog — rightClick helpers call `RepositoryExpPage` directly.

### Script Error policy

- **Default:** fail the test (`failIfScriptErrorPresent` in `shared/helpers/appScriptError.js`).
- **Exception:** `helpers/link-type/reloadAfterScriptError.js` — only `workflow.spec.js` may reload and continue.

### e2e.spec.js

Long journey **smoke**. Do not treat it as primary TC ownership; focused specs own individual TCs.

## Setup

```text
npm install
npx playwright install chromium
```

Repository Explorer uses installed Google Chrome (`channel: 'chrome'`). Link Type uses Chromium.

Copy `.env.example` to `.env` and fill in values. Never commit `.env`.

- `BASE_URL` / `APPLICATION_URL` — Repository Explorer
- `TOPTEAM_USERNAME` / `TOPTEAM_PASSWORD` / `PROJECT_NAME` / `TOPTEAM_DISPLAY_NAME` — RE login
- `LINK_TYPE_URL` / `LINK_TYPE_USERNAME` / `LINK_TYPE_PASSWORD` / `LINK_TYPE_PROJECT_NAME` — Link Type

## Run

```text
npm test                          # Repository Explorer project (same as test:repository-explorer)
npm run test:repository-explorer  # Repository Explorer (Chrome)
npm run test:link-type            # Link Type Fields (Chromium)
npm run test:link-type:slow       # Link Type, headed with slowMo
npm run report                    # Open last HTML report
```

More filters and debug commands: [docs/Command_Cheatsheet.md](docs/Command_Cheatsheet.md).  
Coverage blueprint: [docs/Coverage_Blueprint.md](docs/Coverage_Blueprint.md).  
Coverage / ownership: [docs/Coverage_Owner_Matrix.md](docs/Coverage_Owner_Matrix.md).

After changing **shared** code (`shared/`, `pages/common/`), run **both** Repository Explorer and Link Type suites.
