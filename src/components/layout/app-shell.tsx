'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useTheme } from 'next-themes';
import { Archive, ArrowLeft, Bookmark, Clock3, Download, Folder, Heart, Layers3, Monitor, Moon, Plus, SearchX, Settings as SettingsIcon, Sun, Tag, Upload, LayoutGrid, List, BellRing } from 'lucide-react';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { LinkGrid } from '../links/link-grid';
import { QuickSaveDialog } from '../links/quick-save-dialog';
import { CategoryManagerDialog } from '../categories/category-manager-dialog';
import { CollectionManagerDialog } from '../collections/collection-manager-dialog';
import { useLinks } from '@/hooks/use-links';
import { useCategories } from '@/hooks/use-categories';
import { useCollections } from '@/hooks/use-collections';
import { searchLinks } from '@/lib/search/search-links';
import { exportLibraryJSON } from '@/lib/import-export/export-data';
import { importLibraryJSON } from '@/lib/import-export/import-data';
import { AccountSyncSettings } from '@/components/settings/account-sync-settings';
import { SyncEngine } from '@/components/settings/sync-engine';
import { searchCloudLinks } from '@/lib/sync/cloud-search';
import { readSession } from '@/lib/sync/supabase-rest';

const pageTitles: Record<string, string> = {
  home: 'All Saved', recent: 'Recently Added', favorites: 'Favorites', unreviewed: 'Unreviewed',
  collections: 'Collections', categories: 'Categories', reminders: 'Reminders',
  'in-progress': 'In Progress', archived: 'Archived', settings: 'Settings',
};
const inputClass = 'rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function AppShell() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [isQuickSaveOpen, setIsQuickSaveOpen] = useState(false);
  const [intro, setIntro] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');
  const [notice, setNotice] = useState('');
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [collectionDialog, setCollectionDialog] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cloudLinks, setCloudLinks] = useState<import('@/types/link').LinkItem[]>([]);
  const [cloudSearchState, setCloudSearchState] = useState<'idle' | 'searching' | 'done' | 'error'>('idle');
  const [filterCategoryId, setFilterCategoryId] = useState('all');
  const [filterCollectionId, setFilterCollectionId] = useState('all');
  const { theme, setTheme } = useTheme();
  const { links, isLoading } = useLinks();
  const { categories } = useCategories();
  const { collections } = useCollections();

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alreadySeen = window.sessionStorage.getItem('pinbox-intro-seen') === '1';
    if (reduceMotion || alreadySeen) { setIntro(false); return; }
    const timer = window.setTimeout(() => { setIntro(false); window.sessionStorage.setItem('pinbox-intro-seen', '1'); }, 1250);
    return () => window.clearTimeout(timer);
  }, []);

  const changeTab = useCallback((tab: string) => {
    setActiveTab(tab); setSelectedCategory(''); setSelectedCollection(''); setPlatformFilter('all'); setStatusFilter('all'); setFilterCategoryId('all'); setFilterCollectionId('all');
  }, []);

  useEffect(() => {
    const savedView = window.localStorage.getItem('pinbox-default-view');
    if (savedView === 'grid' || savedView === 'list') setView(savedView);
  }, []);
  useEffect(() => { window.localStorage.setItem('pinbox-default-view', view); }, [view]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); document.getElementById('pinbox-search')?.focus();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault(); setIsQuickSaveOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const session = readSession();
    const migrated = session && window.localStorage.getItem(`pinbox-migration-complete:${session.user.id}`) === 'true';
    const query = searchQuery.trim();
    if (!migrated || !navigator.onLine || query.length < 2) { setCloudLinks([]); setCloudSearchState('idle'); return; }
    let cancelled = false;
    setCloudSearchState('searching');
    const timer = window.setTimeout(() => {
      void searchCloudLinks(query).then((results) => { if (!cancelled) { setCloudLinks(results); setCloudSearchState('done'); } })
        .catch(() => { if (!cancelled) { setCloudLinks([]); setCloudSearchState('error'); } });
    }, 350);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [searchQuery]);

  const filteredLinks = useMemo(() => {
    const localIds = new Set(links.map((link) => link.id));
    const mergedLinks = [...links, ...cloudLinks.filter((link) => !localIds.has(link.id))];
    let list = searchLinks(mergedLinks, {
      query: searchQuery,
      showArchived: activeTab === 'archived',
      remindersOnly: activeTab === 'reminders',
      favoritesOnly: activeTab === 'favorites',
      categoryId: activeTab === 'category-links' ? selectedCategory : filterCategoryId !== 'all' ? filterCategoryId : undefined,
      collectionId: activeTab === 'collection-links' ? selectedCollection : filterCollectionId !== 'all' ? filterCollectionId : undefined,
      platform: platformFilter,
      status: activeTab === 'unreviewed' ? 'unreviewed' : activeTab === 'in-progress' ? 'in_progress' : statusFilter,
      categoryName: (id) => categories.find((category) => category.id === id)?.name ?? '',
      collectionName: (id) => collections.find((collection) => collection.id === id)?.name ?? '',
    });
    if (activeTab === 'recent') list = list.filter((link) => link.status !== 'archived').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (activeTab === 'reminders') list = list.sort((a, b) => Date.parse(a.reminder?.dueDate ?? '9999-12-31') - Date.parse(b.reminder?.dueDate ?? '9999-12-31'));
    return list;
  }, [links, cloudLinks, searchQuery, activeTab, selectedCategory, selectedCollection, platformFilter, statusFilter, filterCategoryId, filterCollectionId, categories, collections]);

  const doExport = async () => {
    try {
      const json = await exportLibraryJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
      anchor.href = url; anchor.download = `pinbox-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000); setNotice('Backup exported successfully.');
    } catch { setNotice('Export failed. Please try again.'); }
  };
  const doImport = async (event: React.ChangeEvent<HTMLInputElement>, mode: 'merge' | 'replace' = 'merge') => {
    const file = event.target.files?.[0]; if (!file) return;
    if (mode === 'replace' && !window.confirm('Replace will permanently remove the current local library and replace it with this backup. Export a backup first. Continue?')) { event.target.value = ''; return; }
    try { const result = await importLibraryJSON(await file.text(), mode); setNotice(mode === 'replace' ? `Library replaced with ${result.importedCount} links.` : `Backup merged: ${result.importedCount} links imported${result.skippedCount ? `, ${result.skippedCount} duplicates or conflicts skipped` : ''}.`); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Import failed.'); }
    finally { event.target.value = ''; }
  };

  const title = pageTitles[activeTab] ?? (activeTab === 'category-links' ? categories.find((c) => c.id === selectedCategory)?.name : collections.find((c) => c.id === selectedCollection)?.name) ?? 'All Saved';
  const activeCount = links.filter((link) => link.status !== 'archived').length;

  return <>
    <SyncEngine />
    <div className={`intro-screen ${intro ? 'intro-visible' : 'intro-hidden'}`} aria-hidden={!intro}><div className="intro-brand"><Image src="/logo.png" width={1536} height={1024} alt="Pinbox — Save everything. Find anything."/></div></div>
    <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
      <Sidebar activeTab={activeTab} setActiveTab={changeTab} collapsed={collapsed} onToggleCollapsed={() => setCollapsed((value) => !value)}/>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header searchQuery={searchQuery} setSearchQuery={setSearchQuery} onOpenQuickSave={() => setIsQuickSaveOpen(true)}/>
        <main className="pinbox-content-enter flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1900px]">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div><div className="flex items-center gap-2">{(activeTab === 'category-links' || activeTab === 'collection-links') && <button onClick={() => changeTab(activeTab === 'category-links' ? 'categories' : 'collections')} aria-label="Back" className="rounded-md p-1.5 hover:bg-secondary"><ArrowLeft size={17}/></button>}<h1 className="text-[28px] font-bold tracking-tight">{title}</h1></div><p className="mt-1 text-sm text-muted-foreground">{activeTab === 'settings' ? 'Make Pinbox work the way you do.' : activeTab === 'collections' ? `${collections.length} collections` : activeTab === 'categories' ? `${categories.length} categories` : `${filteredLinks.length} ${filteredLinks.length === 1 ? 'link' : 'links'}${activeTab === 'home' ? ` · ${activeCount} active in your library` : ''}`}</p>{searchQuery.trim().length >= 2 && cloudSearchState === 'searching' && <p className="mt-1 text-xs text-muted-foreground">Searching older saved links in your cloud library…</p>}{searchQuery.trim().length >= 2 && cloudSearchState === 'error' && <p className="mt-1 text-xs text-muted-foreground">Cloud search unavailable. Showing links saved on this device.</p>}</div>
              <div className="flex flex-wrap items-center gap-2">
                {(activeTab === 'home' || activeTab === 'recent' || activeTab === 'favorites' || activeTab === 'unreviewed' || activeTab === 'in-progress' || activeTab === 'reminders' || activeTab === 'archived' || activeTab === 'category-links' || activeTab === 'collection-links') && <>
                  <label className="sr-only" htmlFor="platform-filter">Filter platform</label><select id="platform-filter" className={inputClass} value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)}><option value="all">All platforms</option>{['youtube','instagram','tiktok','pinterest','reddit','x','github','website'].map((p) => <option key={p} value={p}>{p[0].toUpperCase()+p.slice(1)}</option>)}</select>
                  {(activeTab === 'home' || activeTab === 'recent' || activeTab === 'favorites' || activeTab === 'unreviewed') && <><label className="sr-only" htmlFor="category-filter">Filter category</label><select id="category-filter" className={inputClass} value={filterCategoryId} onChange={(e) => setFilterCategoryId(e.target.value)}><option value="all">All categories</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><label className="sr-only" htmlFor="collection-filter">Filter collection</label><select id="collection-filter" className={inputClass} value={filterCollectionId} onChange={(e) => setFilterCollectionId(e.target.value)}><option value="all">All collections</option>{collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}</select></>}
                  {(activeTab === 'home' || activeTab === 'recent' || activeTab === 'category-links' || activeTab === 'collection-links') && <><label className="sr-only" htmlFor="status-filter">Filter review status</label><select id="status-filter" className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="unreviewed">Unreviewed</option><option value="reviewed">Reviewed</option><option value="in_progress">In Progress</option><option value="completed">Completed</option></select></>}
                  <div className="flex rounded-full border border-border p-1" aria-label="View mode"><button aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={`rounded p-1.5 ${view === 'grid' ? 'bg-secondary' : 'text-muted-foreground'}`}><LayoutGrid size={16}/></button><button aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')} className={`rounded p-1.5 ${view === 'list' ? 'bg-secondary' : 'text-muted-foreground'}`}><List size={16}/></button></div>
                </>}
                {(activeTab === 'home' || activeTab === 'recent' || activeTab === 'favorites' || activeTab === 'unreviewed') && <button onClick={() => setIsQuickSaveOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"><Plus size={16}/> Add link</button>}
              </div>
            </div>

            {activeTab === 'settings' ? <section className="pinbox-settings-grid grid max-w-4xl gap-4 lg:grid-cols-2">
              <AccountSyncSettings />
              <div className="pinbox-settings-card rounded-xl border border-border bg-card p-5"><div className="flex items-start gap-3"><div className="rounded-lg bg-secondary p-2"><Sun size={18}/></div><div><h2 className="font-medium">Appearance</h2><p className="mt-1 text-sm text-muted-foreground">Choose a theme for this device.</p></div></div><div className="mt-5 grid grid-cols-3 gap-2">{([{id:'light',label:'Light',Icon:Sun},{id:'dark',label:'Dark',Icon:Moon},{id:'system',label:'System',Icon:Monitor}] as const).map(({id,label,Icon})=><button key={id} onClick={() => setTheme(id)} aria-pressed={theme === id} className={`flex items-center justify-center gap-2 rounded-lg border px-2 py-2.5 text-sm transition-colors ${theme === id ? 'border-primary bg-primary/10' : 'border-border hover:bg-secondary'}`}><Icon size={15}/>{label}</button>)}</div><div className="mt-4 flex items-center justify-between border-t border-border pt-4"><span className="text-sm">Default view</span><select value={view} onChange={(e) => setView(e.target.value as 'grid' | 'list')} className={inputClass}><option value="grid">Grid</option><option value="list">List</option></select></div></div>
              <div className="pinbox-settings-card rounded-xl border border-border bg-card p-5"><div className="flex items-start gap-3"><div className="rounded-lg bg-secondary p-2"><Download size={18}/></div><div><h2 className="font-medium">Backup and restore</h2><p className="mt-1 text-sm text-muted-foreground">Keep a portable JSON copy of your local library.</p></div></div><div className="mt-5 flex flex-wrap gap-2"><button onClick={doExport} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Download size={15}/> Export JSON</button><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary"><Upload size={15}/> Merge backup<input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void doImport(event, 'merge')}/></label><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-destructive/40 px-3 py-2 text-sm text-destructive hover:bg-destructive/10">Replace library<input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void doImport(event, 'replace')}/></label></div>{notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{notice}</p>}<p className="mt-4 text-xs leading-relaxed text-muted-foreground">Import currently merges records into this browser. Export a backup before importing a file you have not used before.</p></div>
              <div className="pinbox-settings-card rounded-xl border border-border bg-card p-5"><div className="flex items-start gap-3"><div className="rounded-lg bg-secondary p-2"><Folder size={18}/></div><div><h2 className="font-medium">Organize your library</h2><p className="mt-1 text-sm text-muted-foreground">Create and manage the labels used by your saved links.</p></div></div><div className="mt-5 flex flex-wrap gap-2"><button onClick={() => setCategoryDialog(true)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary"><Tag size={15}/> Manage categories</button><button onClick={() => setCollectionDialog(true)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary"><Folder size={15}/> Manage collections</button></div></div>
              <div className="pinbox-settings-card rounded-xl border border-border bg-card p-5"><div className="flex items-start gap-3"><div className="rounded-lg bg-secondary p-2"><SettingsIcon size={18}/></div><div><h2 className="font-medium">About Pinbox</h2><p className="mt-1 text-sm text-muted-foreground">Save everything. Find anything.</p><p className="mt-2 text-xs text-muted-foreground">Local-first link library · Your links are stored in this browser.</p></div></div></div>
            </section> : activeTab === 'categories' ? <section><div className="mb-4 flex justify-end"><button onClick={() => setCategoryDialog(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Plus size={15}/> New category</button></div>{categories.length ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{categories.map((category) => { const count = links.filter((link) => link.categoryId === category.id && link.status !== 'archived').length; return <button key={category.id} onClick={() => { setSelectedCategory(category.id); setActiveTab('category-links'); }} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-secondary/30"><div className="rounded-lg bg-secondary p-3"><Tag size={18}/></div><div className="min-w-0 flex-1"><p className="truncate font-medium">{category.name}</p><p className="mt-1 text-xs text-muted-foreground">{count} {count === 1 ? 'link' : 'links'}</p></div></button>; })}</div> : <EmptyState icon={<Tag size={24}/>} title="No categories yet" description="Create categories to classify links by subject." action="Create category" onAction={() => setCategoryDialog(true)}/>}</section> : activeTab === 'collections' ? <section><div className="mb-4 flex justify-end"><button onClick={() => setCollectionDialog(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><Plus size={15}/> New collection</button></div>{collections.length ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{collections.map((collection) => { const count = links.filter((link) => link.collectionId === collection.id && link.status !== 'archived').length; return <button key={collection.id} onClick={() => { setSelectedCollection(collection.id); setActiveTab('collection-links'); }} className="rounded-xl border border-border bg-card p-5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/30"><div className="mb-4 flex items-center justify-between"><div className="rounded-lg bg-secondary p-3"><Folder size={19}/></div><span className="text-xs text-muted-foreground">{count} {count === 1 ? 'link' : 'links'}</span></div><p className="font-medium">{collection.name}</p>{collection.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{collection.description}</p>}</button>; })}</div> : <EmptyState icon={<Folder size={24}/>} title="Your collections start here" description="Group saved links around projects, goals, or interests." action="Create collection" onAction={() => setCollectionDialog(true)}/>}</section> : activeTab === 'category-links' || activeTab === 'collection-links' ? <><div className="mb-4 flex items-center justify-between"><p className="text-sm text-muted-foreground">Links in this {activeTab === 'category-links' ? 'category' : 'collection'}{searchQuery ? ' matching your search' : ''}</p><button onClick={() => setIsQuickSaveOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-secondary"><Plus size={15}/> Add link</button></div>{filteredLinks.length ? <LinkGrid links={filteredLinks} view={view}/> : <EmptyState icon={<SearchX size={24}/>} title={searchQuery ? 'No matching links' : 'No links in this group yet'} description={searchQuery ? 'Try another search or clear it.' : 'Add links to this group from the detailed save form or link details.'} action="Add link" onAction={() => setIsQuickSaveOpen(true)}/>}</> : <>
              {activeTab === 'reminders' && <div className="mb-4 flex items-center gap-2 rounded-lg bg-secondary/50 px-3 py-2 text-sm text-muted-foreground"><BellRing size={16}/> Only links with an active, non-dismissed reminder appear here.</div>}
              {isLoading ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({length:8},(_,i)=><div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-card"/>)}</div> : filteredLinks.length ? <LinkGrid links={filteredLinks} view={view}/> : <EmptyState icon={activeTab === 'favorites' ? <Heart size={24}/> : activeTab === 'reminders' ? <BellRing size={24}/> : <SearchX size={24}/>} title={searchQuery ? 'No matching links' : activeTab === 'reminders' ? 'No active reminders' : activeTab === 'favorites' ? 'No favorites yet' : activeTab === 'archived' ? 'Nothing archived' : 'Nothing here yet'} description={searchQuery ? 'Try a different title, URL, keyword, note, or Display ID.' : activeTab === 'reminders' ? 'Add a reminder to a link when you want to revisit it.' : activeTab === 'favorites' ? 'Mark useful links as favorites to find them quickly.' : activeTab === 'archived' ? 'Links you archive will appear here.' : 'Save a link to start building your library.'} action={activeTab === 'reminders' || activeTab === 'archived' ? undefined : 'Add a link'} onAction={() => setIsQuickSaveOpen(true)}/>}
            </>}
          </div>
        </main>
        <nav aria-label="Mobile navigation" className="pinbox-mobile-nav md:hidden">
          {[
            { id: 'home', label: 'Saved', Icon: Bookmark },
            { id: 'recent', label: 'Recent', Icon: Clock3 },
            { id: 'favorites', label: 'Favorites', Icon: Heart },
            { id: 'unreviewed', label: 'Unreviewed', Icon: SearchX },
            { id: 'collections', label: 'Collections', Icon: Folder },
            { id: 'categories', label: 'Categories', Icon: Tag },
            { id: 'reminders', label: 'Reminders', Icon: BellRing },
            { id: 'in-progress', label: 'In Progress', Icon: Layers3 },
            { id: 'archived', label: 'Archived', Icon: Archive },
            { id: 'settings', label: 'Settings', Icon: SettingsIcon },
          ].map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => changeTab(id)} aria-current={activeTab === id ? 'page' : undefined} className={`pinbox-mobile-nav-item ${activeTab === id ? 'is-active' : ''}`}><Icon size={19} strokeWidth={activeTab === id ? 2.3 : 1.8}/><span>{label}</span></button>)}
        </nav>
      </div>
    </div>
    <QuickSaveDialog open={isQuickSaveOpen} onOpenChange={setIsQuickSaveOpen}/>
    <CategoryManagerDialog open={categoryDialog} onOpenChange={setCategoryDialog}/>
    <CollectionManagerDialog open={collectionDialog} onOpenChange={setCollectionDialog}/>
  </>;
}

function EmptyState({ icon, title, description, action, onAction }: { icon: React.ReactNode; title: string; description: string; action?: string; onAction?: () => void }) {
  return <div className="pinbox-empty-state flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center"><div className="mb-4 rounded-2xl bg-secondary p-4 text-muted-foreground">{icon}</div><h2 className="font-medium">{title}</h2><p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>{action && onAction && <button onClick={onAction} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"><Plus size={15}/>{action}</button>}</div>;
}
