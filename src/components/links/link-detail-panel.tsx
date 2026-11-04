'use client';

import { useEffect, useState } from 'react';
import type { LinkItem, Purpose, ReviewStatus } from '@/types/link';
import { X, ExternalLink, Save } from 'lucide-react';
import { useLinks } from '@/hooks/use-links';
import { useCategories } from '@/hooks/use-categories';
import { useCollections } from '@/hooks/use-collections';

interface LinkDetailPanelProps { link: LinkItem | null; onClose: () => void; }
interface LinkDetailForm {
  title: string;
  url: string;
  description: string;
  keywords: string;
  notes: string;
  categoryId: string;
  collectionId: string;
  purpose: Purpose | '';
  status: ReviewStatus;
  favorite: boolean;
  reminderEnabled: boolean;
  reminderDays: string;
}
const field = 'mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function LinkDetailPanel({ link, onClose }: LinkDetailPanelProps) {
  const { updateLink } = useLinks();
  const { categories } = useCategories();
  const { collections } = useCollections();
  const [form, setForm] = useState<LinkDetailForm>({ title: '', url: '', description: '', keywords: '', notes: '', categoryId: '', collectionId: '', purpose: '', status: 'unreviewed', favorite: false, reminderEnabled: false, reminderDays: '4' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [initialForm, setInitialForm] = useState('');
  useEffect(() => {
    if (!link) return;
    const nextForm: LinkDetailForm = { title: link.title, url: link.url, description: link.description ?? '', keywords: (link.keywords ?? []).join(', '), notes: link.notes ?? '', categoryId: link.categoryId ?? '', collectionId: link.collectionId ?? '', purpose: link.purpose ?? '', status: link.status, favorite: Boolean(link.favorite), reminderEnabled: Boolean(link.reminder?.enabled && link.reminder.status !== 'dismissed'), reminderDays: String(link.reminder?.intervalDays ?? 4) };
    setForm(nextForm); setInitialForm(JSON.stringify(nextForm));
    setError('');
  }, [link]);
  if (!link) return null;
  const requestClose = () => { if (JSON.stringify(form) !== initialForm && !window.confirm('Discard your unsaved changes?')) return; onClose(); };
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((old) => ({ ...old, [key]: value }));
  const save = async () => {
    setSaving(true); setError('');
    try {
      await updateLink(link.id, { title: form.title.trim(), url: form.url.trim(), description: form.description.trim(), keywords: form.keywords.split(',').map((v) => v.trim()).filter(Boolean), notes: form.notes, categoryId: form.categoryId || undefined, collectionId: form.collectionId || undefined, purpose: form.purpose || undefined, favorite: form.favorite, status: form.status, archivedAt: form.status === 'archived' ? new Date().toISOString() : undefined, reminder: form.reminderEnabled ? { enabled: true, intervalDays: Math.min(365, Math.max(1, Number(form.reminderDays) || 4)), dueDate: new Date(Date.now() + Math.min(365, Math.max(1, Number(form.reminderDays) || 4)) * 86400000).toISOString(), status: 'pending' as const } : link.reminder ? { enabled: false, intervalDays: link.reminder.intervalDays || 4, status: 'dismissed' as const } : undefined });
      onClose();
    } catch (e) { const message = e instanceof Error ? e.message : ''; setError(message.startsWith('DUPLICATE_URL') ? 'That URL is already saved on another link.' : message === 'INVALID_URL' ? 'Enter a valid HTTP or HTTPS URL.' : 'Could not save changes. Please try again.'); }
    finally { setSaving(false); }
  };
  return <div className="pinbox-detail-backdrop fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}><aside role="dialog" aria-modal="true" aria-labelledby="link-detail-title" className="pinbox-detail-panel flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-xl"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><p className="font-mono text-xs text-muted-foreground">#{link.displayId}</p><h2 id="link-detail-title" className="font-semibold">Link details</h2></div><button onClick={requestClose} aria-label="Close details" className="rounded-md p-2 hover:bg-secondary"><X size={18}/></button></div>
    <div className="flex-1 space-y-4 overflow-y-auto p-5">
      <label className="block text-sm">Title<input className={field} value={form.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label className="block text-sm">Original URL<input type="url" className={field} value={form.url} onChange={(e) => set('url', e.target.value)} /><a href={link.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline">Open saved URL <ExternalLink size={12}/></a></label>
      <label className="block text-sm">Description<textarea className={field} rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} /></label>
      <label className="block text-sm">Keywords <span className="text-muted-foreground">(comma-separated)</span><input className={field} value={form.keywords} onChange={(e) => set('keywords', e.target.value)} /></label>
      <div className="grid grid-cols-2 gap-3"><label className="block text-sm">Category<select className={field} value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="block text-sm">Collection<select className={field} value={form.collectionId} onChange={(e) => set('collectionId', e.target.value)}><option value="">No collection</option>{collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
      <label className="block text-sm">Purpose<select className={field} value={form.purpose} onChange={(e) => set('purpose', e.target.value as Purpose | '')}><option value="">Not specified</option><option value="future_reference">Future reference</option><option value="learn_this">Learn this</option><option value="try_later">Try later</option><option value="project_inspiration">Project inspiration</option><option value="purchase_later">Purchase later</option><option value="share">Share</option></select></label>
      <label className="block text-sm">Review status<select className={field} value={form.status} onChange={(e) => set('status', e.target.value as ReviewStatus)}><option value="unreviewed">Unreviewed</option><option value="reviewed">Reviewed</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="archived">Archived</option></select></label>
      <label className="block text-sm">Notes<textarea className={field} rows={4} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Why did you save this?" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.favorite} onChange={(e) => set('favorite', e.target.checked)} /> Add to Favorites</label>
      <div className="rounded-lg border border-border p-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.reminderEnabled} onChange={(e) => set('reminderEnabled', e.target.checked)} /> Remind me to revisit this link</label>{form.reminderEnabled && <label className="mt-3 block text-sm">Remind me in (days)<input type="number" min="1" max="365" className={field} value={form.reminderDays} onChange={(e) => set('reminderDays', e.target.value)} /></label>}</div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div><div className="flex justify-end gap-2 border-t border-border bg-card/95 p-4"><button onClick={requestClose} className="rounded-md px-4 py-2 text-sm hover:bg-secondary">Cancel</button><button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60"><Save size={15}/>{saving ? 'Saving…' : 'Save changes'}</button></div></aside></div>;
}
