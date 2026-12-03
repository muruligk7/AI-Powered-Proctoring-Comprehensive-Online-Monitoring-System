import React from 'react';
import { TestCase, TestCaseResult, ExecutionStatus } from '@/types';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, Circle, Lock,
  ChevronDown, ChevronRight, Clock, Loader2,
} from 'lucide-react';
import { useState } from 'react';

interface TestCasePanelProps {
  testCases: TestCase[];
  results: TestCaseResult[];
  status: ExecutionStatus;
  activeId: string;
  onSelectCase: (id: string) => void;
}

const CaseIcon: React.FC<{ result?: TestCaseResult; isHidden: boolean; status: ExecutionStatus }> = ({
  result, isHidden, status,
}) => {
  const running = status === 'submitting';
  if (running && !result) return <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />;
  if (!result) return isHidden
    ? <Lock className="h-3.5 w-3.5 text-muted-foreground/40" />
    : <Circle className="h-3.5 w-3.5 text-muted-foreground/40" />;
  return result.passed
    ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
    : <XCircle className="h-3.5 w-3.5 text-destructive" />;
};

const TestCaseDetail: React.FC<{ tc: TestCase; result?: TestCaseResult }> = ({ tc, result }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-3 py-2 text-xs hover:bg-muted/40 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2">
          <CaseIcon result={result} isHidden={tc.isHidden} status="idle" />
          <span className="font-medium text-foreground">{tc.label}</span>
          {tc.isHidden && <span className="text-muted-foreground/60 text-[10px]">(hidden)</span>}
          {result?.executionTime && (
            <span className="flex items-center gap-0.5 text-muted-foreground/70">
              <Clock className="h-3 w-3" />{result.executionTime}ms
            </span>
          )}
        </div>
        {open ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
               : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border bg-muted/20 p-3 space-y-2 text-xs font-mono">
          {!tc.isHidden && (
            <div>
              <span className="font-sans text-muted-foreground">Input:</span>
              <pre className="mt-1 text-foreground/80 whitespace-pre-wrap">{tc.input}</pre>
            </div>
          )}
          {result && (
            <>
              <div>
                <span className="font-sans text-muted-foreground">Expected:</span>
                <pre className="mt-1 text-foreground/80">{result.expectedOutput}</pre>
              </div>
              <div>
                <span className="font-sans text-muted-foreground">Got:</span>
                <pre className={cn(
                  'mt-1',
                  result.passed ? 'text-emerald-400' : 'text-red-400',
                )}>
                  {tc.isHidden && !result.passed ? '(hidden)' : result.actualOutput}
                </pre>
              </div>
            </>
          )}
          {!result && !tc.isHidden && (
            <div>
              <span className="font-sans text-muted-foreground">Expected:</span>
              <pre className="mt-1 text-foreground/80">{tc.expectedOutput}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const TestCasePanel: React.FC<TestCasePanelProps> = ({
  testCases, results, status,
}) => {
  const submitted = results.length > 0;
  const passed = results.filter(r => r.passed).length;
  const total = results.length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/20 flex-shrink-0">
        <span className="text-xs font-semibold text-foreground">
          Test Cases
        </span>
        {submitted && (
          <span className={cn(
            'text-xs font-bold px-2 py-0.5 rounded-full',
            passed === total
              ? 'bg-emerald-500/15 text-emerald-500'
              : 'bg-destructive/15 text-destructive',
          )}>
            {passed}/{total} passed
          </span>
        )}
      </div>

      <ScrollArea className="flex-1 custom-scrollbar">
        <div className="p-3 space-y-2">
          {status === 'submitting' && !submitted && (
            <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground px-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Running all test cases…
            </div>
          )}

          {testCases.map(tc => {
            const result = results.find(r => r.testCaseId === tc.id);
            return (
              <TestCaseDetail key={tc.id} tc={tc} result={result} />
            );
          })}
        </div>
      </ScrollArea>

      {/* Summary bar after submit */}
      {submitted && (
        <div className={cn(
          'flex-shrink-0 border-t border-border px-4 py-3 text-center',
          passed === total
            ? 'bg-emerald-500/10'
            : 'bg-destructive/10',
        )}>
          {passed === total ? (
            <div className="flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span className="text-sm font-bold text-emerald-500">All tests passed! 🎉</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-sm font-bold text-destructive">
                {total - passed} test{total - passed !== 1 ? 's' : ''} failing
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
