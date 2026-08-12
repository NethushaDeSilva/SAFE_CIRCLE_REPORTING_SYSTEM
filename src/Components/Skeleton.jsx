// Placeholder blocks shown while data loads. Showing the shape of the content
// keeps the layout from jumping when the real values arrive, which reads as
// faster than a "Loading..." message even when it takes the same time.

export function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-slate-200 dark:bg-slate-700 ${className}`}
    />
  );
}

// Matches the shape of SummaryCard so the tiles do not resize on load.
export function SummaryCardSkeleton() {
  return (
    <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900">
      <span className="w-1.5 shrink-0 bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
      <div className="flex min-h-28 flex-1 flex-col justify-center gap-2 px-5 py-4">
        <SkeletonBlock className="h-3 w-24" />
        <SkeletonBlock className="h-8 w-16" />
      </div>
    </div>
  );
}

// Stand-in rows for a table body while incidents load.
export function TableSkeleton({ rows = 3 }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-white/10">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-5 py-4">
          <SkeletonBlock className="h-3 w-20" />
          <SkeletonBlock className="h-3 flex-1" />
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}
