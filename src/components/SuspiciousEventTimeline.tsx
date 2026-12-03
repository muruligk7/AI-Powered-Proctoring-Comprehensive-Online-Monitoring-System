import { BehavioralEvent } from '@/types';
import { ViolationBadge } from './ViolationBadge';
import { cn } from '@/lib/utils';

interface SuspiciousEventTimelineProps {
  events: BehavioralEvent[];
  maxItems?: number;
  className?: string;
}

export const SuspiciousEventTimeline = ({ events, maxItems = 20, className }: SuspiciousEventTimelineProps) => {
  const displayEvents = events.slice(0, maxItems);

  if (events.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-4">
        No behavioral events recorded.
      </p>
    );
  }

  return (
    <div className={cn('space-y-0', className)}>
      {displayEvents.map((event, idx) => (
        <div key={event.id} className="flex gap-3 animate-fade-in-up" style={{ animationDelay: `${idx * 30}ms` }}>
          {/* Timeline line + dot */}
          <div className="flex flex-col items-center">
            <div
              className={cn(
                'relative flex h-2.5 w-2.5 flex-shrink-0 rounded-full mt-2',
                event.severity === 'high'
                  ? 'bg-destructive'
                  : event.severity === 'medium'
                  ? 'bg-amber-500'
                  : 'bg-blue-500'
              )}
            />
            {idx < displayEvents.length - 1 && (
              <div className="w-px flex-1 bg-border mt-1 mb-1 min-h-[12px]" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 pb-3 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <ViolationBadge eventType={event.eventType} severity={event.severity} />
              <span className="text-xs text-muted-foreground flex-shrink-0 font-mono">
                {new Date(event.timestamp).toLocaleTimeString()}
              </span>
            </div>
            {event.details && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate">{event.details}</p>
            )}
          </div>
        </div>
      ))}

      {events.length > maxItems && (
        <p className="text-xs text-muted-foreground text-center pt-2">
          + {events.length - maxItems} more events
        </p>
      )}
    </div>
  );
};
