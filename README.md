# TopTeam Automation

One Playwright project for all TopTeam UI suites.

## Layout

- `shared/` - config, helpers and index shared by every suite (formerly `@topteam/playwright-common`)
- `pages/common/` - shared page objects (login, project select, side panel, my account)
- `pages/repository-explorer/` - Repository Explorer page objects
- `pages/link-type/` - Configure Link Type Fields page objects
- `helpers/repository-explorer/`, `helpers/link-type/` - feature helpers
- `config/` - Repository Explorer test data
- `tests/repository-explorer/` - Repository Explorer specs
- `tests/link-type/` - Configure Link Type Fields specs

## Setup

    npm install
    npx playwright install

`BASE_URL` / `APPLICATION_URL` drive Repository Explorer. `LINK_TYPE_URL` drives Link Type Fields.

## Run

    npm test                          # all projects
    npm run test:repository-explorer  # Repository Explorer (WebKit)
    npm run test:link-type            # Link Type Fields
    npm run test:link-type:slow       # Link Type Fields, headed with slowMo
