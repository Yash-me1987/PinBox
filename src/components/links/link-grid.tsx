'use client';

import { useState } from 'react';
import type { LinkItem } from '@/types/link';
import { LinkCard } from './link-card';
import { LinkDetailPanel } from './link-detail-panel';
import { useLinks } from '@/hooks/use-links';

interface LinkGridProps { links: LinkItem[]; view?: 'grid' | 'list'; onChanged?: () => void; }
export function LinkGrid({ links, view = 'grid' }: LinkGridProps) {
  const { deleteLink, setStatus, updateLink } = useLinks();
  const [selected, setSelected] = useState<LinkItem | null>(null);
  return <>
    <div className={view === 'list' ? 'flex flex-col gap-2' : 'pinbox-masonry'}>
      {links.map((link) => <div key={link.id} className={view === 'list' ? '[&>article]:flex [&>article]:items-center [&>article]:gap-4 [&>article]:p-3 [&>article>button]:mt-0 [&>article>div:last-child]:ml-auto [&>article>div:last-child]:mt-0 [&>article>div:last-child]:border-0 [&>article>div:last-child]:pt-0' : 'pinbox-masonry-item'}>
        <LinkCard link={link} onOpen={setSelected} onDelete={(id) => void deleteLink(id)} onArchive={(id) => void setStatus(id, 'archived')} onRestore={(id) => void setStatus(id, 'unreviewed')} onFavorite={(id, favorite) => void updateLink(id, { favorite })}/>
      </div>)}
    </div>
    <LinkDetailPanel link={selected} onClose={() => setSelected(null)}/>
  </>;
}
