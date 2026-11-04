import 'fake-indexeddb/auto';
import { beforeEach } from 'vitest';
import { db } from '../src/lib/db/database';

beforeEach(async () => {
  await db.transaction('rw', [db.links, db.categories, db.collections, db.syncTombstones], async () => {
    await Promise.all([
      db.links.clear(),
      db.categories.clear(),
      db.collections.clear(),
      db.syncTombstones.clear(),
    ]);
  });
});
