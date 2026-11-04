

## Core functionality and local data

Pinbox currently stores its library in IndexedDB via Dexie in the current browser profile. No cloud account or cross-device synchronization is configured yet. Export a JSON backup before moving browsers or devices.

### Implemented reliability work

- Multi-term search across titles, URLs/domains, display IDs, descriptions, notes, keywords, purposes, categories, and collections.
- URL normalization ignores fragments and default HTTP/HTTPS ports while preserving case-sensitive path and query values.
- Link edits validate HTTP/HTTPS URLs and check duplicate normalized URLs inside the write transaction.
- Reminders are ordered by due date and invalid reminder dates are ignored in date-based lists.
- Archived links can be restored from the Archived view.
- JSON backups are schema-validated before changes; Merge skips duplicate/conflicting links, while Replace is an explicit destructive action. Imports use one IndexedDB transaction so failed writes roll back.
- The supported Next.js config is `next.config.mjs`; the duplicate unsupported `next.config.ts` has been removed.

### Local verification

Run `npm ci`, `npm run typecheck`, `npm run test`, `npm run lint`, and `npm run build`. Automated checks must be executed in an environment with dependencies installed.
