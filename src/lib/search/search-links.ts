import type { LinkItem } from '@/types/link';

export interface SearchOptions {
  query?: string;
  categoryId?: string;
  collectionId?: string;
  platform?: string;
  status?: string;
  showArchived?: boolean;
  remindersOnly?: boolean;
  favoritesOnly?: boolean;
  categoryName?: (id?: string) => string;
  collectionName?: (id?: string) => string;
}

export function searchLinks(links: LinkItem[], options: SearchOptions): LinkItem[] {
  const {
    query, categoryId, collectionId, platform, status, showArchived = false,
    remindersOnly = false, favoritesOnly = false, categoryName, collectionName,
  } = options;
  const q = (query ?? '').trim().toLocaleLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const normalizedId = q.replace(/^#/, '').replace(/^0+(?=\d)/, '');

  return links.filter((item) => {
    if (showArchived ? item.status !== 'archived' : item.status === 'archived') return false;
    if (remindersOnly && (!item.reminder?.enabled || item.reminder.status === 'dismissed')) return false;
    if (favoritesOnly && !item.favorite) return false;
    if (categoryId && item.categoryId !== categoryId) return false;
    if (collectionId && item.collectionId !== collectionId) return false;
    if (platform && platform !== 'all' && item.platform !== platform) return false;
    if (status && status !== 'all' && item.status !== status) return false;
    if (!tokens.length) return true;

    let domain = '';
    try { domain = new URL(item.url).hostname; } catch { /* Keep legacy records searchable. */ }
    const searchableValues = [
      item.title, item.url, domain, item.displayId, item.displayId.replace(/^0+/, ''),
      item.description ?? '', item.notes ?? '', item.purpose ?? '', item.platform,
      ...(item.keywords ?? []), categoryName?.(item.categoryId) ?? '',
      collectionName?.(item.collectionId) ?? '',
    ].map((value) => String(value).toLocaleLowerCase());
    const searchableText = searchableValues.join(' ');

    // Multi-word searches match when every term occurs somewhere in the record.
    // Display IDs also support exact searches such as "#001" and "1".
    if (tokens.length === 1 && (/^#?\d+$/.test(q))) {
      const idMatches = item.displayId.replace(/^0+/, '') === normalizedId;
      if (idMatches) return true;
    }
    return tokens.every((token) => searchableText.includes(token));
  });
}
