import { cn } from '@/lib/utils';

// ── Card Skeleton ──────────────────────────────────────────────────────────────
export const CardSkeleton = ({ className }: { className?: string }) => (
  <div className={cn('rounded-xl border border-border bg-card p-5 space-y-3', className)}>
    <div className="flex items-center gap-3">
      <div className="skeleton h-10 w-10 rounded-xl" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-3 w-1/3" />
      </div>
    </div>
  </div>
);

// ── Table Row Skeleton ─────────────────────────────────────────────────────────
export const TableRowSkeleton = ({ cols = 5 }: { cols?: number }) => (
  <tr>
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className="skeleton h-4" style={{ width: `${60 + (i % 3) * 20}%` }} />
      </td>
    ))}
  </tr>
);

// ── Stats Grid Skeleton ────────────────────────────────────────────────────────
export const StatsGridSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className={`grid gap-4 grid-cols-2 md:grid-cols-${Math.min(count, 4)}`}>
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

// ── Generic Skeleton Block ────────────────────────────────────────────────────
export const SkeletonBlock = ({ className }: { className?: string }) => (
  <div className={cn('skeleton', className)} />
);

// ── Full Page Loading ─────────────────────────────────────────────────────────
export const PageLoadingSkeleton = () => (
  <div className="p-6 space-y-6 animate-fade-in">
    <div className="space-y-2">
      <SkeletonBlock className="h-8 w-48" />
      <SkeletonBlock className="h-4 w-72" />
    </div>
    <StatsGridSkeleton count={4} />
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <SkeletonBlock className="h-6 w-32" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <SkeletonBlock className="h-4 w-1/4" />
          <SkeletonBlock className="h-4 w-1/3" />
          <SkeletonBlock className="h-4 w-16" />
          <SkeletonBlock className="h-4 w-12 ml-auto" />
        </div>
      ))}
    </div>
  </div>
);
