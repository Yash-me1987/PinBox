import { db } from '@/lib/db/database';
import { getValidSession, supabaseFetch } from './supabase-rest';
import type { LinkItem } from '@/types/link';
import type { Category } from '@/types/category';
import type { Collection } from '@/types/collection';

type EntityKind = 'links' | 'categories' | 'collections';
type Entity = LinkItem | Category | Collection;
type CloudRow = { id: string; user_id: string; updated_at: string; deleted_at: string | null; payload: Record<string, unknown> };
const kinds: EntityKind[] = ['categories', 'collections', 'links'];
const tableFor: Record<EntityKind, string> = { links: 'pinbox_links', categories: 'pinbox_categories', collections: 'pinbox_collections' };
const SYNC_KEY = 'pinbox-last-sync';
const timeOf = (item: Entity) => Date.parse(('updatedAt' in item ? item.updatedAt : undefined) ?? item.createdAt ?? new Date(0).toISOString());

async function getLocal(kind: EntityKind): Promise<Entity[]> {
  if (kind === 'links') return db.links.toArray();
  if (kind === 'categories') return db.categories.toArray();
  return db.collections.toArray();
}
async function putLocal(kind: EntityKind, item: Entity) {
  if (kind === 'links') await db.links.put(item as LinkItem);
  else if (kind === 'categories') await db.categories.put(item as Category);
  else await db.collections.put(item as Collection);
}
async function deleteLocal(kind: EntityKind, id: string) {
  if (kind === 'links') await db.links.delete(id);
  else if (kind === 'categories') await db.categories.delete(id);
  else await db.collections.delete(id);
}

/**
 * Timestamp-based last-write-wins synchronization. Local mutations are already durable in
 * IndexedDB; updatedAt is the dirty marker, so offline edits need no separate fragile queue.
 * Tombstones are retained until the matching cloud deletion has been acknowledged.
 */

async function fetchAllCloudRows(table: string, userId: string): Promise<CloudRow[]> {
  const rows: CloudRow[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const page = await supabaseFetch<CloudRow[]>(table, 'GET', {
      query: `select=id,user_id,updated_at,deleted_at,payload&user_id=eq.${encodeURIComponent(userId)}&order=updated_at.desc`,
      range: { from: offset, to: offset + pageSize - 1 },
    });
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  return rows;
}

async function syncKind(kind: EntityKind, userId: string) {
  const table = tableFor[kind];
  const [local, tombstones, remote] = await Promise.all([
    getLocal(kind),
    db.syncTombstones.where('kind').equals(kind).toArray(),
    fetchAllCloudRows(table, userId),
  ]);
  const localById = new Map(local.map(item => [item.id, item]));
  const tombstoneById = new Map(tombstones.map(t => [t.entityId, t]));
  const remoteById = new Map(remote.map(row => [row.id, row]));
  const outgoing = new Map<string, CloudRow>();
  let uploaded = 0;
  let downloaded = 0;
  let deleted = 0;

  // Resolve local deletion markers against cloud state. A deletion wins timestamp ties.
  for (const tombstone of tombstones) {
    const cloud = remoteById.get(tombstone.entityId);
    const localDeletedAt = Date.parse(tombstone.deletedAt);
    const cloudChangedAt = cloud ? Date.parse(cloud.updated_at) : -1;
    const cloudDeletedAt = cloud?.deleted_at ? Date.parse(cloud.deleted_at) : -1;
    if (!cloud || (cloudDeletedAt < 0 && localDeletedAt >= cloudChangedAt) || (cloudDeletedAt >= 0 && localDeletedAt > cloudDeletedAt)) {
      outgoing.set(tombstone.entityId, {
        id: tombstone.entityId, user_id: userId, updated_at: tombstone.deletedAt,
        deleted_at: tombstone.deletedAt, payload: {},
      });
    } else {
      // A newer cloud edit/deletion wins; clear this stale local deletion marker.
      await db.syncTombstones.delete(tombstone.id);
    }
  }

  for (const item of local) {
    if (tombstoneById.has(item.id)) continue;
    const cloud = remoteById.get(item.id);
    const localTime = timeOf(item);
    const cloudTime = cloud ? Date.parse(cloud.updated_at) : -1;
    if (!cloud || (!cloud.deleted_at && localTime > cloudTime)) {
      outgoing.set(item.id, {
        id: item.id, user_id: userId, updated_at: new Date(localTime).toISOString(),
        deleted_at: null, payload: item as unknown as Record<string, unknown>,
      });
      continue;
    }
    if (cloud.deleted_at && Date.parse(cloud.deleted_at) >= localTime) {
      await deleteLocal(kind, item.id);
      await db.syncTombstones.put({ id: `${kind}:${item.id}`, kind, entityId: item.id, deletedAt: cloud.deleted_at });
      deleted++;
    } else if (!cloud.deleted_at && cloudTime >= localTime) {
      // Cloud wins equal timestamps to avoid two devices endlessly replacing identical revisions.
      await putLocal(kind, cloud.payload as unknown as Entity);
      downloaded++;
    } else if (cloud.deleted_at && localTime > Date.parse(cloud.deleted_at)) {
      // A genuinely newer local edit restores a previously deleted cloud record.
      outgoing.set(item.id, {
        id: item.id, user_id: userId, updated_at: new Date(localTime).toISOString(),
        deleted_at: null, payload: item as unknown as Record<string, unknown>,
      });
    }
  }

  // Download records absent locally. Cloud tombstones are persisted locally to prevent resurrection.
  // Cache only the 500 most recently updated cloud-only rows on this device.
  // The full cloud index above is still consulted for conflict safety, so older local records
  // are never mistaken for missing cloud records and accidentally overwrite newer data.
  const cacheableRemoteIds = new Set(remote.slice(0, 500).map(row => row.id));
  for (const row of remote) {
    if (!cacheableRemoteIds.has(row.id) || localById.has(row.id) || tombstoneById.has(row.id)) continue;
    if (row.deleted_at) {
      await db.syncTombstones.put({ id: `${kind}:${row.id}`, kind, entityId: row.id, deletedAt: row.deleted_at });
      continue;
    }
    await putLocal(kind, row.payload as unknown as Entity);
    downloaded++;
  }

  if (outgoing.size) {
    const rows = [...outgoing.values()];
    await supabaseFetch<CloudRow[]>(table, 'POST', {
      query: 'on_conflict=user_id,id', body: rows,
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    uploaded += rows.length;
    // Clear only tombstones whose cloud write completed successfully.
    const sentDeletes = rows.filter(row => row.deleted_at);
    for (const row of sentDeletes) {
      await db.syncTombstones.delete(`${kind}:${row.id}`);
    }
  }
  return { uploaded, downloaded, deleted };
}

let inFlight: Promise<SyncResult> | null = null;
export interface SyncResult { uploaded: number; downloaded: number; deleted: number; syncedAt: string }

export async function syncLibrary(): Promise<SyncResult> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const session = await getValidSession();
    let uploaded = 0; let downloaded = 0; let deleted = 0;
    for (const kind of kinds) {
      const result = await syncKind(kind, session.user.id);
      uploaded += result.uploaded; downloaded += result.downloaded; deleted += result.deleted;
    }
    const syncedAt = new Date().toISOString();
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SYNC_KEY, syncedAt);
      window.dispatchEvent(new CustomEvent('pinbox-sync-complete', { detail: { uploaded, downloaded, deleted, syncedAt } }));
    }
    return { uploaded, downloaded, deleted, syncedAt };
  })();
  try { return await inFlight; } finally { inFlight = null; }
}

export function getLastSyncTime() {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(SYNC_KEY);
}

export function isSyncing() { return inFlight !== null; }
