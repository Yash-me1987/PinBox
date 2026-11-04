'use client';

import { Trash2, Archive } from 'lucide-react';

interface BulkActionBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  onArchiveSelected: () => void;
}

export function BulkActionBar({ selectedCount, onClearSelection, onDeleteSelected, onArchiveSelected }: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 rounded-lg border border-border bg-card px-6 py-3 shadow-xl">
      <span className="text-xs font-medium">{selectedCount} selected</span>
      <div className="h-4 w-[1px] bg-border" />
      <button onClick={onArchiveSelected} className="flex items-center gap-1.5 text-xs font-medium hover:text-primary">
        <Archive className="h-4 w-4" /> Archive
      </button>
      <button onClick={onDeleteSelected} className="flex items-center gap-1.5 text-xs font-medium text-destructive hover:opacity-80">
        <Trash2 className="h-4 w-4" /> Delete
      </button>
      <button onClick={onClearSelection} className="text-xs text-muted-foreground hover:text-foreground ml-2">
        Clear
      </button>
    </div>
  );
}
