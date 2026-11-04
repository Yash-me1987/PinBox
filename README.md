# Pinbox

Pinbox is a local-first saved-link library built with Next.js App Router, TypeScript, Tailwind CSS, shadcn-style components, and Dexie/IndexedDB. Link data is stored in the browser on this device.

## Requirements

- Node.js 20.19 or newer (Node.js 22 LTS is recommended)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js (normally http://localhost:3000).

## Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Run the checks after installing dependencies. A successful build does not replace browser testing of IndexedDB persistence, saving, editing, filtering, reminders, and backup/restore.

## Current functionality

- Local IndexedDB storage via Dexie
- HTTP/HTTPS URL validation and duplicate checks
- Quick Save with title, description, keywords, category, collection, purpose, notes, review status, favorite, and optional reminder
- Search across link metadata and Display IDs
- Distinct All Saved, Recently Added, Favorites, Unreviewed, Collections, Categories, Reminders, In Progress, Archived, and Settings views
- Link detail editing, archive, delete, and favorite actions
- Category and collection management
- Light, dark, and system theme preferences
- Grid and list display modes
- JSON backup export/import

## Data and privacy

The app stores links in IndexedDB in the current browser profile. Clearing browser site data can remove this library, so export a JSON backup periodically. Cloud synchronization is optional and requires Supabase configuration; local-only use works without it. AI metadata extraction is not enabled.

## Configuration

The project uses `next.config.mjs` (not `next.config.ts`) to avoid the unsupported configuration-format error encountered in the earlier local setup. `supabase/migrations/` contains the versioned SQL migration; `supabase/pinbox-schema.sql` is the SQL Editor convenience copy.

## Optional account and multi-device sync

Pinbox remains local-first: the app works without a Supabase account, and the current browser's IndexedDB remains its local working copy. Cloud sync is opt-in.

### Configure Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/pinbox-schema.sql`.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using the project's public API values.
4. Restart the Next.js development server after changing environment variables.
5. In Pinbox Settings, create an account or sign in, then select **Sync now**. If email confirmation is enabled, confirm your address before signing in.

Only the public anon/publishable key belongs in `.env.local`; never put a Supabase service-role key in client-side code. The SQL enables row-level security and restricts each table to the authenticated owner. The app stores session tokens in browser localStorage; signing out removes the local session but does not delete local library records.

### Sync behavior and current limitations

- Local-only use does not require network access or an account.
- First sign-in merges local and cloud rows by stable record ID. Records newer by `updatedAt` win; on equal timestamps the cloud copy wins. Unique records from either side are retained.
- Links, categories, and collections are synchronized. Local deletions are recorded as tombstones and propagated on sync.
- While signed in, the app attempts sync every 60 seconds while open and when the browser fires its `online` event. **This is not background sync while the browser is closed.**
- Sync is currently a best-effort last-write-wins merge, not a full offline operation queue. Keep JSON backups before using it with important data. Test simultaneous edits on two devices before relying on it as the only copy.
- Browser-local preferences such as theme and default view are not synchronized.
