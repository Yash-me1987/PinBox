'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import { LinkItem, ReviewStatus } from '@/types/link';
import { normalizeUrl, detectPlatform, generateDisplayId } from '@/lib/utils';

export function useLinks() {
  const liveLinks = useLiveQuery(() => db.links.orderBy('createdAt').reverse().toArray());
  const links = liveLinks ?? [];

  const addLink = async (data: Partial<LinkItem> & { url: string }) => {
    const rawUrl = data.url.trim();
    let parsedUrl: URL;
    try { parsedUrl = new URL(rawUrl); } catch { throw new Error('INVALID_URL'); }
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('INVALID_URL');
    const normUrl = normalizeUrl(parsedUrl.toString());
    
    // Race-condition prevention with transaction locking
    return await db.transaction('rw', db.links, async () => {
      const existing = await db.links.where('normalizedUrl').equals(normUrl).first();
      if (existing) {
        throw new Error(`DUPLICATE_URL:${existing.id}`);
      }

      // Display ID uniqueness ensuring non-reuse of deleted IDs by checking max displayId
      const allLinks = await db.links.toArray();
      const maxId = allLinks.reduce((max, l) => Math.max(max, parseInt(l.displayId || '0', 10)), 0);
      const displayId = generateDisplayId(maxId + 1);

      const id = crypto.randomUUID();
      const platform = detectPlatform(data.url);
      const now = new Date().toISOString();

      const newLink: LinkItem = {
        id,
        displayId,
        url: parsedUrl.toString(),
        normalizedUrl: normUrl,
        title: data.title?.trim() || parsedUrl.hostname.replace(/^www\./, ''),
        description: data.description || '',
        keywords: [...new Set((data.keywords || []).map(k => k.trim()).filter(Boolean))],
        platform,
        categoryId: data.categoryId,
        collectionId: data.collectionId,
        purpose: data.purpose,
        notes: data.notes || '',
        status: data.status || 'unreviewed',
        createdAt: now,
        updatedAt: now,
        favorite: Boolean(data.favorite),
        reminder: data.reminder,
      };

      await db.links.add(newLink);
      return newLink;
    });
  };

  const updateLink = async (id: string, updates: Partial<LinkItem>) => {
    const now = new Date().toISOString();
    const safeUpdates = { ...updates };
    if (updates.url) {
      let parsed: URL; try { parsed = new URL(updates.url.trim()); } catch { throw new Error('INVALID_URL'); }
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('INVALID_URL');
      const normalizedUrl = normalizeUrl(parsed.toString());
      Object.assign(safeUpdates, { url: parsed.toString(), normalizedUrl });
    }
    if (updates.keywords) safeUpdates.keywords = [...new Set(updates.keywords.map(k => k.trim()).filter(Boolean))];
    if (updates.title !== undefined) safeUpdates.title = updates.title.trim();
    await db.transaction('rw', db.links, async () => {
      if (safeUpdates.normalizedUrl) {
        const duplicate = await db.links.where('normalizedUrl').equals(safeUpdates.normalizedUrl).first();
        if (duplicate && duplicate.id !== id) throw new Error(`DUPLICATE_URL:${duplicate.id}`);
      }
      const exists = await db.links.get(id);
      if (!exists) throw new Error('LINK_NOT_FOUND');
      if (updates.title !== undefined && !updates.title.trim()) {
        safeUpdates.title = updates.url ? new URL(updates.url).hostname.replace(/^www\./, '') : exists.title;
      }
      await db.links.update(id, { ...safeUpdates, updatedAt: now });
    });
  };

  const deleteLink = async (id: string) => {
    await db.transaction('rw', db.links, db.syncTombstones, async () => {
      await db.links.delete(id);
      await db.syncTombstones.put({ id: `links:${id}`, kind: 'links', entityId: id, deletedAt: new Date().toISOString() });
    });
  };

  const setStatus = async (id: string, status: ReviewStatus) => {
    await updateLink(id, {
      status,
      archivedAt: status === 'archived' ? new Date().toISOString() : undefined,
    });
  };

  return {
    links,
    addLink,
    updateLink,
    deleteLink,
    setStatus,
    isLoading: liveLinks === undefined,
  };
}
