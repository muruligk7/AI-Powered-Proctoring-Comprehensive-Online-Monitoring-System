import React from 'react';
import { CodingProblem } from '@/types';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface ProblemPanelProps {
  problem: CodingProblem;
}

const DIFF_CONFIG = {
  easy:   { label: 'Easy',   cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
  medium: { label: 'Medium', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  hard:   { label: 'Hard',   cls: 'bg-red-500/15 text-red-500 border-red-500/30' },
};

// Very lightweight markdown-to-JSX: handles **bold**, `code`, ``` blocks, and \n
function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, li) => {
    // Code block delimiters
    if (line.startsWith('```')) return null;

    // Parse inline `code` and **bold**
    const parts: React.ReactNode[] = [];
    let remaining = line;
    let key = 0;

    while (remaining.length > 0) {
      const backtick = remaining.indexOf('`');
      const dblStar = remaining.indexOf('**');

      if (backtick === -1 && dblStar === -1) {
        parts.push(<span key={key++}>{remaining}</span>);
        break;
      }

      const first = Math.min(
        backtick === -1 ? Infinity : backtick,
        dblStar === -1 ? Infinity : dblStar,
      );

      if (first === backtick) {
        parts.push(<span key={key++}>{remaining.slice(0, backtick)}</span>);
        const end = remaining.indexOf('`', backtick + 1);
        if (end === -1) { parts.push(<span key={key++}>{remaining.slice(backtick)}</span>); break; }
        parts.push(
          <code key={key++} className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs text-primary">
            {remaining.slice(backtick + 1, end)}
          </code>
        );
        remaining = remaining.slice(end + 1);
      } else {
        parts.push(<span key={key++}>{remaining.slice(0, dblStar)}</span>);
        const end = remaining.indexOf('**', dblStar + 2);
        if (end === -1) { parts.push(<span key={key++}>{remaining.slice(dblStar)}</span>); break; }
        parts.push(<strong key={key++}>{remaining.slice(dblStar + 2, end)}</strong>);
        remaining = remaining.slice(end + 2);
      }
    }

    return <p key={li} className="leading-relaxed">{parts}</p>;
  }).filter(Boolean) as React.ReactNode[];
}

export const ProblemPanel: React.FC<ProblemPanelProps> = ({ problem }) => {
  const diff = DIFF_CONFIG[problem.difficulty];

  return (
    <ScrollArea className="h-full custom-scrollbar">
      <div className="p-5 space-y-5">
        {/* Title + badges */}
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge className={cn('text-xs border font-medium', diff.cls)}>
              {diff.label}
            </Badge>
            {problem.tags.map(tag => (
              <Badge key={tag} variant="outline" className="text-xs text-muted-foreground">
                {tag}
              </Badge>
            ))}
          </div>
          <h2 className="text-base font-bold text-foreground">{problem.title}</h2>
          <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
            <span>⏱ {problem.timeLimit / 1000}s time limit</span>
            <span>💾 {problem.memoryLimit} MB memory</span>
          </div>
        </div>

        {/* Description */}
        <div className="prose-sm space-y-2 text-sm text-foreground/90">
          {renderMarkdown(problem.description)}
        </div>

        {/* Examples */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Examples
          </h3>
          {problem.examples.map((ex, i) => (
            <div key={i} className="rounded-lg border border-border bg-muted/30 overflow-hidden">
              <div className="px-3 py-2 border-b border-border bg-muted/50">
                <span className="text-xs font-semibold text-muted-foreground">Example {i + 1}</span>
              </div>
              <div className="p-3 space-y-2 text-xs font-mono">
                <div>
                  <span className="text-muted-foreground">Input:&nbsp;&nbsp;</span>
                  <span className="text-foreground whitespace-pre-wrap">{ex.input}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Output:&nbsp;</span>
                  <span className="text-foreground">{ex.output}</span>
                </div>
                {ex.explanation && (
                  <div className="pt-1 border-t border-border/50 text-muted-foreground not-italic">
                    <span className="font-sans">Explanation: {ex.explanation}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Constraints */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Constraints
          </h3>
          <ul className="space-y-1">
            {problem.constraints.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-foreground/80">
                <span className="text-primary mt-0.5 flex-shrink-0">•</span>
                <code className="font-mono">{c}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ScrollArea>
  );
};
