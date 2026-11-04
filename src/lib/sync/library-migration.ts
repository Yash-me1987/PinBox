import { db } from '@/lib/db/database';
import { getValidSession, supabaseFetch } from './supabase-rest';
import type { LinkItem } from '@/types/link';
import type { Category } from '@/types/category';
import type { Collection } from '@/types/collection';

type Kind = 'links' | 'categories' | 'collections';
type LocalRecord = LinkItem | Category | Collection;
type CloudRow = { id: string; deleted_at: string | null };
const TABLES: Record<Kind, string> = {
  links: 'pinbox_links', categories: 'pinbox_categories', collections: 'pinbox_collections',
};

export interface MigrationPreview {
  links: { local: number; cloud: number; toUpload: number; alreadyPresent: number };
  categories: { local: number; cloud: number; toUpload: number; alreadyPresent: number };
  collections: { local: number; cloud: number; toUpload: number; alreadyPresent: number };
  totalToUpload: number;
  generatedAt: string;
}

async function readLocal(kind: Kind): Promise<LocalRecord[]> {
  if (kind === 'links') return db.links.toArray();
  if (kind === 'categories') return db.categories.toArray();
  return db.collections.toArray();
}

async function readCloud(kind: Kind, userId: string): Promise<CloudRow[]> {
  return supabaseFetch<CloudRow[]>(TABLES[kind], 'GET', {
    query: `select=id,deleted_at&user_id=eq.${encodeURIComponent(userId)}`,
  });
}

/** Read-only preview. Does not modify either the local or cloud library. */
export async function previewLocalLibraryMigration(): Promise<MigrationPreview> {
  const session = await getValidSession();
  const result = {} as MigrationPreview;
  for (const kind of ['links', 'categories', 'collections'] as Kind[]) {
    const [local, cloud] = await Promise.all([readLocal(kind), readCloud(kind, session.user.id)]);
    const cloudIds = new Set(cloud.map(row => row.id));
    const missing = local.filter(item => !cloudIds.has(item.id));
    const existing = local.length - missing.length;
    result[kind] = { local: local.length, cloud: cloud.length, toUpload: missing.length, alreadyPresent: existing };
  }
  result.totalToUpload = result.links.toUpload + result.categories.toUpload + result.collections.toUpload;
  result.generatedAt = new Date().toISOString();
  return result;
}

/**
 * Upload only records whose stable IDs are not present in the user's cloud library.
 * Existing cloud records (including cloud tombstones) are never overwritten.
 * Re-run preview immediately before migration to reduce the race window.
 */
export async function migrateLocalLibraryToCloud(expectedPreview?: MigrationPreview) {
  const session = await getValidSession();
  const preview = await previewLocalLibraryMigration();
  if (expectedPreview && (['links', 'categories', 'collections'] as Kind[]).some(kind =>
    expectedPreview[kind].local !== preview[kind].local || expectedPreview[kind].cloud !== preview[kind].cloud || expectedPreview[kind].toUpload !== preview[kind].toUpload
  )) {
    throw new Error('Your local or cloud library changed since the preview. Please preview the migration again before uploading.');
  }
  let uploaded = 0;
  let skipped = 0;
  for (const kind of ['categories', 'collections', 'links'] as Kind[]) {
    const [local, cloud] = await Promise.all([readLocal(kind), readCloud(kind, session.user.id)]);
    const cloudIds = new Set(cloud.map(row => row.id));
    const missing = local.filter(item => !cloudIds.has(item.id));
    skipped += local.length - missing.length;
    if (!missing.length) continue;
    const now = new Date().toISOString();
    const rows = missing.map(item => ({
      id: item.id,
      user_id: session.user.id,
      updated_at: ('updatedAt' in item && item.updatedAt) ? item.updatedAt : item.createdAt || now,
      deleted_at: null,
      payload: item,
    }));
    // Ignore duplicate primary keys if another device inserts one after our read. Never merge/overwrite.
    await supabaseFetch<unknown>(TABLES[kind], 'POST', {
      query: 'on_conflict=user_id,id', body: rows,
      prefer: 'resolution=ignore-duplicates,return=minimal',
    });
    uploaded += missing.length;
  }
  return { uploaded, skipped, preview };
}
