import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, Home, Award, GraduationCap, Brain,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Header } from '@/components/Header';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import { SuspiciousEventTimeline } from '@/components/SuspiciousEventTimeline';
import { AIExplanationPanel } from '@/components/AIExplanationPanel';
import { BehavioralEvent, ExamSession } from '@/types';
import { fetchAIExplanation } from '@/lib/groqService';

interface ResultState {
  sessionId: string;
  riskScore: number;
  events: BehavioralEvent[];
  score: number;
  totalQuestions: number;
  isPracticeMode?: boolean;
}

const StudentResult = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as ResultState | null;

  const [aiState, setAiState] = useState<{ data: any; isLoading: boolean; error: string | null }>({
    data: null, isLoading: false, error: null,
  });

  if (!state) {
    navigate('/student');
    return null;
  }

  const { riskScore, events, score, totalQuestions, isPracticeMode, sessionId } = state;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const getGradeLetter = (pct: number) => {
    if (pct >= 90) return { letter: 'A', color: 'text-emerald-500' };
    if (pct >= 80) return { letter: 'B', color: 'text-blue-500' };
    if (pct >= 70) return { letter: 'C', color: 'text-yellow-500' };
    if (pct >= 60) return { letter: 'D', color: 'text-orange-500' };
    return { letter: 'F', color: 'text-red-500' };
  };

  const grade = getGradeLetter(percentage);

  const getConductSummary = (rs: number) => {
    if (rs < 25)  return { title: 'Excellent Conduct',   desc: 'Your session showed minimal suspicious activity. Well done!', icon: <CheckCircle2 className="h-8 w-8 text-emerald-500" />, badge: 'emerald' };
    if (rs < 50)  return { title: 'Minor Concerns',      desc: 'A few activities were flagged during your session.', icon: <AlertTriangle className="h-8 w-8 text-amber-500" />, badge: 'amber' };
    return        { title: 'Flagged for Review',         desc: 'Multiple suspicious activities were detected. Your session will be reviewed by an admin.', icon: <AlertTriangle className="h-8 w-8 text-red-500" />, badge: 'red' };
  };

  const conduct = getConductSummary(riskScore);

  // Build a synthetic session for the AI panel
  const syntheticSession: ExamSession = {
    id: sessionId,
    userId: '',
    studentName: 'You',
    examId: '',
    examTitle: 'Your Exam',
    startTime: new Date(),
    status: riskScore >= 40 ? 'flagged' : 'completed',
    riskScore,
    events,
    answers: {},
  };

  // Auto-fetch AI explanation for official sessions with notable risk
  useEffect(() => {
    if (!isPracticeMode && riskScore > 0) {
      setAiState({ data: null, isLoading: true, error: null });
      fetchAIExplanation(syntheticSession).then((result) => {
        setAiState({ data: result, isLoading: false, error: null });
      }).catch(() => {
        setAiState({ data: null, isLoading: false, error: 'Could not load AI explanation.' });
      });
    }
  }, []); // run once on mount

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        <div className="space-y-5 animate-fade-in">
          {/* Practice banner */}
          {isPracticeMode && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-center">
              <Badge variant="secondary" className="mb-2">
                <GraduationCap className="h-3 w-3 mr-1" /> Practice Mode
              </Badge>
              <p className="text-sm text-muted-foreground">
                This was a practice session. Results were not recorded.
              </p>
            </div>
          )}

          {/* Grade card */}
          <Card className="overflow-hidden">
            <div className="h-1.5 bg-gradient-to-r from-primary to-violet-500" />
            <CardContent className="pt-8 pb-8 text-center">
              <Award className="h-10 w-10 mx-auto text-primary mb-4" />
              <div className={`text-7xl font-extrabold mb-2 ${grade.color} animate-count-up`}>
                {grade.letter}
              </div>
              <p className="text-2xl font-bold text-foreground">
                {score} / {totalQuestions} correct
              </p>
              <p className="text-lg text-muted-foreground mt-1">{percentage}%</p>
            </CardContent>
          </Card>

          {/* Conduct + risk (official only) */}
          {!isPracticeMode && (
            <Card>
              <CardContent className="pt-6 text-center space-y-4">
                <div className="flex justify-center">{conduct.icon}</div>
                <div>
                  <p className="font-bold text-foreground text-lg">{conduct.title}</p>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">{conduct.desc}</p>
                </div>
                <div className="flex justify-center pt-2">
                  <RiskScoreGauge score={riskScore} size="lg" />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Activity summary (official only) */}
          {!isPracticeMode && events.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Activity Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 py-3">
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                      {events.filter(e => e.severity === 'high').length}
                    </p>
                    <p className="text-xs text-red-600/70 dark:text-red-400/70 mt-0.5">High</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 py-3">
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                      {events.filter(e => e.severity === 'medium').length}
                    </p>
                    <p className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-0.5">Medium</p>
                  </div>
                  <div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 py-3">
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {events.filter(e => e.severity === 'low').length}
                    </p>
                    <p className="text-xs text-blue-600/70 dark:text-blue-400/70 mt-0.5">Low</p>
                  </div>
                </div>
                <SuspiciousEventTimeline events={events} maxItems={8} />
              </CardContent>
            </Card>
          )}

          {/* AI Explanation (official, non-zero events) */}
          {!isPracticeMode && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  AI Session Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AIExplanationPanel
                  session={syntheticSession}
                  initialState={aiState}
                />
              </CardContent>
            </Card>
          )}

          {/* CTA */}
          <Button
            onClick={() => navigate('/student')}
            className="w-full gradient-primary text-white shadow-lg shadow-primary/20"
            size="lg"
          >
            <Home className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>
      </main>
    </div>
  );
};

export default StudentResult;
