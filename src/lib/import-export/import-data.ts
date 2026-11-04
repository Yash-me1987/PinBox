import { db } from '@/lib/db/database';
import { importBackupSchema } from '@/lib/validation/import-schema';
import { normalizeUrl, isValidUrl } from '@/lib/utils';

export async function importLibraryJSON(jsonString: string, mode: 'merge' | 'replace'): Promise<{ importedCount: number; skippedCount: number }> {
  let parsed: unknown;
  try { parsed = JSON.parse(jsonString); }
  catch { throw new Error('This file is not valid JSON.'); }
  const validated = importBackupSchema.safeParse(parsed);
  if (!validated.success) throw new Error('This file is not a valid supported Pinbox backup. No data was changed.');
  const { links: rawLinks, categories = [], collections = [] } = validated.data.data;

  const categoryIds = new Set(categories.map((item) => item.id));
  const collectionIds = new Set(collections.map((item) => item.id));
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  const links = rawLinks.map((item) => {
    if (!isValidUrl(item.url)) throw new Error(`Backup contains an invalid URL for ${item.displayId}. No data was changed.`);
    if (seenIds.has(item.id)) throw new Error(`Backup contains duplicate link IDs. No data was changed.`);
    seenIds.add(item.id);
    const normalizedUrl = normalizeUrl(item.url);
    if (seenUrls.has(normalizedUrl)) throw new Error(`Backup contains duplicate URLs. No data was changed.`);
    seenUrls.add(normalizedUrl);
    return { ...item, normalizedUrl, keywords: [...new Set((item.keywords ?? []).map((keyword) => keyword.trim()).filter(Boolean))] };
  });
  for (const item of links) {
    if (item.categoryId && !categoryIds.has(item.categoryId)) throw new Error(`Backup contains a link assigned to a missing category (${item.displayId}). No data was changed.`);
    if (item.collectionId && !collectionIds.has(item.collectionId)) throw new Error(`Backup contains a link assigned to a missing collection (${item.displayId}). No data was changed.`);
  }
  if (new Set(categories.map((x) => x.name.trim().toLocaleLowerCase())).size !== categories.length) throw new Error('Backup contains duplicate category names. No data was changed.');
  if (new Set(collections.map((x) => x.name.trim().toLocaleLowerCase())).size !== collections.length) throw new Error('Backup contains duplicate collection names. No data was changed.');

  let importedCount = 0;
  let skippedCount = 0;
  await db.transaction('rw', [db.links, db.categories, db.collections], async () => {
    if (mode === 'replace') {
      await db.links.clear(); await db.categories.clear(); await db.collections.clear();
      await db.categories.bulkAdd(categories); await db.collections.bulkAdd(collections); await db.links.bulkAdd(links);
      importedCount = links.length;
      return;
    }

    const [existingLinks, existingCategories, existingCollections] = await Promise.all([db.links.toArray(), db.categories.toArray(), db.collections.toArray()]);
    const categoryNames = new Map(existingCategories.map((x) => [x.name.trim().toLocaleLowerCase(), x.id]));
    const collectionNames = new Map(existingCollections.map((x) => [x.name.trim().toLocaleLowerCase(), x.id]));
    const availableCategoryIds = new Set(existingCategories.map((x) => x.id));
    const availableCollectionIds = new Set(existingCollections.map((x) => x.id));
    const categoryIdMap = new Map<string, string>();
    const collectionIdMap = new Map<string, string>();
    const categoriesToAdd = categories.filter((item) => {
      const nameKey = item.name.trim().toLocaleLowerCase();
      const sameNameId = categoryNames.get(nameKey);
      if (sameNameId) { categoryIdMap.set(item.id, sameNameId); return false; }
      if (availableCategoryIds.has(item.id)) return false;
      categoryIdMap.set(item.id, item.id); categoryNames.set(nameKey, item.id); availableCategoryIds.add(item.id); return true;
    });
    const collectionsToAdd = collections.filter((item) => {
      const nameKey = item.name.trim().toLocaleLowerCase();
      const sameNameId = collectionNames.get(nameKey);
      if (sameNameId) { collectionIdMap.set(item.id, sameNameId); return false; }
      if (availableCollectionIds.has(item.id)) return false;
      collectionIdMap.set(item.id, item.id); collectionNames.set(nameKey, item.id); availableCollectionIds.add(item.id); return true;
    });
    await db.categories.bulkAdd(categoriesToAdd);
    await db.collections.bulkAdd(collectionsToAdd);

    const ids = new Set(existingLinks.map((x) => x.id));
    const urls = new Set(existingLinks.map((x) => x.normalizedUrl || normalizeUrl(x.url)));
    const additions = links.map((item) => ({
      ...item,
      categoryId: item.categoryId ? categoryIdMap.get(item.categoryId) : undefined,
      collectionId: item.collectionId ? collectionIdMap.get(item.collectionId) : undefined,
    })).filter((item) => {
      if (ids.has(item.id) || urls.has(item.normalizedUrl)) { skippedCount++; return false; }
      if (item.categoryId && !availableCategoryIds.has(item.categoryId)) { skippedCount++; return false; }
      if (item.collectionId && !availableCollectionIds.has(item.collectionId)) { skippedCount++; return false; }
      ids.add(item.id); urls.add(item.normalizedUrl); return true;
    });
    if (additions.length) await db.links.bulkAdd(additions);
    importedCount = additions.length;
  });
  return { importedCount, skippedCount };
}
