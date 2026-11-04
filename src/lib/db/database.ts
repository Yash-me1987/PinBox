import Dexie, { type Table } from 'dexie';
import { LinkItem } from '@/types/link';
import { Category } from '@/types/category';
import { Collection } from '@/types/collection';

export interface SyncTombstone { id: string; kind: 'links' | 'categories' | 'collections'; entityId: string; deletedAt: string; }

export class PinboxDatabase extends Dexie {
  links!: Table<LinkItem, string>;
  categories!: Table<Category, string>;
  collections!: Table<Collection, string>;
  syncTombstones!: Table<SyncTombstone, string>;

  constructor() {
    super('PinboxDB');

    this.version(1).stores({
      links: 'id, displayId, url, normalizedUrl, platform, categoryId, collectionId, status, createdAt, updatedAt',
      categories: 'id, name, createdAt',
      collections: 'id, name, createdAt',
    });
    this.version(2).stores({
      links: 'id, displayId, url, normalizedUrl, platform, categoryId, collectionId, status, createdAt, updatedAt',
      categories: 'id, name, createdAt',
      collections: 'id, name, createdAt',
      syncTombstones: 'id, kind, entityId, deletedAt',
    });
  }
}

export const db = new PinboxDatabase();
