'use client';

import { useEffect, useState } from 'react';
import { readSession } from '@/lib/sync/supabase-rest';
import { syncLibrary } from '@/lib/sync/sync-service';

/** App-wide sync runner. It stays mounted while the user navigates between Pinbox screens. */
export function SyncEngine() {
  const [userId, setUserId] = useState<string | null>(null);
  const [syncRevision, setSyncRevision] = useState(0);

  useEffect(() => {
    const refresh = () => setUserId(readSession()?.user.id ?? null);
    refresh();
    window.addEventListener('pinbox-auth-change', refresh);
    const onMigrationEnabled = () => setSyncRevision(value => value + 1);
    window.addEventListener('storage', refresh);
    window.addEventListener('pinbox-migration-enabled', onMigrationEnabled);
    return () => {
      window.removeEventListener('pinbox-auth-change', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pinbox-migration-enabled', onMigrationEnabled);
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    const migrationKey = `pinbox-migration-complete:${userId}`;
    if (window.localStorage.getItem(migrationKey) !== 'true') return;

    let disposed = false;
    const syncQuietly = () => {
      if (disposed || !navigator.onLine || document.visibilityState !== 'visible') return;
      void syncLibrary().catch(() => { /* Offline edits remain durable and retry on the next trigger. */ });
    };
    const onVisible = () => { if (document.visibilityState === 'visible') syncQuietly(); };
    window.addEventListener('online', syncQuietly);
    window.addEventListener('focus', syncQuietly);
    document.addEventListener('visibilitychange', onVisible);
    syncQuietly();
    const timer = window.setInterval(syncQuietly, 60_000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      window.removeEventListener('online', syncQuietly);
      window.removeEventListener('focus', syncQuietly);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, syncRevision]);

  return null;
}
