import type { LinkItem } from '@/types/link';
import { supabaseFetch } from './supabase-rest';
import { db } from '@/lib/db/database';

type CloudLinkRow = { id: string; payload: LinkItem; updated_at: string; deleted_at: string | null };

/** Search older cloud-only records without downloading the whole account library. */
export async function searchCloudLinks(query: string, limit = 100): Promise<LinkItem[]> {
  const tokens = [...new Set(query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean))].slice(0, 6);
  if (!tokens.length) return [];
  const searchableFields = ['title', 'url', 'description', 'notes'];
  const clauses = tokens.map((token) => {
    const safe = token.replace(/[(),]/g, ' ').replace(/\*/g, ' ').trim();
    const pattern = `*${safe}*`;
    return `or(${searchableFields.map((field) => `payload->>${field}.ilike.${pattern}`).join(',')})`;
  });
  const params = new URLSearchParams();
  params.set('select', 'id,payload,updated_at,deleted_at');
  params.set('deleted_at', 'is.null');
  params.set('and', `(${clauses.join(',')})`);
  params.set('order', 'updated_at.desc');
  params.set('limit', String(Math.max(1, Math.min(limit, 100))));
  const rows = await supabaseFetch<CloudLinkRow[]>('pinbox_links', 'GET', { query: params.toString() });
  const results = rows.filter((row) => row.payload && !row.deleted_at).map((row) => row.payload);
  // Cache cloud-only search hits locally so opening/editing them continues to work offline.
  await db.transaction('rw', db.links, async () => {
    for (const item of results) {
      const existing = await db.links.get(item.id);
      if (!existing) await db.links.put(item);
    }
  });
  return results;
}
