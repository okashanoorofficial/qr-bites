function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-2xl bg-muted ${className}`}
    />
  );
}

/** Customer menu while the table page loads. */
export function MenuSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-32 pt-6" aria-busy="true">
      <SkeletonBlock className="h-36 w-full rounded-card" />
      <div className="mt-6 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, index) => (
          <SkeletonBlock key={index} className="h-10 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div
            key={index}
            className="rounded-card bg-card p-2.5 shadow-sm shadow-primary/10"
          >
            <SkeletonBlock className="aspect-[4/3] w-full rounded-[14px]" />
            <SkeletonBlock className="mt-3 h-4 w-4/5" />
            <SkeletonBlock className="mt-2 h-3 w-full" />
            <SkeletonBlock className="mt-3 h-9 w-full rounded-full" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading the menu…</span>
    </div>
  );
}

/** Kitchen kanban columns while the first orders snapshot loads. */
export function KitchenSkeleton() {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3" aria-busy="true">
      {Array.from({ length: 3 }, (_, columnIndex) => (
        <div key={columnIndex} className="space-y-4">
          <SkeletonBlock className="h-16 w-full rounded-card" />
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="rounded-card border border-border/50 bg-card p-4"
            >
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-6 w-20" />
                <SkeletonBlock className="h-6 w-16 rounded-full" />
              </div>
              <SkeletonBlock className="mt-4 h-12 w-full" />
              <SkeletonBlock className="mt-4 h-3 w-3/4" />
              <SkeletonBlock className="mt-2 h-3 w-1/2" />
              <SkeletonBlock className="mt-4 h-11 w-full rounded-2xl" />
            </div>
          ))}
        </div>
      ))}
      <span className="sr-only">Loading kitchen orders…</span>
    </div>
  );
}

/** Admin data surfaces (stats grid or table) while loading. */
export function AdminSkeleton() {
  return (
    <div aria-busy="true">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <SkeletonBlock key={index} className="h-28 rounded-card" />
        ))}
      </div>
      <SkeletonBlock className="mt-6 h-72 w-full rounded-card" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
