import { useState, useCallback } from 'react';
import { Brain, RefreshCw, ShieldAlert, ShieldCheck, ShieldQuestion, AlertCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ExamSession, GroqExplanation, AIInsightLevel, AIExplanationState } from '@/types';
import { fetchAIExplanation } from '@/lib/groqService';

interface AIExplanationPanelProps {
  session: ExamSession;
  /** Pass pre-fetched state to avoid re-fetching */
  initialState?: AIExplanationState;
  className?: string;
}

const severityConfig: Record<AIInsightLevel, { color: string; bg: string; border: string; icon: typeof ShieldCheck; label: string }> = {
  safe: {
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    border: 'border-emerald-200 dark:border-emerald-800',
    icon: ShieldCheck,
    label: 'Safe',
  },
  suspicious: {
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    border: 'border-amber-200 dark:border-amber-800',
    icon: ShieldQuestion,
    label: 'Suspicious',
  },
  critical: {
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800',
    icon: ShieldAlert,
    label: 'Critical',
  },
};

function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton h-4 rounded', className)} />;
}

export const AIExplanationPanel = ({ session, initialState, className }: AIExplanationPanelProps) => {
  const [state, setState] = useState<AIExplanationState>(
    initialState ?? { data: null, isLoading: false, error: null }
  );

  const analyze = useCallback(async () => {
    setState({ data: null, isLoading: true, error: null });
    try {
      const result = await fetchAIExplanation(session);
      setState({ data: result, isLoading: false, error: null });
    } catch {
      setState({ data: null, isLoading: false, error: 'Failed to generate AI explanation.' });
    }
  }, [session]);

  const config = state.data ? severityConfig[state.data.severityLevel] : null;
  const SeverityIcon = config?.icon ?? ShieldCheck;

  return (
    <div className={cn('rounded-xl border border-border bg-card overflow-hidden', className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-accent/30">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15">
            <Brain className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">AI Analysis</p>
            <p className="text-xs text-muted-foreground">Powered by Groq · Llama 3.1</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs gap-1.5"
          onClick={analyze}
          disabled={state.isLoading}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', state.isLoading && 'animate-spin')} />
          {state.data ? 'Regenerate' : 'Analyze'}
        </Button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Loading state */}
        {state.isLoading && (
          <div className="space-y-3 animate-fade-in">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <div className="flex gap-2 mt-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </div>
        )}

        {/* Error state */}
        {state.error && !state.isLoading && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Empty / not yet analyzed */}
        {!state.data && !state.isLoading && !state.error && (
          <div className="text-center py-6">
            <Sparkles className="h-8 w-8 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              Click <span className="font-medium text-foreground">Analyze</span> to generate an AI-powered
              behavioral explanation for this session.
            </p>
          </div>
        )}

        {/* Results */}
        {state.data && !state.isLoading && config && (
          <div className="space-y-4 animate-fade-in-up">
            {/* Severity + Verdict */}
            <div className={cn('flex items-start gap-3 rounded-lg border p-3', config.bg, config.border)}>
              <SeverityIcon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', config.color)} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className={cn('text-xs font-bold border', config.color, config.border, config.bg)}>
                    {config.label}
                  </Badge>
                  <span className="text-sm font-semibold text-foreground">{state.data.verdict}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Generated {state.data.generatedAt.toLocaleTimeString()}
                </p>
              </div>
            </div>

            {/* Summary */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Behavioral Summary
              </p>
              <p className="text-sm text-foreground leading-relaxed">{state.data.summary}</p>
            </div>

            {/* Teacher explanation */}
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Recommendation for Teacher
              </p>
              <p className="text-sm text-foreground leading-relaxed italic">
                "{state.data.teacherExplanation}"
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
