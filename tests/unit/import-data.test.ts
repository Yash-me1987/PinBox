import { describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db/database';
import { importLibraryJSON } from '../../src/lib/import-export/import-data';
import type { LinkItem } from '../../src/types/link';

const link: LinkItem = {
  id: '11111111-1111-4111-8111-111111111111',
  displayId: '001',
  url: 'https://example.com/article',
  normalizedUrl: 'example.com/article',
  title: 'Example article',
  keywords: ['reading'],
  platform: 'website',
  status: 'unreviewed',
  createdAt: '2026-10-27T00:00:00.000Z',
  updatedAt: '2026-10-27T00:00:00.000Z',
};

function backup(links: LinkItem[]) {
  return JSON.stringify({
    version: 1,
    exportedAt: '2026-10-27T00:00:00.000Z',
    data: { links, categories: [], collections: [] },
  });
}

describe('importLibraryJSON', () => {
  it('imports valid records into local IndexedDB without cloud configuration', async () => {
    await expect(importLibraryJSON(backup([link]), 'merge')).resolves.toEqual({
      importedCount: 1,
      skippedCount: 0,
    });
    await expect(db.links.get(link.id)).resolves.toMatchObject({ title: link.title });
  });

  it('skips duplicate IDs and URLs when merging', async () => {
    await db.links.add(link);
    const sameUrlWithDifferentId = { ...link, id: '22222222-2222-4222-8222-222222222222' };

    await expect(importLibraryJSON(backup([link]), 'merge')).resolves.toEqual({
      importedCount: 0,
      skippedCount: 1,
    });
    await expect(importLibraryJSON(backup([sameUrlWithDifferentId]), 'merge')).resolves.toEqual({
      importedCount: 0,
      skippedCount: 1,
    });
    await expect(db.links.count()).resolves.toBe(1);
  });

  it('rejects invalid backups without changing the existing library', async () => {
    await db.links.add(link);
    const duplicateUrl = { ...link, id: '22222222-2222-4222-8222-222222222222' };

    await expect(importLibraryJSON(backup([link, duplicateUrl]), 'replace')).rejects.toThrow(
      'Backup contains duplicate URLs',
    );
    await expect(db.links.toArray()).resolves.toEqual([link]);
  });

  it('replaces local records only after validating the backup', async () => {
    const existing = { ...link, id: '33333333-3333-4333-8333-333333333333', url: 'https://old.example/' };
    await db.links.add(existing);

    await expect(importLibraryJSON(backup([link]), 'replace')).resolves.toEqual({
      importedCount: 1,
      skippedCount: 0,
    });
    await expect(db.links.toArray()).resolves.toEqual([{ ...link, normalizedUrl: 'example.com/article' }]);
  });
});
