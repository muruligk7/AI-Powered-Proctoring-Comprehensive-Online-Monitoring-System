import { SeverityLevel, EventType } from '@/types';
import { cn } from '@/lib/utils';
import {
  Eye,
  Clipboard,
  MousePointer2,
  Keyboard,
  Monitor,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Copy,
  ClipboardPaste,
} from 'lucide-react';

interface ViolationBadgeProps {
  eventType: EventType;
  severity: SeverityLevel;
  showIcon?: boolean;
}

const eventLabels: Record<EventType, string> = {
  tab_switch:       'Tab Switch',
  window_blur:      'Window Blur',
  fullscreen_exit:  'Fullscreen Exit',
  copy_attempt:     'Copy Attempt',
  paste_attempt:    'Paste Attempt',
  right_click:      'Right Click',
  keyboard_idle:    'Keyboard Idle',
  mouse_idle:       'Mouse Idle',
  rapid_typing:     'Rapid Typing',
  exam_started:     'Exam Started',
  exam_submitted:   'Exam Submitted',
};

const eventIcons: Record<EventType, React.ReactNode> = {
  tab_switch:       <ExternalLink className="h-3 w-3" />,
  window_blur:      <Eye className="h-3 w-3" />,
  fullscreen_exit:  <Monitor className="h-3 w-3" />,
  copy_attempt:     <Copy className="h-3 w-3" />,
  paste_attempt:    <ClipboardPaste className="h-3 w-3" />,
  right_click:      <MousePointer2 className="h-3 w-3" />,
  keyboard_idle:    <Keyboard className="h-3 w-3" />,
  mouse_idle:       <MousePointer2 className="h-3 w-3" />,
  rapid_typing:     <Keyboard className="h-3 w-3" />,
  exam_started:     <CheckCircle2 className="h-3 w-3" />,
  exam_submitted:   <Clipboard className="h-3 w-3" />,
};

const severityClasses: Record<SeverityLevel, string> = {
  low:    'bg-blue-50   text-blue-700   border-blue-200   dark:bg-blue-950/40  dark:text-blue-300  dark:border-blue-800',
  medium: 'bg-amber-50  text-amber-700  border-amber-200  dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  high:   'bg-red-50    text-red-700    border-red-200    dark:bg-red-950/40   dark:text-red-300   dark:border-red-800',
};

export const ViolationBadge = ({ eventType, severity, showIcon = true }: ViolationBadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border',
      severityClasses[severity]
    )}
  >
    {showIcon && eventIcons[eventType]}
    {eventLabels[eventType]}
  </span>
);
