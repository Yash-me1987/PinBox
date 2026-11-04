'use client';

import { useState } from 'react';
import { X, Download, AlertCircle } from 'lucide-react';
import { exportLibraryJSON } from '@/lib/import-export/export-data';
import { importLibraryJSON } from '@/lib/import-export/import-data';

interface ImportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportExportDialog({ open, onOpenChange }: ImportExportDialogProps) {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!open) return null;

  const handleExport = async () => {
    try {
      const json = await exportLibraryJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pinbox-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess('Library exported successfully.');
    } catch {
      setError('Failed to export library.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const res = await importLibraryJSON(text, mode);
      setSuccess(`Successfully imported ${res.importedCount} items.`);
      e.target.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backup file structure.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-lg">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <h2 className="text-lg font-semibold">Backup & Restore</h2>
          <button onClick={() => onOpenChange(false)} className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-6">
          <div>
            <h3 className="text-sm font-medium">Export Library</h3>
            <p className="text-xs text-muted-foreground mb-2">Download a JSON backup of all links, categories, and collections.</p>
            <button onClick={handleExport} className="flex items-center gap-2 rounded bg-secondary px-4 py-2 text-xs font-medium text-secondary-foreground hover:bg-secondary/80">
              <Download className="h-4 w-4" /> Export JSON
            </button>
          </div>

          <div className="border-t border-border pt-4">
            <h3 className="text-sm font-medium">Import Library</h3>
            <p className="text-xs text-muted-foreground mb-2">Restore or merge items from a previous JSON backup.</p>
            
            <div className="flex gap-4 mb-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="radio" name="importMode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
                Merge
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="radio" name="importMode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                Replace
              </label>
            </div>

            <input
              type="file"
              accept=".json"
              onChange={handleFileImport}
              className="text-xs text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="rounded bg-primary/10 p-3 text-xs text-primary font-medium">
              {success}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
