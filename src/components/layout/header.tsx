'use client';

import { Search, Plus, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
interface HeaderProps { searchQuery: string; setSearchQuery: (query: string) => void; onOpenQuickSave: () => void; }
export function Header({ searchQuery, setSearchQuery, onOpenQuickSave }: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === 'dark';
  return <header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-md sm:px-8">
    <div className="relative min-w-0 max-w-none flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><input id="pinbox-search" type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search title, topic, keyword or #ID…" aria-label="Search saved links" className="pinbox-search w-full py-3 pl-11 pr-24 text-sm outline-none transition-shadow placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"/><kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline-block">Ctrl K</kbd></div>
    <button type="button" onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className="pinbox-theme-toggle inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-secondary" disabled={!mounted}><span className="sr-only">{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>{isDark ? <Sun size={18}/> : <Moon size={18}/>}</button>
    <button onClick={onOpenQuickSave} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 sm:px-5"><Plus size={16}/><span className="hidden sm:inline">Add Link</span><span className="sm:hidden">Add</span></button>
  </header>;
}
