import { cn } from '@/lib/utils';

interface RiskScoreGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const RiskScoreGauge = ({ score, size = 'md', showLabel = true }: RiskScoreGaugeProps) => {
  const getScoreColor = (s: number) => {
    if (s < 25) return '#10b981'; // emerald-500
    if (s < 50) return '#f59e0b'; // amber-500
    if (s < 75) return '#f97316'; // orange-500
    return '#ef4444';             // red-500
  };

  const getScoreTextClass = (s: number) => {
    if (s < 25) return 'text-emerald-500';
    if (s < 50) return 'text-amber-500';
    if (s < 75) return 'text-orange-500';
    return 'text-red-500';
  };

  const getRiskLevel = (s: number) => {
    if (s < 25) return 'Low Risk';
    if (s < 50) return 'Moderate';
    if (s < 75) return 'High Risk';
    return 'Critical';
  };

  const sizeMap = {
    sm: { container: 'w-14 h-14', text: 'text-base', r: 22, strokeWidth: 5, cx: 28, cy: 28, vb: '0 0 56 56' },
    md: { container: 'w-24 h-24', text: 'text-2xl',  r: 36, strokeWidth: 7, cx: 46, cy: 46, vb: '0 0 92 92' },
    lg: { container: 'w-32 h-32', text: 'text-3xl',  r: 48, strokeWidth: 8, cx: 62, cy: 62, vb: '0 0 124 124' },
  };

  const { container, text, r, strokeWidth, cx, cy, vb } = sizeMap[size];
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const color = getScoreColor(score);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={cn('relative', container)}>
        <svg className="w-full h-full -rotate-90" viewBox={vb}>
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-muted/30"
          />
          {/* Progress */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)',
              filter: `drop-shadow(0 0 4px ${color}66)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={cn('font-bold tabular-nums', text, getScoreTextClass(score))}>
            {score}
          </span>
        </div>
      </div>

      {showLabel && (
        <div className="flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
          <span className="text-xs text-muted-foreground font-medium">{getRiskLevel(score)}</span>
        </div>
      )}
    </div>
  );
};
