import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LanguageSelector } from './LanguageSelector';
import { CodingTimer } from './CodingTimer';
import { CodingLanguage, CodingProblem, ExecutionStatus } from '@/types';
import {
  Play, Upload, RotateCcw, ChevronLeft,
  Loader2, CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface CodingToolbarProps {
  problem: CodingProblem;
  language: CodingLanguage;
  onLanguageChange: (lang: CodingLanguage) => void;
  onRun: () => void;
  onSubmit: () => void;
  onReset: () => void;
  status: ExecutionStatus;
}

export const CodingToolbar: React.FC<CodingToolbarProps> = ({
  problem, language, onLanguageChange,
  onRun, onSubmit, onReset, status,
}) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const isRunning = status === 'running';
  const isSubmitting = status === 'submitting';
  const isBusy = isRunning || isSubmitting;

  const handleReset = () => {
    onReset();
    toast({ title: 'Code reset', description: 'Editor cleared to starter template.' });
  };

  const handleTimerExpire = () => {
    toast({
      title: '⏰ Time is up!',
      description: 'Your time has expired. Submit your solution now.',
      variant: 'destructive',
    });
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card/80 backdrop-blur-sm flex-shrink-0">
      {/* Back */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 px-2 text-muted-foreground hover:text-foreground gap-1"
        onClick={() => navigate('/student/code')}
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="text-xs hidden sm:inline">Problems</span>
      </Button>

      <div className="h-4 w-px bg-border" />

      {/* Problem title */}
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-semibold text-foreground truncate">{problem.title}</h1>
      </div>

      {/* Language selector */}
      <LanguageSelector
        value={language}
        onChange={onLanguageChange}
        disabled={isBusy}
      />

      {/* Timer — uses examDurationMinutes (session length), NOT timeLimit (code exec cap) */}
      <CodingTimer
        durationMinutes={problem.examDurationMinutes ?? 30}
        onExpire={handleTimerExpire}
      />

      <div className="h-4 w-px bg-border" />

      {/* Reset */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
        title="Reset to starter code"
        onClick={handleReset}
        disabled={isBusy}
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </Button>

      {/* Run */}
      <Button
        variant="outline"
        size="sm"
        className="h-8 px-3 gap-1.5 text-xs font-medium"
        onClick={onRun}
        disabled={isBusy}
      >
        {isRunning
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : <Play className="h-3.5 w-3.5" />
        }
        {isRunning ? 'Running…' : 'Run'}
      </Button>

      {/* Submit */}
      <Button
        size="sm"
        className={cn(
          'h-8 px-3 gap-1.5 text-xs font-semibold gradient-primary text-white',
          status === 'success' && 'bg-emerald-600 hover:bg-emerald-700',
        )}
        onClick={onSubmit}
        disabled={isBusy}
      >
        {isSubmitting
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : status === 'success'
          ? <CheckCircle2 className="h-3.5 w-3.5" />
          : <Upload className="h-3.5 w-3.5" />
        }
        {isSubmitting ? 'Judging…' : status === 'success' ? 'Accepted!' : 'Submit'}
      </Button>
    </div>
  );
};
