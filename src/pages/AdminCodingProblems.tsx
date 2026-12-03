import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2, Plus, Pencil, Trash2, Eye, Tag,
  Clock, ChevronRight, AlertTriangle, Check,
} from 'lucide-react';
import { AdminLayout } from '@/components/AdminSidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { getCodingProblems } from '@/lib/codeService';
import { CodingProblem } from '@/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const DIFF_CONFIG = {
  easy:   { label: 'Easy',   cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
  medium: { label: 'Medium', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
  hard:   { label: 'Hard',   cls: 'bg-red-500/15 text-red-500 border-red-500/30' },
};

const AdminCodingProblems: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [problems, setProblems] = useState<CodingProblem[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'admin')) {
      navigate('/');
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  useEffect(() => {
    setProblems(getCodingProblems());
  }, []);

  const handleDelete = (id: string) => {
    setProblems(prev => prev.filter(p => p.id !== id));
    setDeleteId(null);
    toast({ title: 'Problem deleted', description: 'The coding problem has been removed.' });
  };

  const stats = {
    total: problems.length,
    easy: problems.filter(p => p.difficulty === 'easy').length,
    medium: problems.filter(p => p.difficulty === 'medium').length,
    hard: problems.filter(p => p.difficulty === 'hard').length,
  };

  return (
    <AdminLayout>
      <div className="flex flex-col min-h-screen p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Code2 className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Coding Problems</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Manage programming challenges for student assessments
            </p>
          </div>
          <Button
            className="gradient-primary text-white gap-2"
            onClick={() => toast({ title: 'Coming soon', description: 'Problem creator UI is in development.' })}
          >
            <Plus className="h-4 w-4" />
            New Problem
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Problems', value: stats.total, color: 'text-primary' },
            { label: 'Easy',           value: stats.easy,   color: 'text-emerald-500' },
            { label: 'Medium',         value: stats.medium, color: 'text-amber-500' },
            { label: 'Hard',           value: stats.hard,   color: 'text-red-500' },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4">
              <p className={cn('text-2xl font-bold', color)}>{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Demo mode notice */}
        <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
          Demo mode: problems are loaded from local data. Connect Supabase to persist changes.
        </div>

        {/* Problem list */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-muted/20">
            <p className="text-sm font-semibold text-foreground">All Problems</p>
          </div>

          <div className="divide-y divide-border">
            {problems.map((problem) => {
              const diff = DIFF_CONFIG[problem.difficulty];
              const publicTests = problem.testCases.filter(t => !t.isHidden).length;
              const hiddenTests = problem.testCases.filter(t => t.isHidden).length;

              return (
                <div key={problem.id} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/20 transition-colors">
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground text-sm">{problem.title}</h3>
                      <Badge className={cn('text-xs border', diff.cls)}>{diff.label}</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Tag className="h-3 w-3" />
                        {problem.tags.join(', ')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {problem.timeLimit / 1000}s
                      </span>
                      <span className="flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        {publicTests} public · {hiddenTests} hidden tests
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => navigate(`/student/code/${problem.id}`)}
                      title="Preview problem"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Preview</span>
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => toast({ title: 'Coming soon', description: 'Problem editor is in development.' })}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteId(problem.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Problem?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete <strong>{problem.title}</strong> and all its test cases.
                            This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => handleDelete(problem.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminCodingProblems;
