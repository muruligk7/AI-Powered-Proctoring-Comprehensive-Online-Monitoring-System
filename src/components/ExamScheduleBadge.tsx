import { Clock, CalendarClock, CheckCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ExamScheduleStatus } from '@/hooks/useExamSchedule';

interface ExamScheduleBadgeProps {
  status: ExamScheduleStatus;
  countdown?: string | null;
  compact?: boolean;
}

export const ExamScheduleBadge = ({ status, countdown, compact = false }: ExamScheduleBadgeProps) => {
  if (status === 'always') {
    return (
      <Badge variant="secondary" className="flex items-center gap-1">
        <CheckCircle className="h-3 w-3" />
        {!compact && 'Always Available'}
      </Badge>
    );
  }

  if (status === 'upcoming') {
    return (
      <Badge variant="outline" className="flex items-center gap-1 border-amber-500/50 text-amber-600 dark:text-amber-400">
        <CalendarClock className="h-3 w-3" />
        {countdown ? `Starts in ${countdown}` : 'Upcoming'}
      </Badge>
    );
  }

  if (status === 'active') {
    return (
      <Badge variant="default" className="flex items-center gap-1 bg-green-500/20 text-green-700 dark:text-green-400 border border-green-500/30">
        <Clock className="h-3 w-3" />
        {countdown ? `Ends in ${countdown}` : 'Active Now'}
      </Badge>
    );
  }

  // ended
  return (
    <Badge variant="secondary" className="flex items-center gap-1 bg-muted text-muted-foreground">
      <XCircle className="h-3 w-3" />
      {!compact && 'Ended'}
    </Badge>
  );
};
