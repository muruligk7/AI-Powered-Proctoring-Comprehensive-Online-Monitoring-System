import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2, Clock, Tag, ChevronRight, Zap, Trophy, BarChart3,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { getCodingProblems } from '@/lib/codeService';
import { CodingProblem } from '@/types';
import { cn } from '@/lib/utils';

const DIFF_CONFIG = {
  easy:   { label: 'Easy',   cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
  medium: { label: 'Medium', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  hard:   { label: 'Hard',   cls: 'bg-red-500/15 text-red-500 border-red-500/30' },
};

const ProblemCard: React.FC<{ problem: CodingProblem; index: number; onStart: (id: string) => void }> = ({
  problem, index, onStart,
}) => {
  const diff = DIFF_CONFIG[problem.difficulty];

  return (
    <div
      className="group rounded-xl border border-border bg-card p-5 card-hover cursor-pointer hover:border-primary/40 transition-all"
      onClick={() => onStart(problem.id)}
    >
      <div className="flex items-start gap-4">
        {/* Index */}
        <div className="flex-shrink-0 flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-sm font-bold text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
          {String(index + 1).padStart(2, '0')}
        </div>

        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
              {problem.title}
            </h3>
            <Badge className={cn('text-xs border font-medium', diff.cls)}>
              {diff.label}
            </Badge>
          </div>

          {/* Tags */}
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {problem.tags.map(tag => (
              <span key={tag} className="text-xs text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                {tag}
              </span>
            ))}
          </div>

          {/* Meta */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {problem.timeLimit / 1000}s time limit
            </span>
            <span className="flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {problem.testCases.filter(t => !t.isHidden).length} public / {problem.testCases.length} total tests
            </span>
          </div>
        </div>

        <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
      </div>
    </div>
  );
};

const CodingProblemsStudent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const problems = getCodingProblems();

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'student')) {
      navigate('/');
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  const easy   = problems.filter(p => p.difficulty === 'easy').length;
  const medium = problems.filter(p => p.difficulty === 'medium').length;
  const hard   = problems.filter(p => p.difficulty === 'hard').length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        {/* Hero */}
        <div className="mb-8 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-4">
            <Code2 className="h-3.5 w-3.5" />
            Programming Challenges
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Coding Problems
          </h1>
          <p className="text-muted-foreground text-sm">
            Write and test solutions in Python, C, C++, or Java inside a professional editor.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-8 animate-fade-in-up stagger-1">
          {[
            { label: 'Easy',   count: easy,   color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: Zap },
            { label: 'Medium', count: medium, color: 'text-amber-500',   bg: 'bg-amber-500/10',   icon: BarChart3 },
            { label: 'Hard',   count: hard,   color: 'text-red-500',     bg: 'bg-red-500/10',     icon: Trophy },
          ].map(({ label, count, color, bg, icon: Icon }) => (
            <div key={label} className={cn('rounded-xl border border-border p-4 text-center', bg)}>
              <Icon className={cn('h-5 w-5 mx-auto mb-1', color)} />
              <p className={cn('text-xl font-bold', color)}>{count}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        {/* Problem list */}
        <div className="space-y-3 animate-fade-in-up stagger-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
            All Problems ({problems.length})
          </h2>
          {problems.map((problem, i) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              index={i}
              onStart={(id) => navigate(`/student/code/${id}`)}
            />
          ))}
        </div>

        {/* Info banner */}
        <div className="mt-8 rounded-xl border border-primary/20 bg-primary/5 p-4 animate-fade-in-up stagger-3">
          <div className="flex items-start gap-3">
            <Code2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground mb-1">Monaco Editor Environment</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Solutions are compiled and executed securely. Your code is auto-saved between sessions.
                Use <kbd className="px-1 py-0.5 bg-muted rounded text-xs font-mono">Ctrl+Enter</kbd> to format,
                and click <strong>Run</strong> to test with custom input.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CodingProblemsStudent;
