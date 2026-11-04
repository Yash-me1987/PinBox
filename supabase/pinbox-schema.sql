-- Run this script in Supabase Dashboard > SQL Editor.
-- RLS isolates each user's records. Never use the service_role key in the browser.
create table if not exists public.pinbox_links (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null,
  deleted_at timestamptz null,
  payload jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);
create table if not exists public.pinbox_categories (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null,
  deleted_at timestamptz null,
  payload jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);
create table if not exists public.pinbox_collections (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null,
  deleted_at timestamptz null,
  payload jsonb not null default '{}'::jsonb,
  primary key (user_id, id)
);

alter table public.pinbox_links enable row level security;
alter table public.pinbox_categories enable row level security;
alter table public.pinbox_collections enable row level security;

drop policy if exists "Users manage their own Pinbox links" on public.pinbox_links;
create policy "Users manage their own Pinbox links" on public.pinbox_links for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage their own Pinbox categories" on public.pinbox_categories;
create policy "Users manage their own Pinbox categories" on public.pinbox_categories for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage their own Pinbox collections" on public.pinbox_collections;
create policy "Users manage their own Pinbox collections" on public.pinbox_collections for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on public.pinbox_links, public.pinbox_categories, public.pinbox_collections from anon;
grant select, insert, update, delete on public.pinbox_links, public.pinbox_categories, public.pinbox_collections to authenticated;

-- Indexes support per-user listing and incremental synchronization queries.
create index if not exists pinbox_links_user_updated_idx on public.pinbox_links (user_id, updated_at desc);
create index if not exists pinbox_categories_user_updated_idx on public.pinbox_categories (user_id, updated_at desc);
create index if not exists pinbox_collections_user_updated_idx on public.pinbox_collections (user_id, updated_at desc);
