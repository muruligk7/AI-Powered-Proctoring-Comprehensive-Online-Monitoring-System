import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Maximize, GraduationCap, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Header } from '@/components/Header';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useBehavioralTracking } from '@/hooks/useBehavioralTracking';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const StudentExam = () => {
  const { user, isAuthenticated } = useAuth();
  const { selectedExam, startExam, submitExam, updateActiveSession } = useExam();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const isPracticeMode = searchParams.get('mode') === 'practice';

  const [sessionId, setSessionId] = useState<string>('');
  const [examStarted, setExamStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);

  // Disable proctoring entirely in practice mode
  const { events, riskScore, addEvent, enterFullscreen } = useBehavioralTracking({
    sessionId,
    userId: user?.id || '',
    enabled: examStarted && !isPracticeMode,
    proctoringSettings: selectedExam?.proctoring,
  });

  // Redirect if not authenticated or no exam selected
  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      navigate('/');
      return;
    }
    if (!selectedExam) {
      navigate('/student');
    }
  }, [isAuthenticated, user, selectedExam, navigate]);

  // Timer countdown
  useEffect(() => {
    if (!examStarted || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [examStarted, timeRemaining]);

  const handleStartExam = async () => {
    if (!user || !selectedExam) return;

    // In practice mode, don't create an official session
    if (!isPracticeMode) {
      try {
        const newSessionId = await startExam(user.id, user.name);
        setSessionId(newSessionId);
        addEvent('exam_started', 'Exam session started');
      } catch (error) {
        console.error('Error starting exam:', error);
        toast({
          title: 'Error',
          description: 'Could not start exam. Please try again.',
          variant: 'destructive',
        });
        return;
      }
    } else {
      setSessionId(`practice-${Date.now()}`);
    }
    
    setTimeRemaining(selectedExam.duration * 60);
    setExamStarted(true);

    // Only request fullscreen in official mode
    if (!isPracticeMode) {
      await enterFullscreen();
      toast({
        title: 'Exam Started',
        description: 'You are now in fullscreen mode. Do not switch tabs.',
      });
    } else {
      toast({
        title: 'Practice Mode Started',
        description: 'No proctoring is active. Your results will not be recorded.',
      });
    }
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  // Push real-time updates to active sessions (only in official mode)
  useEffect(() => {
    if (examStarted && sessionId && !isPracticeMode) {
      updateActiveSession(sessionId, events, riskScore);
    }
  }, [examStarted, sessionId, events, riskScore, updateActiveSession, isPracticeMode]);

  const handleSubmitExam = useCallback(async () => {
    if (!selectedExam) return;

    // Only submit officially if not in practice mode
    if (!isPracticeMode) {
      addEvent('exam_submitted', 'Exam submitted');
      try {
        await submitExam(sessionId, answers, events, riskScore);
      } catch (error) {
        console.error('Error submitting exam:', error);
        toast({
          title: 'Error',
          description: 'Could not submit exam. Please try again.',
          variant: 'destructive',
        });
        return;
      }

      // Exit fullscreen
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }

      toast({
        title: 'Exam Submitted',
        description: 'Your exam has been submitted successfully.',
      });
    } else {
      toast({
        title: 'Practice Complete',
        description: 'This was a practice session. No results were recorded.',
      });
    }

    // Calculate score for result page
    let score = 0;
    selectedExam.questions.forEach((question) => {
      if (answers[question.id] === question.correctAnswer) {
        score++;
      }
    });
    const totalQuestions = selectedExam.questions.length;
    
    navigate('/student/result', { 
      state: { 
        sessionId, 
        riskScore: isPracticeMode ? 0 : riskScore, 
        events: isPracticeMode ? [] : events, 
        score, 
        totalQuestions,
        isPracticeMode 
      } 
    });
  }, [sessionId, answers, events, riskScore, addEvent, submitExam, selectedExam, navigate, toast, isPracticeMode]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!selectedExam) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">No exam selected. Redirecting...</p>
      </div>
    );
  }

  const progress = ((currentQuestion + 1) / selectedExam.questions.length) * 100;
  const question = selectedExam.questions[currentQuestion];

  if (!examStarted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader className="text-center">
                {isPracticeMode && (
                  <Badge variant="secondary" className="w-fit mx-auto mb-2">
                    <GraduationCap className="h-3 w-3 mr-1" />
                    Practice Mode
                  </Badge>
                )}
                <CardTitle className="text-2xl">{selectedExam.title}</CardTitle>
                <p className="text-muted-foreground">{selectedExam.description}</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-4 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-foreground">{selectedExam.questions.length}</p>
                    <p className="text-sm text-muted-foreground">Questions</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/30">
                    <p className="text-2xl font-bold text-foreground">{selectedExam.duration} min</p>
                    <p className="text-sm text-muted-foreground">Duration</p>
                  </div>
                </div>

                {isPracticeMode ? (
                  <div className="p-4 rounded-lg border border-primary/50 bg-primary/5">
                    <h3 className="font-medium text-foreground mb-2 flex items-center gap-2">
                      <GraduationCap className="h-4 w-4 text-primary" />
                      Practice Mode
                    </h3>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• No proctoring or monitoring active</li>
                      <li>• Tab switching and copy/paste allowed</li>
                      <li>• Results will NOT be recorded</li>
                      <li>• Perfect for studying and self-assessment</li>
                    </ul>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg border border-border bg-accent/20">
                    <h3 className="font-medium text-foreground mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-primary" />
                      Exam Rules
                    </h3>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Stay in fullscreen mode throughout the exam</li>
                      <li>• Do not switch tabs or windows</li>
                      <li>• Copy, paste, and right-click are disabled</li>
                      <li>• All activities are monitored for suspicious behavior</li>
                      <li>• Violations will be recorded and affect your risk score</li>
                    </ul>
                  </div>
                )}

                <Button onClick={handleStartExam} className="w-full" size="lg">
                  {isPracticeMode ? (
                    <>
                      <BookOpen className="mr-2 h-5 w-5" />
                      Start Practice
                    </>
                  ) : (
                    <>
                      <Maximize className="mr-2 h-5 w-5" />
                      Start Exam in Fullscreen
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Exam Header */}
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="font-bold text-foreground">{selectedExam.title}</h1>
              <p className="text-xs text-muted-foreground">Question {currentQuestion + 1} of {selectedExam.questions.length}</p>
            </div>
            {isPracticeMode && (
              <Badge variant="secondary" className="text-xs">
                <GraduationCap className="h-3 w-3 mr-1" />
                Practice
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-6">
            {/* Risk Score - only show in official mode */}
            {!isPracticeMode && (
              <div className="flex items-center gap-2">
                <RiskScoreGauge score={riskScore} size="sm" showLabel={false} />
                <span className="text-xs text-muted-foreground">Risk</span>
              </div>
            )}

            {/* Timer */}
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              timeRemaining < 300 ? 'bg-destructive/10 text-destructive' : 'bg-muted/30 text-foreground'
            }`}>
              <Clock className="h-4 w-4" />
              <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
            </div>

            {/* Violations Counter - only show in official mode */}
            {!isPracticeMode && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/30">
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{events.length} alerts</span>
              </div>
            )}
          </div>
        </div>
        <Progress value={progress} className="h-1" />
      </header>

      {/* Question Content */}
      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="max-w-3xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-medium">
                {currentQuestion + 1}. {question.text}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={answers[question.id] || ''}
                onValueChange={(value) => handleAnswerChange(question.id, value)}
                className="space-y-3"
              >
                {question.options.map((option) => (
                  <div
                    key={option.id}
                    className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors ${
                      answers[question.id] === option.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <RadioGroupItem value={option.id} id={option.id} />
                    <Label htmlFor={option.id} className="flex-1 cursor-pointer">
                      {option.text}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-between mt-6">
            <Button
              variant="outline"
              onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestion === 0}
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>

            {currentQuestion < selectedExam.questions.length - 1 ? (
              <Button onClick={() => setCurrentQuestion((prev) => prev + 1)}>
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={() => setShowSubmitDialog(true)}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Submit Exam
              </Button>
            )}
          </div>

          {/* Question Navigation Dots */}
          <div className="flex justify-center gap-2 mt-6">
            {selectedExam.questions.map((q, idx) => (
              <button
                key={q.id}
                onClick={() => setCurrentQuestion(idx)}
                className={`w-8 h-8 rounded-full text-xs font-medium transition-colors ${
                  idx === currentQuestion
                    ? 'bg-primary text-primary-foreground'
                    : answers[q.id]
                    ? 'bg-green-500 text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Submit Confirmation Dialog */}
      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Exam?</AlertDialogTitle>
            <AlertDialogDescription>
              You have answered {Object.keys(answers).length} out of {selectedExam.questions.length} questions.
              {Object.keys(answers).length < selectedExam.questions.length && (
                <span className="block mt-2 text-destructive">
                  Warning: Some questions are unanswered!
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Exam</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitExam}>Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default StudentExam;
