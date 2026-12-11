# TopTeam Automation

One Playwright repo for TopTeam UI suites: Repository Explorer and Configure Link Type Fields.

## Layout

- `shared/` — config, helpers and index shared by every suite
- `pages/common/` — shared page objects (login, project select, side panel, my account)
- `pages/repository-explorer/` — Repository Explorer page objects
- `pages/link-type/` — Configure Link Type Fields page objects
- `helpers/repository-explorer/`, `helpers/link-type/` — feature helpers
- `config/` — Repository Explorer test data
- `tests/repository-explorer/` — Repository Explorer specs
- `tests/link-type/` — Configure Link Type Fields specs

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

After changing **shared** code (`shared/`, `pages/common/`), run **both** Repository Explorer and Link Type suites.
