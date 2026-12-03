import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  icon: ReactNode;
  value: string | number;
  label: string;
  trend?: { value: number; label: string };
  colorClass?: string;
  className?: string;
  delay?: number;
}

export const StatCard = ({ icon, value, label, trend, colorClass = 'text-primary', className, delay = 0 }: StatCardProps) => {
  const trendIcon = trend
    ? trend.value > 0
      ? <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
      : trend.value < 0
      ? <TrendingDown className="h-3.5 w-3.5 text-red-500" />
      : <Minus className="h-3.5 w-3.5 text-muted-foreground" />
    : null;

  const trendColor = trend
    ? trend.value > 0
      ? 'text-emerald-600 dark:text-emerald-400'
      : trend.value < 0
      ? 'text-red-600 dark:text-red-400'
      : 'text-muted-foreground'
    : '';

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 card-hover animate-fade-in-up',
        className
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10', colorClass.replace('text-', 'bg-').replace('primary', 'primary') + '/10')}>
          <span className={colorClass}>{icon}</span>
        </div>
        {trend && (
          <div className={cn('flex items-center gap-1 text-xs font-medium', trendColor)}>
            {trendIcon}
            <span>{Math.abs(trend.value)}% {trend.label}</span>
          </div>
        )}
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-foreground animate-count-up">{value}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
      </div>
    </div>
  );
};
