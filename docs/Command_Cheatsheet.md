# TopTeam Automation — Command Cheatsheet

Everyday commands for this Playwright repo (Repository Explorer + Link Type).  
Use PowerShell from the project root: `TopTeam-Automation/`.

If `git` is not on `PATH`, use:

```powershell
& "C:\Program Files\Git\cmd\git.exe" <args>
```

---

## 1. One-time setup

```powershell
# Install Node deps
npm install

# Playwright browsers (Link Type uses Chromium; RE uses installed Chrome)
npx playwright install chromium

# Env (never commit .env)
Copy-Item .env.example .env
# Then edit .env: BASE_URL, TOPTEAM_USERNAME, TOPTEAM_PASSWORD, PROJECT_NAME, TOPTEAM_DISPLAY_NAME, …
```

---

## 2. Run tests (npm scripts)

| Goal | Command |
|------|---------|
| All RE project tests | `npm run test:repository-explorer` |
| RE headed | `npm run test:repository-explorer:headed` |
| Info Screen menus (TC-210080) headed | `npm run test:info-screen` |
| Right-click actions (execute) headed | `npm run test:right-click` |
| RE e2e journey headed | `npm run test:e2e` |
| New-menu specs headed | `npm run test:new-menu` |
| Wizard completion headed | `npm run test:wizards` |
| Link Type | `npm run test:link-type` |
| Link Type slow/headed config | `npm run test:link-type:slow` |
| Open last HTML report | `npm run report` |

Default `npm test` = RE project (same as `test:repository-explorer`).

After changing **shared** code (`shared/`, `pages/common/`), run **both** RE and Link Type.

---

## 3. Playwright — filters & debug (master these)

```powershell
# One file
npx playwright test info-screen-menus.spec.js --project=repository-explorer --headed

# Title / name filter (-g = grep)
npx playwright test info-screen-menus.spec.js --project=repository-explorer --headed -g "Component Project"
npx playwright test info-screen-menus.spec.js --project=repository-explorer --headed -g "when Project is selected"

# Auth setup only (refresh storage state)
npx playwright test tests/repository-explorer/auth.setup.js --project=repository-explorer-setup

# Step-through debugger (Playwright Inspector)
npx playwright test info-screen-menus.spec.js --project=repository-explorer --debug -g "Component Project"

# UI mode (pick tests in browser UI)
npx playwright test --ui --project=repository-explorer

# List tests without running
npx playwright test --project=repository-explorer --list

# Trace viewer (path from failure output)
npx playwright show-trace test-results\...\trace.zip

# HTML report
npx playwright show-report
```

Useful flags:

| Flag | Meaning |
|------|---------|
| `--headed` | Show browser |
| `--debug` | Pause in Inspector |
| `--project=…` | `repository-explorer` or `link-type` |
| `-g "text"` | Run tests whose title matches |
| `--workers=1` | Single worker (serial debugging) |
| `--retries=0` | No retries |

---

## 4. Git — daily workflow

```powershell
# Where am I?
git status
git branch --show-current
git log -5 --oneline

# Update from remote
git fetch origin
git pull origin master

# Feature branch (example: right-click work)
git checkout master
git pull origin master
git checkout -b feature/automate-right-click-options
# or switch existing:
git checkout feature/automate-right-click-options

# Stage & commit (only working product code — not probes / .env)
git add -A
git status
git commit -m "Short why-focused message."

# Push branch (first time)
git push -u origin HEAD

# Push again later
git push

# Compare to master
git diff master...HEAD
git log master..HEAD --oneline
```

Do **not** commit:

- `.env` (secrets)
- `scripts/probe-*` and probe capture JSON (local probes only)
- `test-results/`, `playwright-report/` (artifacts)

Source files you change should keep the project **file-header changelog** comment (`ChangeId`, `Changes log`, …). Do **not** paste that review block into markdown/docs.

---

## 5. Repo map (where to edit)

| Area | Path |
|------|------|
| Info Screen expectations | `helpers/repository-explorer/infoScreenExpectedMenus.json` |
| Expectation loader | `helpers/repository-explorer/infoScreenMenus.js` |
| Select / verify actions | `helpers/repository-explorer/infoScreenActions.js` |
| Spec (TC flow only) | `tests/repository-explorer/info-screen-menus.spec.js` |
| Shared tree select | `helpers/repository-explorer/selectNode.js` |
| RE page object | `pages/repository-explorer/RepositoryExpPage.js` |
| Tree select / right-click | `pages/repository-explorer/TreeNavigator.js` |
| Switch Project dialog | `pages/common/ProjectSelectPage.js` |
| Env | `shared/config/env.js`, `.env` |
| Right-click helpers (execute menu items) | `helpers/repository-explorer/rightClick/*` |

Current feature branch for executing right-click options: `feature/automate-right-click-options`.

---

## 6. Quick “am I healthy?” checklist

```powershell
# 1) Env exists
Test-Path .env

# 2) Auth works
npx playwright test tests/repository-explorer/auth.setup.js --project=repository-explorer-setup

# 3) Info Screen menus green (headed)
npm run test:info-screen

# 4) Clean git (no secrets staged)
git status
```

---

## 7. PowerShell vs Bash tips

- Prefer `;` not `&&` on older Windows PowerShell.
- Multi-line commit message:

```powershell
git commit -m @"
Summary line.

Optional body.
"@
```

- Quote git upstream refs: `git rev-parse --abbrev-ref '@{u}'`
