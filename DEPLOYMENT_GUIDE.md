# Pinbox deployment guide

This guide prepares a controlled GitHub and Vercel release. It does not create a repository, push code, link a Vercel project, or modify a production Supabase project.

## 1. Local prerequisites

- Node.js 20.19+ (Node.js 22 LTS recommended) and npm
- Git
- A Supabase project only if account sync is being enabled
- Vercel account/project only when deployment is approved

Install and verify locally:

```powershell
npm ci
npm run typecheck
npm test
npm run lint
npm run build
npm audit --omit=dev
```

`npm run security:audit` checks all dependencies, including development tools. Review the current full audit report; CI does not need production credentials.

## 2. Environment configuration

Copy `.env.example` to `.env.local` for local cloud testing. Set only:

| Name | Purpose | Exposure |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key | Public; protected by RLS |

Do not put a service-role key, database password, or other secret in a `NEXT_PUBLIC_` variable. Local-only mode requires neither variable. `.env.local` and `.env.*.local` are ignored by Git.

For Vercel, add the two public variables separately to Development, Preview, and Production environments, using the matching Supabase project for each environment. Redeploy after changing variables. Do not add production credentials to GitHub Actions.

## 3. Supabase setup and checks

1. Create a dedicated non-production Supabase project first.
2. Apply the versioned migration in `supabase/migrations/` using the Supabase CLI, or run the matching `supabase/pinbox-schema.sql` in the SQL Editor.
3. Configure Auth email confirmation, password recovery, and allowed redirect URLs for the intended local and deployed origins.
4. In the SQL Editor, inspect row-level security:

   ```sql
   select c.relname as table_name, c.relrowsecurity as rls_enabled
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname in ('pinbox_links', 'pinbox_categories', 'pinbox_collections');

   select tablename, policyname, roles, cmd, qual, with_check
   from pg_policies
   where schemaname = 'public'
     and tablename in ('pinbox_links', 'pinbox_categories', 'pinbox_collections');
   ```

5. Using two disposable accounts and an anonymous session, verify that each account can read/write only its own records and that anonymous access is denied. These are read/write checks in the non-production project; do not run destructive tests against production.
6. Confirm the application uses only the public key. Never expose a service-role credential to the browser.

`supabase/pinbox-schema.sql` and the migration are maintained as matching SQL entry points. Review both when changing the cloud schema.

## 4. GitHub repository setup

At final inspection, the local `master` branch is unborn and there are no remotes or local branch refs. There is one existing commit reachable only through an internal `refs/agents/...` checkpoint ref; it is an agent-host baseline checkpoint, not a normal branch. Its creation suggests automated session tooling, but the available Git/Windows metadata does not establish who initialized the `.git` directory. Do not delete, move, or overwrite the checkpoint. Confirm its ownership before the first Git operation. If using a genuinely fresh copy without `.git`, initialize that copy only after reviewing all files and confirming no private data is present:

```powershell
git init -b main
```

For this workspace, first inspect the existing state without changing refs:

```powershell
git status --short
git check-ignore .env.local
git ls-files
git remote -v
```

After confirming repository ownership, reviewing all files, and obtaining approval for Git operations, choose the intended public branch name. The current unborn branch is `master`; rename it to `main` before the first commit if `main` is the desired default:

```powershell
git branch -M main
git add .
git status --short
git commit -m "Initial Pinbox release"
```

Review the staged file list before committing. Do not stage `.env.local`, user backups/exports, `node_modules`, `.next`, logs, or local database files. `.env.example` is safe to commit because it contains placeholders only.

Recommended branch strategy:

- Protect `main`; require the GitHub Actions workflow to pass before merging.
- Use short-lived feature/fix branches and pull requests.
- Tag reviewed release commits (for example `v1.0.0`).

Create the GitHub repository manually, then add its URL and push only after explicit approval and after the reviewed initial commit exists:

```powershell
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

No commit, remote operation, or push was performed as part of this stabilization task. The pre-existing agent-host checkpoint is preserved; its initializer and ownership are not established by the available metadata.

## 5. Vercel setup and production release

1. Connect the approved GitHub repository to Vercel.
2. Use the repository root as the project root and the Next.js framework preset.
3. Let Vercel use the lockfile and standard Next.js build command (`npm run build`); do not add a local filesystem dependency.
4. Set environment variables per environment as described above.
5. Verify the matching Supabase Auth redirect allowlist and production RLS policies before enabling account sync.
6. Deploy a Preview first. Verify the production build, local-only flow, signup/login/recovery, migration preview, and sync with disposable data.
7. Promote to Production only after reviewing the Preview and obtaining explicit approval.

## 6. Rollback

For an application regression, use Vercel's deployment history to promote the last known-good deployment. Avoid changing or deleting Supabase data during an application rollback. For database changes, use a separately reviewed forward migration or a verified backup/restore procedure; do not run destructive SQL as an emergency shortcut.

## 7. Post-deployment verification

- App loads over HTTPS and defaults to light mode.
- Local save, edit, search, archive/delete, backup export, and backup import work with Supabase variables absent.
- Browser reload preserves the IndexedDB library.
- Anonymous users cannot access cloud records.
- Two-account RLS tests confirm tenant isolation.
- Auth confirmation and password recovery links return to the correct deployed origin.
- Sync reports meaningful errors and does not remove local data on failure/logout.
- Vercel logs contain no credentials or user tokens.
- Export a backup and document the support/rollback contact.

Browser integration, offline, two-device conflict, live Auth, and live RLS tests are manual release gates; unit tests alone do not verify them.
