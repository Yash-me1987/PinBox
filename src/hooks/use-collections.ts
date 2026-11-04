'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import type { Collection } from '@/types/collection';

export function useCollections() {
  const collections = useLiveQuery(() => db.collections.orderBy('name').toArray()) ?? [];
  const addCollection = async (name: string, description?: string) => {
    const normalized = name.trim();
    if (!normalized) throw new Error('Collection name is required.');
    const duplicate = await db.collections.filter((collection) => collection.name.toLocaleLowerCase() === normalized.toLocaleLowerCase()).first();
    if (duplicate) throw new Error('A collection with this name already exists.');
    const collection: Collection = { id: crypto.randomUUID(), name: normalized, description: description?.trim() || undefined, createdAt: new Date().toISOString() };
    await db.collections.add(collection);
    return collection;
  };
  const updateCollection = async (id: string, name: string, description?: string) => {
    const normalized = name.trim();
    if (!normalized) throw new Error('Collection name is required.');
    const duplicate = await db.collections.filter((collection) => collection.id !== id && collection.name.toLocaleLowerCase() === normalized.toLocaleLowerCase()).first();
    if (duplicate) throw new Error('A collection with this name already exists.');
    await db.collections.update(id, { name: normalized, description: description?.trim() || undefined, updatedAt: new Date().toISOString() });
  };
  const deleteCollection = async (id: string) => {
    await db.transaction('rw', db.collections, db.links, db.syncTombstones, async () => {
      await db.links.where('collectionId').equals(id).modify({ collectionId: undefined, updatedAt: new Date().toISOString() });
      await db.collections.delete(id);
      await db.syncTombstones.put({ id: `collections:${id}`, kind: 'collections', entityId: id, deletedAt: new Date().toISOString() });
    });
  };
  return { collections, addCollection, updateCollection, deleteCollection };
}
