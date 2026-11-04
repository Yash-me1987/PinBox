'use client';

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db/database';
import type { Category } from '@/types/category';

export function useCategories() {
  const categories = useLiveQuery(() => db.categories.orderBy('name').toArray()) ?? [];
  const addCategory = async (name: string) => {
    const normalized = name.trim();
    if (!normalized) throw new Error('Category name is required.');
    const duplicate = await db.categories.filter((category) => category.name.toLocaleLowerCase() === normalized.toLocaleLowerCase()).first();
    if (duplicate) throw new Error('A category with this name already exists.');
    const category: Category = { id: crypto.randomUUID(), name: normalized, createdAt: new Date().toISOString() };
    await db.categories.add(category);
    return category;
  };
  const updateCategory = async (id: string, name: string) => {
    const normalized = name.trim();
    if (!normalized) throw new Error('Category name is required.');
    const duplicate = await db.categories.filter((category) => category.id !== id && category.name.toLocaleLowerCase() === normalized.toLocaleLowerCase()).first();
    if (duplicate) throw new Error('A category with this name already exists.');
    await db.categories.update(id, { name: normalized, updatedAt: new Date().toISOString() });
  };
  const deleteCategory = async (id: string) => {
    await db.transaction('rw', db.categories, db.links, db.syncTombstones, async () => {
      await db.links.where('categoryId').equals(id).modify({ categoryId: undefined, updatedAt: new Date().toISOString() });
      await db.categories.delete(id);
      await db.syncTombstones.put({ id: `categories:${id}`, kind: 'categories', entityId: id, deletedAt: new Date().toISOString() });
    });
  };
  return { categories, addCategory, updateCategory, deleteCategory };
}
