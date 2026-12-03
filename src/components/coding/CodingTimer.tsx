import React, { useEffect, useState, useRef } from 'react';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodingTimerProps {
  durationMinutes: number;
  onExpire?: () => void;
  className?: string;
}

export const CodingTimer: React.FC<CodingTimerProps> = ({
  durationMinutes, onExpire, className,
}) => {
  const totalSeconds = durationMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(totalSeconds);
    expiredRef.current = false;

    intervalRef.current = setInterval(() => {
      setRemaining(s => {
        if (s <= 1) {
          clearInterval(intervalRef.current!);
          if (!expiredRef.current) {
            expiredRef.current = true;
            onExpire?.();
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return () => clearInterval(intervalRef.current!);
  }, [totalSeconds, onExpire]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const isWarning = remaining <= 300;  // last 5 min
  const isCritical = remaining <= 60;  // last 1 min

  return (
    <div className={cn(
      'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-mono font-semibold tabular-nums transition-colors',
      isCritical
        ? 'bg-destructive/15 text-destructive animate-pulse'
        : isWarning
        ? 'bg-amber-500/15 text-amber-500'
        : 'bg-muted/50 text-muted-foreground',
      className,
    )}>
      <Clock className="h-3.5 w-3.5" />
      <span>
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </span>
    </div>
  );
};
