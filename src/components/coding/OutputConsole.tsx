import React from 'react';
import { RunResult, ExecutionStatus } from '@/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, Clock, AlertTriangle,
  Terminal, ChevronRight, Loader2,
} from 'lucide-react';

interface OutputConsoleProps {
  result: RunResult;
  status: ExecutionStatus;
  customInput: string;
  onCustomInputChange: (v: string) => void;
}

const StatusIcon: React.FC<{ status: ExecutionStatus }> = ({ status }) => {
  if (status === 'running' || status === 'submitting') {
    return <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />;
  }
  if (status === 'success') return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />;
  if (status === 'compile_error') return <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />;
  if (status === 'timeout') return <Clock className="h-3.5 w-3.5 text-amber-500" />;
  if (status === 'error') return <XCircle className="h-3.5 w-3.5 text-destructive" />;
  return <Terminal className="h-3.5 w-3.5 text-muted-foreground" />;
};

const statusLabel: Record<ExecutionStatus, string> = {
  idle: 'Output',
  running: 'Running…',
  submitting: 'Judging…',
  success: 'Accepted',
  error: 'Wrong Answer',
  compile_error: 'Compile Error',
  timeout: 'Time Limit Exceeded',
};

const OutputBlock: React.FC<{ label: string; content: string; variant?: 'error' | 'warn' | 'ok' }> = ({
  label, content, variant = 'ok',
}) => {
  const colors = {
    ok: 'text-foreground',
    error: 'text-red-400',
    warn: 'text-amber-400',
  };

  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</p>
      <pre className={cn(
        'text-xs font-mono whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2.5 min-h-[48px] leading-relaxed',
        colors[variant],
      )}>
        {content || <span className="text-muted-foreground/50 italic">—</span>}
      </pre>
    </div>
  );
};

export const OutputConsole: React.FC<OutputConsoleProps> = ({
  result, status, customInput, onCustomInputChange,
}) => {
  const isRunning = status === 'running' || status === 'submitting';

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-muted/20">
        <StatusIcon status={status} />
        <span className="text-xs font-semibold text-foreground">
          {statusLabel[status]}
        </span>
        {result.executionTime > 0 && (
          <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {result.executionTime} ms
          </span>
        )}
      </div>

      <Tabs defaultValue="output" className="flex-1 flex flex-col min-h-0">
        <TabsList className="h-8 rounded-none border-b border-border bg-transparent px-2 pt-1 justify-start gap-1 flex-shrink-0">
          <TabsTrigger value="output" className="h-6 text-xs px-2.5 rounded-md">Output</TabsTrigger>
          <TabsTrigger value="input" className="h-6 text-xs px-2.5 rounded-md">Custom Input</TabsTrigger>
        </TabsList>

        <TabsContent value="output" className="flex-1 min-h-0 mt-0">
          <ScrollArea className="h-full custom-scrollbar">
            <div className="p-4 space-y-4">
              {isRunning ? (
                <div className="flex items-center gap-3 py-6 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">{status === 'running' ? 'Executing your code…' : 'Running all test cases…'}</span>
                </div>
              ) : status === 'idle' ? (
                <div className="py-8 text-center">
                  <Terminal className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Click <ChevronRight className="h-3.5 w-3.5 inline mx-0.5" />
                    <strong>Run</strong> to execute your code
                  </p>
                </div>
              ) : (
                <>
                  {result.compilationError && (
                    <OutputBlock label="Compilation Error" content={result.compilationError} variant="error" />
                  )}
                  {result.stdout && (
                    <OutputBlock label="Standard Output" content={result.stdout} variant="ok" />
                  )}
                  {result.stderr && !result.compilationError && (
                    <OutputBlock label="Standard Error" content={result.stderr} variant="error" />
                  )}
                  {!result.stdout && !result.stderr && !result.compilationError && status !== 'idle' && (
                    <OutputBlock label="Standard Output" content="" variant="ok" />
                  )}
                </>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="input" className="flex-1 min-h-0 mt-0 p-4">
          <div className="h-full flex flex-col gap-2">
            <p className="text-xs text-muted-foreground">
              Custom stdin passed to your program when you click <strong>Run</strong>
            </p>
            <Textarea
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              placeholder="Enter custom input here…"
              className="flex-1 font-mono text-xs resize-none bg-muted/30 border-border"
              spellCheck={false}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
