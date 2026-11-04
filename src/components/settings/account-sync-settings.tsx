'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Cloud, CloudOff, LoaderCircle, LogIn, LogOut, RefreshCw, ShieldCheck, UserRound, Mail, KeyRound } from 'lucide-react';
import { getLastSyncTime, syncLibrary } from '@/lib/sync/sync-service';
import { migrateLocalLibraryToCloud, previewLocalLibraryMigration, type MigrationPreview } from '@/lib/sync/library-migration';
import {
  consumeRecoveryFromUrl, getSupabaseConfig, getSupabaseConfigIssue, readSession,
  requestPasswordReset, resendConfirmation, signIn, signOut, signUp, updatePassword,
  type SupabaseSession,
} from '@/lib/sync/supabase-rest';

const fieldClass = 'mt-1 w-full rounded-xl border border-input bg-background px-3.5 py-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring';
type AuthMode = 'signin' | 'signup' | 'forgot' | 'recovery';

export function AccountSyncSettings() {
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mode, setMode] = useState<AuthMode>('signin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'info' | 'success' | 'error'>('info');
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [migrationPreview, setMigrationPreview] = useState<MigrationPreview | null>(null);
  const [migrationBusy, setMigrationBusy] = useState(false);
  const configured = Boolean(getSupabaseConfig());

  const notify = (text: string, type: 'info' | 'success' | 'error' = 'info') => { setMessage(text); setMessageType(type); };
  const refresh = useCallback(() => { setSession(readSession()); setLastSync(getLastSyncTime()); }, []);

  useEffect(() => {
    refresh();
    const onAuth = () => refresh();
    const onStorage = (event: StorageEvent) => { if (event.key === 'pinbox-supabase-session-v1') refresh(); };
    window.addEventListener('pinbox-auth-change', onAuth);
    window.addEventListener('storage', onStorage);
    void consumeRecoveryFromUrl().then((found) => { if (found) { setMode('recovery'); setRecoveryReady(true); notify('Choose a new password for your account.', 'success'); refresh(); } }).catch((error) => notify(error instanceof Error ? error.message : 'Could not open password reset link.', 'error'));
    return () => { window.removeEventListener('pinbox-auth-change', onAuth); window.removeEventListener('storage', onStorage); };
  }, [refresh]);

  const migrationKey = session ? `pinbox-migration-complete:${session.user.id}` : '';
  const migrationComplete = Boolean(migrationKey && typeof window !== 'undefined' && window.localStorage.getItem(migrationKey) === 'true');

  const runSync = async () => {
    if (!migrationComplete) { notify('Preview and confirm the library migration before enabling sync.', 'error'); return; }
    if (!navigator.onLine) { notify('You are offline. Your local library remains available; sync when you reconnect.', 'error'); return; }
    setBusy(true); notify('Synchronizing…');
    try { const result = await syncLibrary(); setLastSync(result.syncedAt); notify(`Sync complete: ${result.uploaded} uploaded, ${result.downloaded} downloaded, ${result.deleted} deletions applied.`, 'success'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Sync failed. Your local library is unchanged.', 'error'); }
    finally { setBusy(false); }
  };



  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      if (mode === 'forgot') {
        await requestPasswordReset(email);
        notify('If an account exists for that email, Supabase will send a password reset link. Check your inbox and spam folder.', 'success');
      } else if (mode === 'recovery') {
        if (password.length < 8) throw new Error('Use a password with at least 8 characters.');
        if (password !== confirmPassword) throw new Error('The passwords do not match.');
        await updatePassword(password); setPassword(''); setConfirmPassword(''); setMode('signin'); setRecoveryReady(false);
        notify('Your password has been updated. You can now sign in with it.', 'success');
      } else if (mode === 'signup') {
        if (password.length < 8) throw new Error('Use a password with at least 8 characters.');
        const created = await signUp(email, password); setPassword('');
        if (created) { setSession(created); notify('Your account is ready. Review the local library migration before syncing this device.', 'success'); }
        else notify('Account created. Check your email for the confirmation link, then return here to sign in.', 'success');
      } else {
        const signedIn = await signIn(email, password); setSession(signedIn); setPassword('');
        notify('Signed in successfully. Review the migration preview before syncing this device.', 'success');
      }
    } catch (error) { notify(error instanceof Error ? error.message : 'Could not complete the account request.', 'error'); }
    finally { setBusy(false); }
  };

  const logout = async () => { setBusy(true); try { await signOut(); setSession(null); notify('Signed out. Your local library remains on this device.', 'success'); } finally { setBusy(false); } };
  const switchMode = (next: AuthMode) => { setMode(next); setPassword(''); setConfirmPassword(''); setMessage(''); };

  const inspectLocalLibrary = async () => {
    setMigrationBusy(true); setMigrationPreview(null); notify('Checking local and cloud libraries…');
    try { const preview = await previewLocalLibraryMigration(); setMigrationPreview(preview); notify('Migration preview is ready. No data has been changed.', 'success'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Could not inspect libraries.', 'error'); }
    finally { setMigrationBusy(false); }
  };

  const runMigration = async () => {
    if (!migrationPreview) return;
    setMigrationBusy(true); notify('Uploading local-only records. Existing cloud records will not be overwritten…');
    try {
      const result = await migrateLocalLibraryToCloud(migrationPreview);
      if (session) { window.localStorage.setItem(`pinbox-migration-complete:${session.user.id}`, 'true'); window.dispatchEvent(new CustomEvent('pinbox-migration-enabled')); }
      notify(`Migration finished: ${result.uploaded} records uploaded; ${result.skipped} already existed in the cloud. Sync is now enabled.`, 'success');
      setMigrationPreview(null);
      setLastSync(getLastSyncTime());
    } catch (error) { notify(error instanceof Error ? error.message : 'Migration failed. Your local library has not been deleted.', 'error'); }
    finally { setMigrationBusy(false); }
  };

  return <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6 lg:col-span-2">
    <div className="flex items-start gap-3">
      <div className="rounded-xl bg-secondary p-2.5">{session ? <Cloud size={19}/> : <CloudOff size={19}/>}</div>
      <div className="min-w-0 flex-1"><h2 className="font-semibold tracking-tight">Account & multi-device sync</h2><p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">Use Pinbox locally without an account. Create an account whenever you want to enable backup and access across devices.</p></div>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${session ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'}`}>{session ? 'Signed in' : 'Local mode'}</span>
    </div>

    {!configured ? <div className="mt-5 rounded-xl border border-dashed border-border bg-secondary/30 p-4"><p className="text-sm font-medium">Cloud account is not configured</p><p className="mt-1 text-sm text-muted-foreground">{getSupabaseConfigIssue()} Local saving, search, and organization continue to work without Supabase.</p><p className="mt-2 text-xs text-muted-foreground">After updating environment variables, restart the development server.</p></div> : session ? <div className="mt-5 space-y-4">
      <div className="flex items-center gap-3 rounded-xl bg-secondary/50 p-3.5"><UserRound size={18}/><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{session.user.email || 'Signed-in account'}</p><p className="text-xs text-muted-foreground">Account connected · local library preserved</p></div><ShieldCheck size={18} className="text-primary"/></div>
      <div className="rounded-xl border border-border p-4"><p className="text-sm font-medium">Local library migration</p><p className="mt-1 text-sm text-muted-foreground">Review how many links, categories, and collections are on this device and in your account. Migration only adds missing IDs; it does not overwrite existing cloud records or delete local data.</p><div className="mt-3 flex flex-wrap gap-2"><button disabled={migrationBusy} onClick={() => void inspectLocalLibrary()} className="inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm transition hover:bg-secondary disabled:opacity-50">{migrationBusy ? <LoaderCircle size={15} className="animate-spin"/> : <ShieldCheck size={15}/>} Preview migration</button>{migrationPreview && <button disabled={migrationBusy} onClick={() => void runMigration()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50">{migrationPreview.totalToUpload > 0 ? `Upload ${migrationPreview.totalToUpload} missing records` : 'Confirm library and enable sync'}</button>}</div>{migrationPreview && <div className="mt-4 overflow-hidden rounded-xl border border-border"><div className="grid grid-cols-4 gap-2 bg-secondary/60 px-3 py-2 text-xs font-medium text-muted-foreground"><span>Type</span><span>On device</span><span>In cloud</span><span>To upload</span></div>{(['links','categories','collections'] as const).map(kind => <div key={kind} className="grid grid-cols-4 gap-2 border-t border-border px-3 py-2.5 text-sm"><span className="capitalize">{kind}</span><span>{migrationPreview[kind].local}</span><span>{migrationPreview[kind].cloud}</span><span className="font-medium">{migrationPreview[kind].toUpload}</span></div>)}<p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">Read-only preview generated {new Date(migrationPreview.generatedAt).toLocaleTimeString()}. Cloud records with matching IDs are preserved.</p></div>}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Last successful sync: {lastSync ? new Date(lastSync).toLocaleString() : 'Not synced yet'} · {migrationComplete ? 'Automatic sync when online' : 'Sync paused until migration is confirmed'}</p><button disabled={busy || migrationBusy || !migrationComplete || (typeof navigator !== 'undefined' && !navigator.onLine)} onClick={() => void runSync()} className="inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm transition hover:bg-secondary disabled:opacity-50"><RefreshCw size={15} className={busy ? 'animate-spin' : ''}/> Sync now</button></div>
      <button disabled={busy} onClick={() => void logout()} className="inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm transition hover:bg-secondary disabled:opacity-50"><LogOut size={15}/> Sign out</button>
    </div> : <form onSubmit={submit} className="mt-5 max-w-xl space-y-3">
      <label className="block text-sm font-medium">Email address<div className="relative"><Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/><input className={`${fieldClass} pl-10`} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></div></label>
      {mode !== 'forgot' && <label className="block text-sm font-medium">{mode === 'recovery' ? 'New password' : 'Password'}<div className="relative"><KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"/><input className={`${fieldClass} pl-10`} type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === 'signin' ? 'Enter your password' : 'At least 8 characters'} /></div></label>}
      {mode === 'recovery' && <label className="block text-sm font-medium">Confirm new password<input className={fieldClass} type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>}
      <div className="flex flex-wrap items-center gap-2 pt-1"><button disabled={busy || (mode === 'recovery' && !recoveryReady)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <LogIn size={15}/>} {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Update password'}</button>
        {mode === 'signin' && <button type="button" onClick={() => switchMode('signup')} className="rounded-xl border border-border px-3.5 py-2.5 text-sm transition hover:bg-secondary">Create account</button>}
        {mode === 'signup' && <button type="button" onClick={() => switchMode('signin')} className="rounded-xl border border-border px-3.5 py-2.5 text-sm transition hover:bg-secondary">Already registered? Sign in</button>}
        {mode === 'signin' && <button type="button" onClick={() => switchMode('forgot')} className="rounded-xl px-2 py-2.5 text-sm text-muted-foreground transition hover:text-foreground">Forgot password?</button>}
        {(mode === 'forgot' || mode === 'recovery') && <button type="button" onClick={() => switchMode('signin')} className="rounded-xl border border-border px-3.5 py-2.5 text-sm transition hover:bg-secondary">Back to sign in</button>}
      </div>
      {mode === 'signup' && <p className="text-xs leading-relaxed text-muted-foreground">Use at least 8 characters. If email confirmation is enabled in Supabase, you must verify your address before signing in.</p>}
      {mode === 'forgot' && <p className="text-xs leading-relaxed text-muted-foreground">For privacy, the same confirmation message is shown whether or not the email belongs to an account.</p>}
      {mode === 'signin' && <button type="button" onClick={() => void resendConfirmation(email).then(() => notify('If confirmation is pending, a new email has been sent.', 'success')).catch(error => notify(error instanceof Error ? error.message : 'Could not resend confirmation.', 'error'))} disabled={!email.includes('@') || busy} className="text-xs text-muted-foreground underline-offset-4 hover:underline disabled:opacity-40">Resend confirmation email</button>}
    </form>}
    {message && <p role="status" aria-live="polite" className={`mt-4 rounded-xl px-3.5 py-3 text-sm ${messageType === 'error' ? 'bg-destructive/10 text-destructive' : messageType === 'success' ? 'bg-primary/10 text-foreground' : 'bg-secondary text-muted-foreground'}`}>{message}</p>}
    <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">Signing out never deletes local data. Migration is an explicit action. Once migrated, changes sync automatically while this app is open and online; offline changes remain in IndexedDB until the next connection.</p>
  </section>;
}
