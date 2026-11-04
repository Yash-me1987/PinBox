export default function Loading() {
  return (
    <main aria-label="Loading Pinbox" aria-busy="true" className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className="hidden w-[280px] shrink-0 border-r border-border p-6 md:block">
          <div className="pinbox-skeleton h-10 w-36 rounded-xl" />
          <div className="mt-12 space-y-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="pinbox-skeleton h-11 rounded-full" />)}</div>
        </aside>
        <section className="min-w-0 flex-1 p-5 sm:p-8">
          <div className="pinbox-skeleton h-12 w-full rounded-full" />
          <div className="mt-9 flex items-end justify-between gap-4"><div><div className="pinbox-skeleton h-8 w-36 rounded-lg" /><div className="pinbox-skeleton mt-3 h-4 w-48 rounded-md" /></div><div className="pinbox-skeleton hidden h-10 w-32 rounded-full sm:block" /></div>
          <div className="mt-8 columns-2 gap-4 sm:columns-3 lg:columns-4 2xl:columns-5">
            {[190, 250, 160, 220, 280, 175, 235, 200].map((height, i) => <div key={i} className="mb-4 break-inside-avoid"><div className="pinbox-skeleton rounded-2xl" style={{ height }} /><div className="pinbox-skeleton mt-3 h-4 w-3/4 rounded-md" /><div className="pinbox-skeleton mt-2 h-3 w-1/2 rounded-md" /></div>)}
          </div>
          <p className="sr-only">Loading your saved links…</p>
        </section>
      </div>
    </main>
  );
}
