# Phase 2 browser exploration notes

Generated during framework audit Phase 2 (temporary explore script removed after run).

- Login + project select: OK (via loginAndSelectProject)
- Repository Explorer ready: OK (via ensureRepositoryExplorerReady)
- Tree / grid view visible: true
- Search Name/Title, Id above hierarchy: false
- New toolbar button visible: true
- Ideas right-click menu samples: Version Diff | Version Diff | View Source Hierarchy | View Source Hierarchy | Switch Project | Switch Project | Configure Project | Configure Project | Publish | Publish | Reorganize Projects | Reorganize Projects | Materialize | Materialize | Delete  (Ctrl+D) | Delete  (Ctrl+D) | Delete Project  (Ctrl+D) | Delete Project  (Ctrl+D) | Configure Package | Configure Package
- More button visible (Info Screen): false

## Mapping to helpers (organisational)
- Login → shared/helpers/loginAndSelectProject.js + pages/common/LoginPage.js
- Project select → pages/common/ProjectSelectPage.js
- RE settle → helpers/repository-explorer/repositoryExplorerReady.js
- Tree → pages/repository-explorer/TreeNavigator.js + RepositoryExpPage
- Right-click actions → helpers/repository-explorer/rightClick/* (calls RepositoryExpPage directly)
- Tree search → RepositoryExpPage (searchChrome helper removed)

## Link Type
- LINK_TYPE_URL empty in .env — Link Type UI not explored this run

Project selected (non-secret label present): true
