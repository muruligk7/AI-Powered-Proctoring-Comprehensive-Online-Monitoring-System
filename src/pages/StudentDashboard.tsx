import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Clock, Shield, AlertCircle, CalendarClock,
  MessageSquare, GraduationCap, Play, Trophy, Code2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { EmptyState } from '@/components/EmptyState';
import { PageLoadingSkeleton } from '@/components/LoadingSkeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useAppeal } from '@/contexts/AppealContext';
import { useExamSchedule, getExamScheduleStatus } from '@/hooks/useExamSchedule';
import { ExamScheduleBadge } from '@/components/ExamScheduleBadge';
import { Exam } from '@/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const ExamCard = ({
  exam, onStart, onPractice,
}: {
  exam: Exam;
  onStart: (id: string) => void;
  onPractice: (id: string) => void;
}) => {
  const scheduleInfo = useExamSchedule(exam);
  const isDisabled = !scheduleInfo.isAvailable || exam.questions.length === 0;
  const canPractice = exam.questions.length > 0;

  const getButtonText = () => {
    if (exam.questions.length === 0) return 'No Questions Yet';
    if (scheduleInfo.status === 'upcoming') return 'Not Yet Available';
    if (scheduleInfo.status === 'ended') return 'Exam Ended';
    return 'Start Exam';
  };

  return (
    <div className={cn(
      'group rounded-xl border bg-card p-5 card-hover transition-all',
      isDisabled ? 'border-border opacity-70' : 'border-border hover:border-primary/40',
    )}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{exam.title}</h3>
          <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{exam.description}</p>
        </div>
        <ExamScheduleBadge status={scheduleInfo.status} countdown={scheduleInfo.countdown} />
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
        <span className="flex items-center gap-1">
          <BookOpen className="h-3.5 w-3.5" />
          {exam.questions.length} questions
        </span>
        <span className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {exam.duration} min
        </span>
      </div>

      {(exam.scheduledStart || exam.scheduledEnd) && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
          <CalendarClock className="h-3.5 w-3.5 flex-shrink-0" />
          <span>
            {exam.scheduledStart && `Starts: ${format(new Date(exam.scheduledStart), 'MMM d, h:mm a')}`}
            {exam.scheduledStart && exam.scheduledEnd && ' · '}
            {exam.scheduledEnd && `Ends: ${format(new Date(exam.scheduledEnd), 'MMM d, h:mm a')}`}
          </span>
        </div>
      )}

      <div className="flex gap-2">
        <Button
          className="flex-1 gradient-primary text-white shadow-sm disabled:opacity-50 disabled:shadow-none"
          onClick={() => onStart(exam.id)}
          disabled={isDisabled}
          size="sm"
        >
          <Play className="h-3.5 w-3.5 mr-1.5" />
          {getButtonText()}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPractice(exam.id)}
          disabled={!canPractice}
          title="Practice without proctoring"
          className="px-3"
        >
          <GraduationCap className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

const StudentDashboard = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { exams, selectExam, loading: examsLoading } = useExam();
  const { getAppealsByStudent } = useAppeal();
  const navigate = useNavigate();

  const pendingAppeals = user ? getAppealsByStudent(user.id).filter((a) => a.status === 'pending').length : 0;

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || user?.role !== 'student')) {
      navigate('/');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const handleStartExam = (examId: string) => {
    selectExam(examId);
    navigate('/student/exam');
  };

  const handlePracticeExam = (examId: string) => {
    selectExam(examId);
    navigate('/student/exam?mode=practice');
  };

  const sortedExams = [...exams].sort((a, b) => {
    const statusOrder = { active: 0, always: 1, upcoming: 2, ended: 3 };
    return statusOrder[getExamScheduleStatus(a)] - statusOrder[getExamScheduleStatus(b)];
  });

  if (examsLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <PageLoadingSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Welcome header */}
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, <span className="gradient-text">{user?.name}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            You have {exams.length} exam{exams.length !== 1 ? 's' : ''} available. Select one below to begin.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {/* Exams list */}
          <div className="md:col-span-2 space-y-4 animate-fade-in-up stagger-1">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Available Exams
            </h2>
            {exams.length === 0 ? (
              <Card>
                <CardContent className="p-0">
                  <EmptyState
                    icon={<BookOpen className="h-8 w-8" />}
                    title="No exams available"
                    description="Your instructor hasn't published any exams yet. Check back later."
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {sortedExams.map((exam) => (
                  <ExamCard
                    key={exam.id}
                    exam={exam}
                    onStart={handleStartExam}
                    onPractice={handlePracticeExam}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Info sidebar */}
          <div className="space-y-4 animate-fade-in-up stagger-2">
            {/* Privacy card */}
            <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <Shield className="h-4 w-4" />
                  Privacy-First Monitoring
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  APPCOM uses behavioral analytics only — no webcam, no microphone, no screen recording.
                  Your privacy is protected.
                </p>
              </CardContent>
            </Card>

            {/* What's monitored */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                  What's Monitored
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-xs text-muted-foreground space-y-1.5">
                  {[
                    'Tab & window switching',
                    'Fullscreen mode',
                    'Copy / paste attempts',
                    'Keyboard & mouse activity',
                    'Typing speed patterns',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-muted-foreground flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Appeals */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Appeals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Dispute flagged violations if you believe they were incorrect or unfair.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => navigate('/student/appeals')}
                >
                  {pendingAppeals > 0 && (
                    <span className="mr-2 px-1.5 py-0.5 text-xs rounded-full bg-amber-500 text-white">
                      {pendingAppeals}
                    </span>
                  )}
                  View My Appeals
                </Button>
              </CardContent>
            </Card>

            {/* Coding Challenges */}
            <Card className="border-primary/30 bg-primary/5 card-hover cursor-pointer" onClick={() => navigate('/student/code')}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-primary">
                  <Code2 className="h-4 w-4" />
                  Coding Challenges
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">
                  Solve programming problems in Python, C, C++, or Java with a full Monaco editor.
                </p>
                <Button
                  size="sm"
                  className="w-full text-xs gradient-primary text-white"
                  onClick={(e) => { e.stopPropagation(); navigate('/student/code'); }}
                >
                  <Code2 className="h-3.5 w-3.5 mr-1.5" />
                  View Problems
                </Button>
              </CardContent>
            </Card>

            {/* Quick tip */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-4">
                <div className="flex gap-3">
                  <Trophy className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1">Pro Tip</p>
                    <p className="text-xs text-muted-foreground">
                      Use the <GraduationCap className="h-3 w-3 inline mx-0.5" /> button to practice without
                      any monitoring or risk scoring.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;
