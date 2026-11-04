'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { LinkItem } from '@/types/link';
import { Archive, ExternalLink, Heart, Trash2, Globe2, Youtube, Instagram, Github, Music2, Pin } from 'lucide-react';

interface LinkCardProps {
  link: LinkItem;
  onOpen?: (link: LinkItem) => void;
  onDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
  onRestore?: (id: string) => void;
  onFavorite?: (id: string, favorite: boolean) => void;
}

const platformArt: Record<string, { background: string; foreground: string; label: string }> = {
  youtube: { background: 'linear-gradient(135deg,#f7d7d4,#f3a9a1)', foreground: '#8e201b', label: 'YouTube' },
  instagram: { background: 'linear-gradient(135deg,#f8dfc9,#e9b4c7 55%,#b9b5e9)', foreground: '#653d6e', label: 'Instagram' },
  tiktok: { background: 'linear-gradient(135deg,#d6e8e6,#a7c6c5)', foreground: '#183c3b', label: 'TikTok' },
  pinterest: { background: 'linear-gradient(135deg,#f3d9d8,#e8b9b5)', foreground: '#8c2929', label: 'Pinterest' },
  reddit: { background: 'linear-gradient(135deg,#f8e0c7,#edc29a)', foreground: '#85471b', label: 'Reddit' },
  github: { background: 'linear-gradient(135deg,#e5e2df,#c9c5c0)', foreground: '#292725', label: 'GitHub' },
  x: { background: 'linear-gradient(135deg,#e4e4e4,#c8c8c8)', foreground: '#222222', label: 'X' },
  website: { background: 'linear-gradient(135deg,#e9e4db,#d7cbbb)', foreground: '#4c453c', label: 'Website' },
};

function youtubeThumbnail(url: string) {
  try {
    const parsed = new URL(url);
    let id = parsed.hostname.includes('youtu.be') ? parsed.pathname.slice(1) : parsed.searchParams.get('v');
    if (!id && parsed.pathname.includes('/shorts/')) id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  } catch { return null; }
}

export function LinkCard({ link, onOpen, onDelete, onArchive, onRestore, onFavorite }: LinkCardProps) {
  let domain = link.url;
  try { domain = new URL(link.url).hostname.replace(/^www\./, ''); } catch { /* Keep the original URL visible. */ }
  const art = platformArt[link.platform] ?? platformArt.website;
  const thumbnail = link.platform === 'youtube' ? youtubeThumbnail(link.url) : null;
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const PlatformIcon = link.platform === 'youtube' ? Youtube : link.platform === 'instagram' ? Instagram : link.platform === 'github' ? Github : link.platform === 'tiktok' ? Music2 : link.platform === 'pinterest' ? Pin : Globe2;
  return (
    <article className="pinbox-pin group min-w-0 transition-all duration-200">
      <div className="pinbox-pin-art" style={{ '--pin-art-bg': art.background } as React.CSSProperties}>
        {thumbnail && !thumbnailFailed ? <Image unoptimized width={480} height={360} className="pinbox-thumb" src={thumbnail} alt={`${link.title || art.label} preview`} loading="lazy" onError={() => setThumbnailFailed(true)} /> : <div className="pinbox-art-fallback flex min-h-[168px] w-full flex-col items-center justify-center gap-3 px-5 py-8 text-center" style={{ background: art.background, color: art.foreground }}><div className="rounded-2xl bg-white/60 p-4 shadow-sm backdrop-blur-sm"><PlatformIcon size={32} strokeWidth={1.7}/></div><span className="text-xs font-semibold uppercase tracking-[.18em]">{art.label}</span><span className="max-w-[90%] truncate text-[11px] opacity-75">{domain}</span></div>}
        <div className="pinbox-pin-actions absolute right-3 top-3 flex items-center gap-2">
          {onFavorite && <button type="button" aria-label={link.favorite ? 'Remove favorite' : 'Add favorite'} aria-pressed={Boolean(link.favorite)} onClick={() => onFavorite(link.id, !link.favorite)} className={`rounded-full bg-white px-3 py-2 text-sm shadow-md transition-colors ${link.favorite ? 'text-rose-600' : 'text-neutral-700 hover:text-rose-600'}`}><Heart size={17} fill={link.favorite ? 'currentColor' : 'none'}/></button>}
          <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label="Open original link" title="Open original link" className="rounded-full bg-white p-2.5 text-neutral-800 shadow-md hover:bg-neutral-100"><ExternalLink size={16}/></a>
        </div>
      </div>
      <div className="px-1 pb-1 pt-3">
        <button type="button" onClick={() => onOpen?.(link)} className="block w-full min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
          <h3 className="line-clamp-2 break-words text-[14px] font-semibold leading-snug text-foreground transition-colors group-hover:text-foreground">{link.title || domain}</h3>
          {link.description && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{link.description}</p>}
        </button>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground"><span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary p-1 text-muted-foreground">{faviconFailed ? <Globe2 size={12} aria-hidden="true"/> : <Image unoptimized width={64} height={64} src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`} alt="" className="h-full w-full object-contain" loading="lazy" onError={() => setFaviconFailed(true)}/>}</span><span className="min-w-0 truncate">{domain}</span><span className="ml-auto shrink-0">#{link.displayId}</span></div>
        {!!link.keywords?.length && <div className="mt-2 flex flex-wrap gap-1.5">{link.keywords.slice(0, 3).map((keyword) => <span key={keyword} className="max-w-full truncate rounded-full bg-secondary px-2.5 py-1 text-[10px] text-secondary-foreground">{keyword}</span>)}{link.keywords.length > 3 && <span className="px-1 py-1 text-[10px] text-muted-foreground">+{link.keywords.length - 3}</span>}</div>}
        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
          <span>{Number.isNaN(Date.parse(link.createdAt)) ? 'Saved' : new Date(link.createdAt).toLocaleDateString()}</span>
          <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
            {link.status === 'archived' ? (onRestore && <button type="button" aria-label="Restore link" title="Restore link" onClick={() => onRestore(link.id)} className="rounded-full p-1.5 hover:bg-secondary hover:text-foreground"><Archive size={14}/></button>) : (onArchive && <button type="button" aria-label="Archive link" title="Archive link" onClick={() => onArchive(link.id)} className="rounded-full p-1.5 hover:bg-secondary hover:text-foreground"><Archive size={14}/></button>)}
            {onDelete && <button type="button" aria-label="Delete link" title="Delete link" onClick={() => setConfirmDelete(true)} className="rounded-full p-1.5 hover:bg-destructive/10 hover:text-destructive"><Trash2 size={14}/></button>}
          </div>
        </div>
      </div>
      {confirmDelete && <div className="pinbox-delete-confirm mt-2 flex items-center justify-between gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5" role="group" aria-label="Confirm link deletion"><span className="text-xs text-foreground">Delete this saved link?</span><div className="flex shrink-0 items-center gap-1.5"><button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">Cancel</button><button type="button" onClick={() => { setConfirmDelete(false); onDelete?.(link.id); }} className="rounded-full bg-destructive px-2.5 py-1.5 text-xs font-medium text-destructive-foreground hover:opacity-90">Delete</button></div></div>}
    </article>
  );
}
