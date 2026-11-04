import { describe, it, expect } from 'vitest';
import { searchLinks } from '../../src/lib/search/search-links';
import type { LinkItem } from '../../src/types/link';

const sampleLinks: LinkItem[] = [
  { id: '11111111-1111-1111-1111-111111111111', displayId: '001', url: 'https://youtube.com/watch?v=123', normalizedUrl: 'youtube.com/watch?v=123', title: 'React Design Patterns', description: 'Learn modern React UI components', keywords: ['react', 'frontend'], platform: 'youtube', status: 'unreviewed', favorite: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { id: '22222222-2222-2222-2222-222222222222', displayId: '002', url: 'https://instagram.com/p/abc', normalizedUrl: 'instagram.com/p/abc', title: 'Warm interior inspiration', description: 'A cozy room', keywords: ['interior', 'olive'], platform: 'instagram', status: 'in_progress', categoryId: 'cat-1', collectionId: 'col-1', notes: 'Use for client project', reminder: { enabled: true, dueDate: '2026-01-02T00:00:00.000Z', intervalDays: 4, status: 'pending' }, createdAt: '2026-01-02T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' },
  { id: '33333333-3333-3333-3333-333333333333', displayId: '003', url: 'https://example.com', normalizedUrl: 'example.com', title: 'Archived reference', keywords: [], platform: 'website', status: 'archived', createdAt: '2026-01-03T00:00:00.000Z', updatedAt: '2026-01-03T00:00:00.000Z' },
];

describe('searchLinks', () => {
  it('searches by exact display ID including the # prefix', () => { expect(searchLinks(sampleLinks, { query: '#001' })).toHaveLength(1); });
  it('searches title case-insensitively', () => { expect(searchLinks(sampleLinks, { query: 'PATTERNS' })).toHaveLength(1); });
  it('matches multi-word terms across fields and supports unpadded IDs', () => {
    expect(searchLinks(sampleLinks, { query: 'react frontend' })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { query: 'client olive' })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { query: '1' }).map((item) => item.displayId)).toContain('001');
  });
  it('searches description, keywords, notes and domain', () => {
    expect(searchLinks(sampleLinks, { query: 'frontend' })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { query: 'client project' })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { query: 'instagram.com' })).toHaveLength(1);
  });
  it('filters category and collection together with search', () => {
    expect(searchLinks(sampleLinks, { query: 'interior', categoryId: 'cat-1', collectionId: 'col-1' })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { categoryId: 'cat-1', collectionId: 'missing' })).toHaveLength(0);
  });
  it('keeps archived records out of normal views', () => {
    expect(searchLinks(sampleLinks, {}).map((item) => item.displayId)).toEqual(['001', '002']);
    expect(searchLinks(sampleLinks, { showArchived: true }).map((item) => item.displayId)).toEqual(['003']);
  });
  it('filters reminders and favorites independently', () => {
    expect(searchLinks(sampleLinks, { remindersOnly: true })).toHaveLength(1);
    expect(searchLinks(sampleLinks, { favoritesOnly: true })).toHaveLength(1);
  });
});
