'use client';

import { Archive, Bookmark, Clock3, Folder, Heart, Layers3, Settings, Tag, TimerReset, CircleDashed, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Image from 'next/image';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const groups = [
  { label: 'LIBRARY', items: [
    { id: 'home', label: 'All Saved', icon: Bookmark },
    { id: 'recent', label: 'Recently Added', icon: Clock3 },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'unreviewed', label: 'Unreviewed', icon: CircleDashed },
  ] },
  { label: 'ORGANIZE', items: [
    { id: 'collections', label: 'Collections', icon: Folder },
    { id: 'categories', label: 'Categories', icon: Tag },
  ] },
  { label: 'REVIEW', items: [
    { id: 'reminders', label: 'Reminders', icon: TimerReset },
    { id: 'in-progress', label: 'In Progress', icon: Layers3 },
    { id: 'archived', label: 'Archived', icon: Archive },
  ] },
];

export function Sidebar({ activeTab, setActiveTab, collapsed = false, onToggleCollapsed }: SidebarProps) {
  return (
    <aside className={`relative hidden h-full shrink-0 flex-col justify-between pinbox-sidebar border-r p-3 transition-[width] duration-200 md:flex ${collapsed ? 'w-[76px]' : 'w-64'}`}>
      <div>
        <div className={`mb-7 flex items-center gap-2 px-2 pt-2 ${collapsed ? 'justify-center px-0' : ''}`}>
          <Image src="/logo-icon.png" alt="Pinbox logo" width={34} height={34} className="h-8 w-8 rounded-md object-contain" priority />
          {!collapsed && <div className="min-w-0"><span className="text-lg font-semibold tracking-tight">Pinbox</span><p className="whitespace-nowrap text-[10px] text-muted-foreground">Save everything. Find anything.</p></div>}
        </div>
        <nav aria-label="Main navigation" className="space-y-5">
          {groups.map((group) => <div key={group.label}>
            {!collapsed && <p className="mb-2 px-3 text-[10px] font-semibold tracking-[.16em] text-muted-foreground">{group.label}</p>}
            <div className="space-y-1">{group.items.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return <button key={id} title={collapsed ? label : undefined} aria-label={label} aria-current={active ? 'page' : undefined} onClick={() => setActiveTab(id)} className={`flex w-full items-center gap-3 pinbox-nav-item rounded-lg px-3 py-2.5 text-sm transition-colors ${collapsed ? 'justify-center px-0' : ''} ${active ? 'bg-foreground font-medium text-background' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>
                <Icon className="h-[17px] w-[17px] shrink-0"/><span className={collapsed ? 'sr-only' : ''}>{label}</span>
              </button>;
            })}</div>
          </div>)}
        </nav>
      </div>
      <div className="space-y-1 border-t border-border pt-3">
        <button onClick={() => setActiveTab('settings')} title={collapsed ? 'Settings' : undefined} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${collapsed ? 'justify-center px-0' : ''} ${activeTab === 'settings' ? 'bg-secondary font-medium' : 'text-muted-foreground hover:bg-secondary/60'}`}><Settings className="h-[17px] w-[17px]"/><span className={collapsed ? 'sr-only' : ''}>Settings</span></button>
        {onToggleCollapsed && <button onClick={onToggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:bg-secondary/60 ${collapsed ? 'justify-center px-0' : ''}`}>{collapsed ? <PanelLeftOpen size={16}/> : <><PanelLeftClose size={16}/> Collapse sidebar</>}</button>}
      </div>
    </aside>
  );
}
