# Pinbox Publishing Copy Report

Prepared: 2026-11-04

## Copy location and Git state

- Copy: `C:\Users\ASUS\Downloads\Pinbox_Phase_4_Cache_and_Cloud_Search\pinbox-github-publishing-copy`
- Initialized a new repository in this copy with `main` as its unborn initial branch.
- No remote is configured; no files are staged; no commit, push, or deployment was performed.
- The original project's `.git` directory was not copied or changed. Its file-count and SHA-256 inventory matched before and after preparation.

## Included files

The copy contains these 79 source and required project files:

```text
.env.example
.github/workflows/ci.yml
.gitignore
components.json
DEPLOYMENT_GUIDE.md
eslint.config.mjs
next-env.d.ts
next.config.mjs
package-lock.json
package.json
postcss.config.mjs
README.md
STABILIZATION_REPORT.md
tailwind.config.ts
tsconfig.json
vitest.config.mts
public/favicon.ico
public/favicon.png
public/logo-icon.png
public/logo.png
src/README.md
src/app/error.tsx
src/app/globals.css
src/app/layout.tsx
src/app/loading.tsx
src/app/not-found.tsx
src/app/page.tsx
src/components/categories/category-manager-dialog.tsx
src/components/collections/collection-manager-dialog.tsx
src/components/import-export/import-export-dialog.tsx
src/components/layout/app-shell.tsx
src/components/layout/header.tsx
src/components/layout/sidebar.tsx
src/components/links/bulk-action-bar.tsx
src/components/links/link-card.tsx
src/components/links/link-detail-panel.tsx
src/components/links/link-grid.tsx
src/components/links/quick-save-dialog.tsx
src/components/settings/account-sync-settings.tsx
src/components/settings/sync-engine.tsx
src/components/ui/badge.tsx
src/components/ui/button.tsx
src/components/ui/dialog.tsx
src/components/ui/input.tsx
src/components/ui/select.tsx
src/components/ui/toast.tsx
src/hooks/use-categories.ts
src/hooks/use-collections.ts
src/hooks/use-links.ts
src/hooks/use-reminders.ts
src/hooks/use-toast.ts
src/lib/constants.ts
src/lib/db/database.ts
src/lib/db/migrations.ts
src/lib/db/schema.ts
src/lib/import-export/export-data.ts
src/lib/import-export/import-data.ts
src/lib/search/search-links.ts
src/lib/sync/cloud-search.ts
src/lib/sync/library-migration.ts
src/lib/sync/supabase-rest.ts
src/lib/sync/sync-service.ts
src/lib/utils.ts
src/lib/validation/import-schema.ts
src/lib/validation/link-schema.ts
src/providers/app-providers.tsx
src/providers/theme-provider.tsx
src/types/category.ts
src/types/collection.ts
src/types/index.ts
src/types/link.ts
supabase/config.toml
supabase/migrations/20261103000000_pinbox_schema.sql
supabase/pinbox-schema.sql
tests/setup.ts
tests/unit/import-data.test.ts
tests/unit/import-export.test.ts
tests/unit/search-links.test.ts
tests/unit/validation.test.ts
```

## Excluded files and generated content

- `.git/` from the original project; the copy has its own newly initialized `.git/`.
- `.env.local` and all credential files. `.env.example` is preserved.
- `node_modules/`, `.next/`, and `tsconfig.tsbuildinfo`; validation-generated dependencies/build artifacts were removed after checks.
- Unrelated root working documents: `MIGRATION_LOG.md`, `PHASE_4_RELEASE_NOTES.md`, `PRE_PUSH_CHECKLIST.md`, `PROJECT_AUDIT.md`, and `UI_POLISH_PASS_5.md`.
- No backup, export, or temporary files were included. The original `.next/` and `node_modules/` trees, including their logs and caches, were excluded.

The credential-pattern scan found no matches in the included files (excluding the placeholder-only `.env.example`), and `.env.local` is absent from the copy.

## Validation results

| Command | Result |
|---|---|
| `npm ci` | Passed; npm reported 16 moderate audit advisories |
| `npm run typecheck` | Passed |
| `npm test` | Passed — 4 test files, 17 tests |
| `npm run lint` | Passed |
| `npm run build` | Passed |

The initial test invocation identified that `tests/` was missing from the first copy pass. The test directory was added, all four checks were rerun successfully, and the final source comparison includes it.

## Source comparison and differences

- Compared the allowlisted source and required project files by relative path and SHA-256.
- 79 expected files, 79 matching copy files, zero missing files, zero unexpected files, and zero content mismatches.
- All `src/`, `public/`, `supabase/`, `tests/`, and CI workflow files in the selected scope are present and match the original.
- The only intentional differences are the exclusions listed above, this report, and the fresh Git metadata created inside the publishing copy.
