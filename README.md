# Pinbox

**A local-first library for saving, organizing, and finding useful links.**

Pinbox keeps links and their notes in your browser, with optional Supabase accounts and cloud synchronization when you want access on another device.

[![Next.js](https://img.shields.io/badge/Next.js-App_Router-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

## Overview

Pinbox is a personal library for links you want to revisit: videos, social posts, articles, references, and other web pages. Save a URL with context, group it into categories or collections, then find it later with search and filters.

The default library lives in IndexedDB in the browser profile where it was created. This makes local use independent of an account or cloud connection, but also means that browser data can be lost if site storage is cleared or the profile is removed. Export backups regularly.

Cloud features are optional. A Supabase account can back up library records and synchronize them between devices, while the browser keeps its own local working copy. Cloud sync is best-effort; see [Local-first and cloud behavior](#local-first-and-cloud-behavior) for its limits.

## Features

### Save and organize

- Save HTTP and HTTPS URLs with a title, description, notes, keywords, purpose, category, collection, and review status.
- Identify common platforms, including YouTube, Instagram, TikTok, Pinterest, Reddit, X, and GitHub.
- Prevent duplicate URLs in the local library after URL normalization.
- Manage categories and collections independently.
- Mark links as favorites, archive or restore them, and permanently delete them.
- Set a reminder date for a link and review active reminders in a dedicated view sorted by due date.

### Find and revisit

- Search local links by title, URL/domain, display ID, description, notes, keywords, purpose, category, and collection. Multi-word searches match when every term appears somewhere in a record.
- Filter by platform, review status, category, and collection; use dedicated views for recently added links, favorites, unreviewed links, in-progress links, reminders, and archived links.
- Switch between grid and list layouts.
- When signed in and online, search for older records in the cloud library that are not currently cached on this device. Cloud search has narrower searchable fields and a capped result count; see [Cloud search and cache](#cloud-search-and-cache).

### Keep and restore your library

- Export links, categories, and collections to a JSON backup.
- Import a backup in **Merge** mode, which skips duplicate or conflicting links, or **Replace** mode, which replaces the local library after validation.
- Use light, dark, or system theme preferences and a responsive interface designed for different screen sizes.

### Optional account and synchronization

- Create an account with email and password, sign in, reset a password, or sign out.
- Preview a local-to-cloud migration and explicitly confirm it before enabling synchronization on that device.
- Synchronize links, categories, collections, and deletions through Supabase.

## Screenshots

Screenshots of the application are not included yet. Add genuine captures here when they are available; no product screenshots are currently provided in the repository.

## Architecture

```mermaid
flowchart LR
    Browser[Browser] --> Next[Next.js App Router]
    Next --> UI[React components and hooks]
    UI --> Local[(Dexie / IndexedDB)]
    UI --> Auth[Supabase Auth REST API]
    UI --> Sync[Migration and sync services]
    Sync <--> Local
    Sync <--> Cloud[(Supabase PostgreSQL via REST)]
    UI --> ImportExport[JSON import and export]
    ImportExport <--> Local
    ImportExport --> Validation[Zod backup validation]
    Auth --> SupabaseAuth[Supabase Auth]
```

- The Next.js App Router serves the application; React components provide the interface, and hooks connect screens to local data.
- Dexie manages IndexedDB tables for links, categories, collections, and synchronization deletion markers. `dexie-react-hooks` updates views as local data changes.
- Account and database requests use browser-side Supabase REST helpers rather than the Supabase JavaScript client.
- The migration service previews local and cloud record counts and uploads records with IDs missing from the cloud. The sync service reconciles local and cloud records by timestamps and retains deletion markers (tombstones).
- Local search filters the browser library. A separate cloud-search request can find selected fields in older remote links without downloading the full cloud library.
- Backup imports are checked against Zod schemas and additional URL, ID, duplicate, and category/collection relationship constraints before writing to IndexedDB.

## Tech stack

| Technology | Role |
|---|---|
| Next.js App Router | Application framework and production web server |
| React | Interactive application interface |
| TypeScript | Static typing for application code |
| Tailwind CSS | Utility-first styling and responsive layouts |
| Dexie and `dexie-react-hooks` | IndexedDB persistence and reactive local queries |
| Supabase Auth and PostgreSQL | Optional email/password accounts and cloud data, accessed through REST |
| Zod | Runtime validation of imported backup data |
| Vitest and `fake-indexeddb` | Unit tests, including browser database behavior |
| ESLint | Source-code linting |

## Getting started

### Prerequisites

- Node.js 20.19 or newer (Node.js 22 is recommended)
- npm
- Git

### Clone and run

The repository URL below is the URL configured as this repository's Git remote.

**Windows PowerShell**

```powershell
git clone https://github.com/Yash-me1987/PinBox.git
Set-Location PinBox
npm ci
npm run dev
```

**macOS, Linux, or another terminal**

```sh
git clone https://github.com/Yash-me1987/PinBox.git
cd PinBox
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local-only use requires no environment variables or Supabase project.

To enable account and cloud features, configure Supabase as described in [Environment variables](#environment-variables) and [Local-first and cloud behavior](#local-first-and-cloud-behavior), then restart the development server.

## Environment variables

No environment variables are required for local-only use. Both variables below are required for account and cloud functionality:

| Variable | Required for | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Auth and cloud requests | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth and cloud requests | Your project's public anon/publishable key |

Copy the example file before adding your project values:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env.local
```

**macOS, Linux, or another terminal**

```sh
cp .env.example .env.local
```

Replace the example placeholders in `.env.local` with the values from your Supabase project's API settings. These `NEXT_PUBLIC_` values are exposed to browser code; the anon/publishable key is intended for public client use and relies on correctly configured Row Level Security (RLS). **Never put a Supabase `service_role` key or other privileged secret in a `NEXT_PUBLIC_` variable, source code, or a client-side environment file.** Keep `.env.local` private and out of version control.

For the database, run [`supabase/pinbox-schema.sql`](./supabase/pinbox-schema.sql) in the Supabase SQL Editor. The versioned equivalent is in [`supabase/migrations/`](./supabase/migrations/).

## Development commands

Run these from the repository root:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm run test` | Run the Vitest unit-test suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run lint` | Lint the project with ESLint |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build locally |
| `npm run security:audit` | Check project dependencies against npm's vulnerability advisories |

## Project structure

```text
.
├── .github/
│   └── workflows/       # CI checks
├── public/              # Static assets and application logos
├── src/
│   ├── app/             # Next.js App Router entry points and styles
│   ├── components/      # Application, link, settings, and UI components
│   ├── hooks/           # Local library and reminder hooks
│   ├── lib/             # Database, search, validation, import/export, sync
│   ├── providers/       # Theme and application providers
│   └── types/           # Shared TypeScript types
├── supabase/
│   ├── migrations/      # Versioned database schema
│   └── pinbox-schema.sql
├── tests/
│   └── unit/            # Vitest unit tests
├── .env.example
├── package.json
└── README.md
```

## Local-first and cloud behavior

### Local library

Links, categories, and collections are stored in the browser's IndexedDB database using Dexie. Local saving, editing, search, and organization do not require a Pinbox account or Supabase configuration. The app does not include a service worker or promise that its pages and assets are available offline; local operations work when the application is open and available in the browser.

Browser storage is not a substitute for a backup. Clearing site data or removing a browser profile can remove the local library. Export a JSON backup before changing devices or browsers and keep it somewhere separate from the browser.

### Account setup and migration

Account mode uses Supabase email/password authentication. After signing in, review the migration preview and confirm it to enable sync on that browser. Migration uploads local records whose IDs are not already present in the cloud. Existing cloud records, including deletion markers, are not overwritten by the migration, and local records are not deleted. A matching ID is treated as already present, even if its local and cloud content differs; review this behavior before combining libraries.

### Synchronization and offline limitations

- IndexedDB remains the local working copy. Sync is not a transaction spanning devices or a guaranteed backup service.
- When sync is enabled, the application attempts synchronization while online when the page loads, regains focus or visibility, receives an `online` event, and at intervals while the page is open and visible. It does not run in the background after the browser is closed.
- The sync service uses timestamp-based last-write-wins reconciliation; the cloud record wins equal-time conflicts. Deletions are propagated using tombstones. This is not a user-resolvable conflict history or a complete offline operation queue.
- Local changes remain in IndexedDB if the network is unavailable; synchronization retries on a later trigger. Cloud changes are not available offline unless they are already on the device.
- Only the 500 most recently updated cloud-only records per entity are downloaded into the local library during a sync. The service still consults the cloud index for conflict handling, but this does not mean every cloud record is locally cached.
- Theme and default grid/list preferences are stored per browser and are not synchronized.
- Sign-out removes the local authentication session; it does not remove local library records.

Test migration and simultaneous edits on multiple devices with non-essential data before relying on cloud sync for important records. Keep independent JSON backups.

### Cloud search and cache

Local search can match titles, URLs/domains, display IDs, descriptions, notes, keywords, purposes, platforms, categories, and collections. Cloud search is narrower: it searches title, URL, description, and notes for up to six query terms and returns at most 100 results per request. Cloud hits not already stored locally are cached on the device. Cloud search requires a signed-in, online account with migration confirmed and does not provide unlimited or comprehensive full-text search.

## Data import and export

The backup controls in Settings export the local links, categories, and collections as a versioned JSON file. The export does not include account credentials or the browser's theme and view preferences.

Imports support two modes:

- **Merge** keeps existing local data and adds eligible backup records. Duplicate link IDs or normalized URLs are skipped. Category and collection name matches are reused; conflicting or invalid relationships are skipped.
- **Replace** clears and replaces the local links, categories, and collections with the validated backup. The interface asks for confirmation before replacing.

The importer validates the JSON shape, supported backup version, HTTP/HTTPS URLs, duplicate records, and category/collection references before changing data. Writes run in a database transaction. Invalid backups are rejected without applying partial data. Export a current backup before importing an unfamiliar file or using Replace.

Import and export operate on the **local** library. They do not directly update cloud records; a separately enabled sync may later reconcile local changes.

## Security

- Configure only the public Supabase URL and anon/publishable key in browser-exposed environment variables. Never expose a service-role key.
- The supplied SQL schema enables RLS on the links, categories, and collections tables and defines authenticated-user policies scoped to `auth.uid()`. Review these policies and your Supabase project settings before accepting real user data.
- Supabase access tokens and refresh tokens are stored in browser `localStorage`. Anyone with access to the browser profile or same-origin script execution may be able to access browser storage.
- Pinbox stores the local library in IndexedDB and does not encrypt it in the application. Exported JSON backups are also not encrypted by Pinbox; store them accordingly.
- Authentication and cloud access require appropriate Supabase configuration. Do not treat local browser storage or a JSON export as protected backup storage.
- No dedicated security contact or disclosure policy is currently specified. Do not post sensitive vulnerability details in a public issue; maintainers should provide a private reporting channel.

## Testing

The repository includes Vitest unit tests for import/export, search, and validation, with `fake-indexeddb` available for database tests. The GitHub Actions workflow runs type checking, unit tests, ESLint, and a production build on Node.js 22 for pushes, pull requests, and manual dispatch.

Run the local checks with:

```sh
npm run typecheck
npm run test
npm run lint
npm run build
```

These checks do not constitute comprehensive browser, real-network offline, Supabase integration, or multi-device conflict testing. Exercise those scenarios separately before depending on cloud behavior.

## Deployment

The application can be deployed from GitHub to a Next.js-compatible host such as Vercel. For cloud features, provision a Supabase project, apply the schema, and configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the host's environment settings. Local-only deployments do not need those values.

Configure preview deployments with the same build settings and the appropriate Supabase project/environment. Add production environment variables to the production environment and deploy the intended production branch only after the build and cloud configuration have been checked. The repository does not include a deployment guide or establish that a Vercel or Supabase deployment is already configured.

## Roadmap

### Implemented

The local library, link organization and search, JSON backup/restore, theme options, account flows, explicit local-to-cloud migration, Supabase synchronization, and limited cloud search are implemented as described above.

### Further work

No dated release roadmap is published. Remaining validation includes browser-level workflows, real Supabase integration, network interruption and recovery, and concurrent multi-device edits. Potential future work includes richer conflict resolution and broader cloud search; these are not currently implemented or committed features.

## Contributing

Contributions are welcome:

1. Fork the repository and create a focused branch, for example `git switch -c feat/short-description`.
2. Make a change that stays within the scope of the issue or proposal.
3. Run the relevant checks from [Development commands](#development-commands).
4. Open a pull request describing the change, its user impact, and the checks you ran.

For changes to cloud behavior, include details about the migration, RLS, and synchronization implications. Avoid including real credentials or private user data in issues, tests, or pull requests.

## License

No license is currently specified in this repository. Do not assume that the code is available for use, modification, or redistribution under an open-source license.

## Acknowledgments

Pinbox is built with the open-source projects listed in [Tech stack](#tech-stack). Thank you to their maintainers and contributors.
