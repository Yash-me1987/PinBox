import { db } from '@/lib/db/database';

export async function exportLibraryJSON(): Promise<string> {
  const links = await db.links.toArray();
  const categories = await db.categories.toArray();
  const collections = await db.collections.toArray();

  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      links,
      categories,
      collections,
    },
  };

  return JSON.stringify(backup, null, 2);
}
