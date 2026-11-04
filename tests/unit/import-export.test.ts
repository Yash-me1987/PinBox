import { describe, it, expect } from 'vitest';
import { importBackupSchema } from '../../src/lib/validation/import-schema';

const validBackup = {
  version: 1,
  exportedAt: '2026-10-27T00:00:00.000Z',
  data: {
    links: [{
      id: '11111111-1111-4111-8111-111111111111', displayId: '001',
      url: 'https://example.com/article', normalizedUrl: 'example.com/article',
      title: 'Example article', keywords: ['reading'], platform: 'website',
      status: 'unreviewed', createdAt: '2026-10-27T00:00:00.000Z', updatedAt: '2026-10-27T00:00:00.000Z',
    }],
    categories: [], collections: [],
  },
};

describe('Import backup schema', () => {
  it('accepts a valid versioned Pinbox backup', () => {
    expect(importBackupSchema.safeParse(validBackup).success).toBe(true);
  });
  it('rejects unsupported backup versions', () => {
    expect(importBackupSchema.safeParse({ ...validBackup, version: 2 }).success).toBe(false);
  });
  it('rejects unsafe URL protocols', () => {
    const unsafe = structuredClone(validBackup);
    unsafe.data.links[0].url = 'javascript:alert(1)';
    expect(importBackupSchema.safeParse(unsafe).success).toBe(false);
  });
  it('rejects malformed backup structure', () => {
    expect(importBackupSchema.safeParse({ version: 1, data: { links: 'not-an-array' } }).success).toBe(false);
  });
});
