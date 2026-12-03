import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ExamSession, BehavioralEvent, ViolationReport, Exam, Question } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { Json } from '@/integrations/supabase/types';
import { DEMO_EXAMS, DEMO_SESSIONS } from '@/lib/demoData';

interface ExamContextType {
  exams: Exam[];
  selectedExam: Exam | null;
  sessions: ExamSession[];
  currentSession: ExamSession | null;
  activeSessions: ExamSession[];
  loading: boolean;
  selectExam: (examId: string) => void;
  startExam: (userId: string, studentName: string) => Promise<string>;
  submitExam: (sessionId: string, answers: Record<string, string>, events: BehavioralEvent[], riskScore: number) => Promise<void>;
  getSession: (sessionId: string) => ExamSession | undefined;
  generateReport: (sessionId: string) => ViolationReport | null;
  updateActiveSession: (sessionId: string, events: BehavioralEvent[], riskScore: number) => void;
  terminateSession: (sessionId: string, reason?: string) => Promise<void>;
  refreshExams: () => Promise<void>;
  refreshSessions: () => Promise<void>;
  // Admin functions
  createExam: (exam: Omit<Exam, 'id'>) => Promise<void>;
  updateExam: (examId: string, settings: { title: string; description: string; duration: number; scheduledStart?: Date; scheduledEnd?: Date }) => Promise<void>;
  deleteExam: (examId: string) => Promise<void>;
  addQuestion: (examId: string, question: Omit<Question, 'id'>) => Promise<void>;
  updateQuestion: (examId: string, questionId: string, question: Omit<Question, 'id'>) => Promise<void>;
  deleteQuestion: (examId: string, questionId: string) => Promise<void>;
}

const ExamContext = createContext<ExamContextType | undefined>(undefined);

// ─── DB helpers ───────────────────────────────────────────────────────────────
const dbToExam = (dbExam: any): Exam => ({
  id: dbExam.id,
  title: dbExam.title,
  description: dbExam.description || '',
  duration: dbExam.duration,
  questions: (dbExam.questions as any[]) || [],
  scheduledStart: dbExam.start_time ? new Date(dbExam.start_time) : undefined,
  scheduledEnd: dbExam.end_time ? new Date(dbExam.end_time) : undefined,
  randomization: dbExam.randomization_settings as any,
  proctoring: dbExam.proctoring_settings as any,
});

const dbToSession = (dbSession: any, exams: Exam[], profiles: Record<string, string>): ExamSession => {
  const exam = exams.find(e => e.id === dbSession.exam_id);
  return {
    id: dbSession.id,
    userId: dbSession.user_id,
    studentName: profiles[dbSession.user_id] || 'Unknown Student',
    examId: dbSession.exam_id,
    examTitle: exam?.title || 'Unknown Exam',
    startTime: new Date(dbSession.started_at),
    endTime: dbSession.submitted_at ? new Date(dbSession.submitted_at) : undefined,
    status: dbSession.is_flagged ? 'flagged' : (dbSession.submitted_at ? 'completed' : 'in_progress'),
    riskScore: Number(dbSession.risk_score) || 0,
    events: (dbSession.events as any[]) || [],
    answers: (dbSession.answers as Record<string, string>) || {},
    score: dbSession.score,
    totalQuestions: dbSession.total_questions,
  };
};

// ─── Provider ─────────────────────────────────────────────────────────────────
export const ExamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoMode } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ExamSession | null>(null);
  const [activeSessions, setActiveSessions] = useState<ExamSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<Record<string, string>>({});

  // ── Demo mode seed ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (isDemoMode && user) {
      setExams(DEMO_EXAMS);
      setSessions(DEMO_SESSIONS);
      setActiveSessions(DEMO_SESSIONS.filter(s => s.status === 'in_progress'));
      setLoading(false);
    }
  }, [isDemoMode, user]);

  // ── Supabase helpers ────────────────────────────────────────────────────────
  const fetchProfiles = useCallback(async () => {
    if (isDemoMode || user?.role !== 'admin') return;
    const { data } = await supabase.from('profiles').select('id, full_name, email');
    if (data) {
      const profileMap: Record<string, string> = {};
      data.forEach(p => { profileMap[p.id] = p.full_name || p.email; });
      setProfiles(profileMap);
    }
  }, [isDemoMode, user?.role]);

  const refreshExams = useCallback(async () => {
    if (isDemoMode) return;
    const { data, error } = await supabase
      .from('exams')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) { console.error('Error fetching exams:', error); return; }
    setExams((data || []).map(dbToExam));
  }, [isDemoMode]);

  const refreshSessions = useCallback(async () => {
    if (isDemoMode) return;
    const { data, error } = await supabase
      .from('exam_sessions')
      .select('*')
      .order('started_at', { ascending: false });
    if (error) { console.error('Error fetching sessions:', error); return; }

    const userIds = [...new Set((data || []).map(s => s.user_id))];
    let profileMap: Record<string, string> = { ...profiles };
    if (user?.role === 'admin' && userIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);
      if (profilesData) {
        profilesData.forEach(p => { profileMap[p.id] = p.full_name || p.email; });
        setProfiles(profileMap);
      }
    }

    const mappedSessions = (data || []).map(s => dbToSession(s, exams, profileMap));
    setSessions(mappedSessions);
    setActiveSessions(mappedSessions.filter(s => s.status === 'in_progress'));
  }, [isDemoMode, exams, user?.role, profiles]);

  // Initial Supabase data fetch
  useEffect(() => {
    if (isDemoMode || !user) return;
    setLoading(true);
    Promise.all([refreshExams(), fetchProfiles()]).finally(() => setLoading(false));
  }, [user, isDemoMode, refreshExams, fetchProfiles]);

  useEffect(() => {
    if (isDemoMode || !user || exams.length === 0) return;
    refreshSessions();
  }, [exams, user, isDemoMode, refreshSessions]);

  // ── Exam selection ──────────────────────────────────────────────────────────
  const selectExam = useCallback((examId: string) => {
    const exam = exams.find(e => e.id === examId);
    setSelectedExam(exam || null);
  }, [exams]);

  // ── Create exam ─────────────────────────────────────────────────────────────
  const createExam = useCallback(async (examData: Omit<Exam, 'id'>) => {
    if (isDemoMode) {
      const newExam: Exam = { ...examData, id: `exam-demo-${Date.now()}` };
      setExams(prev => [newExam, ...prev]);
      return;
    }
    const { error } = await supabase.from('exams').insert({
      title: examData.title,
      description: examData.description,
      duration: examData.duration,
      questions: examData.questions as unknown as Json,
      start_time: examData.scheduledStart?.toISOString(),
      end_time: examData.scheduledEnd?.toISOString(),
      randomization_settings: examData.randomization as unknown as Json,
      proctoring_settings: examData.proctoring as unknown as Json,
      created_by: user?.id,
    }).select().single();
    if (error) { console.error('Error creating exam:', error); throw error; }
    await refreshExams();
  }, [isDemoMode, user?.id, refreshExams]);

  // ── Update exam ─────────────────────────────────────────────────────────────
  const updateExam = useCallback(async (examId: string, settings: { title: string; description: string; duration: number; scheduledStart?: Date; scheduledEnd?: Date }) => {
    if (isDemoMode) {
      setExams(prev => prev.map(e => e.id === examId ? { ...e, ...settings, scheduledStart: settings.scheduledStart, scheduledEnd: settings.scheduledEnd } : e));
      return;
    }
    const { error } = await supabase.from('exams').update({
      title: settings.title,
      description: settings.description,
      duration: settings.duration,
      start_time: settings.scheduledStart?.toISOString(),
      end_time: settings.scheduledEnd?.toISOString(),
    }).eq('id', examId);
    if (error) { console.error('Error updating exam:', error); throw error; }
    await refreshExams();
  }, [isDemoMode, refreshExams]);

  // ── Delete exam ─────────────────────────────────────────────────────────────
  const deleteExam = useCallback(async (examId: string) => {
    if (isDemoMode) {
      setExams(prev => prev.filter(e => e.id !== examId));
      if (selectedExam?.id === examId) setSelectedExam(null);
      return;
    }
    const { error } = await supabase.from('exams').delete().eq('id', examId);
    if (error) { console.error('Error deleting exam:', error); throw error; }
    await refreshExams();
    if (selectedExam?.id === examId) setSelectedExam(null);
  }, [isDemoMode, refreshExams, selectedExam]);

  // ── Add question ────────────────────────────────────────────────────────────
  const addQuestion = useCallback(async (examId: string, question: Omit<Question, 'id'>) => {
    const exam = exams.find(e => e.id === examId);
    if (!exam) return;
    const newQuestion: Question = { ...question, id: `q${Date.now()}` };
    const updatedQuestions = [...exam.questions, newQuestion];

    if (isDemoMode) {
      setExams(prev => prev.map(e => e.id === examId ? { ...e, questions: updatedQuestions } : e));
      return;
    }
    const { error } = await supabase.from('exams').update({ questions: updatedQuestions as unknown as Json }).eq('id', examId);
    if (error) { console.error('Error adding question:', error); throw error; }
    await refreshExams();
  }, [isDemoMode, exams, refreshExams]);

  // ── Update question ─────────────────────────────────────────────────────────
  const updateQuestion = useCallback(async (examId: string, questionId: string, question: Omit<Question, 'id'>) => {
    const exam = exams.find(e => e.id === examId);
    if (!exam) return;
    const updatedQuestions = exam.questions.map(q => q.id === questionId ? { ...q, ...question } : q);

    if (isDemoMode) {
      setExams(prev => prev.map(e => e.id === examId ? { ...e, questions: updatedQuestions } : e));
      return;
    }
    const { error } = await supabase.from('exams').update({ questions: updatedQuestions as unknown as Json }).eq('id', examId);
    if (error) { console.error('Error updating question:', error); throw error; }
    await refreshExams();
  }, [isDemoMode, exams, refreshExams]);

  // ── Delete question ─────────────────────────────────────────────────────────
  const deleteQuestion = useCallback(async (examId: string, questionId: string) => {
    const exam = exams.find(e => e.id === examId);
    if (!exam) return;
    const updatedQuestions = exam.questions.filter(q => q.id !== questionId);

    if (isDemoMode) {
      setExams(prev => prev.map(e => e.id === examId ? { ...e, questions: updatedQuestions } : e));
      return;
    }
    const { error } = await supabase.from('exams').update({ questions: updatedQuestions as unknown as Json }).eq('id', examId);
    if (error) { console.error('Error deleting question:', error); throw error; }
    await refreshExams();
  }, [isDemoMode, exams, refreshExams]);

  // ── Start exam ──────────────────────────────────────────────────────────────
  const startExam = useCallback(async (userId: string, studentName: string): Promise<string> => {
    if (!selectedExam) throw new Error('No exam selected');

    if (isDemoMode) {
      const sessionId = `session-live-${Date.now()}`;
      const newSession: ExamSession = {
        id: sessionId,
        userId,
        studentName,
        examId: selectedExam.id,
        examTitle: selectedExam.title,
        startTime: new Date(),
        status: 'in_progress',
        riskScore: 0,
        events: [],
        answers: {},
      };
      setCurrentSession(newSession);
      setActiveSessions(prev => [...prev, newSession]);
      return sessionId;
    }

    const { data, error } = await supabase.from('exam_sessions').insert({
      user_id: userId,
      exam_id: selectedExam.id,
      answers: {},
      events: [],
      risk_score: 0,
      is_practice: false,
      is_flagged: false,
    }).select().single();

    if (error) { console.error('Error starting exam:', error); throw error; }

    const newSession: ExamSession = {
      id: data.id,
      userId,
      studentName,
      examId: selectedExam.id,
      examTitle: selectedExam.title,
      startTime: new Date(data.started_at),
      status: 'in_progress',
      riskScore: 0,
      events: [],
      answers: {},
    };

    setCurrentSession(newSession);
    setActiveSessions(prev => [...prev, newSession]);
    return data.id;
  }, [selectedExam, isDemoMode]);

  // ── Update active session (for live risk score display) ─────────────────────
  const updateActiveSession = useCallback((sessionId: string, events: BehavioralEvent[], riskScore: number) => {
    setActiveSessions(prev => prev.map(session =>
      session.id === sessionId ? { ...session, events, riskScore } : session
    ));
    setCurrentSession(prev => prev?.id === sessionId ? { ...prev, events, riskScore } : prev);
  }, []);

  // ── Terminate session ───────────────────────────────────────────────────────
  const terminateSession = useCallback(async (sessionId: string, reason?: string) => {
    const session = activeSessions.find(s => s.id === sessionId);
    if (!session) return;

    const terminationEvent: BehavioralEvent = {
      id: `term-${Date.now()}`,
      sessionId,
      userId: session.userId,
      timestamp: new Date(),
      eventType: 'exam_submitted',
      severity: 'high',
      details: reason ? `Session terminated by admin: ${reason}` : 'Session terminated by admin',
    };

    const updatedEvents = [...session.events, terminationEvent];
    const terminatedSession: ExamSession = {
      ...session,
      events: updatedEvents,
      endTime: new Date(),
      status: 'flagged',
    };

    if (isDemoMode) {
      setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      setSessions(prev => [terminatedSession, ...prev.filter(s => s.id !== sessionId)]);
      if (currentSession?.id === sessionId) { setCurrentSession(null); setSelectedExam(null); }
      return;
    }

    const { error } = await supabase.from('exam_sessions').update({
      submitted_at: new Date().toISOString(),
      terminated_at: new Date().toISOString(),
      termination_reason: reason,
      is_flagged: true,
      events: updatedEvents as unknown as Json,
    }).eq('id', sessionId);
    if (error) { console.error('Error terminating session:', error); throw error; }

    setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
    if (currentSession?.id === sessionId) { setCurrentSession(null); setSelectedExam(null); }
    await refreshSessions();
  }, [isDemoMode, activeSessions, currentSession, refreshSessions]);

  // ── Submit exam ─────────────────────────────────────────────────────────────
  const submitExam = useCallback(async (
    sessionId: string,
    answers: Record<string, string>,
    events: BehavioralEvent[],
    riskScore: number
  ) => {
    if (!selectedExam) return;

    const totalQuestions = selectedExam.questions.length;
    let score = 0;
    selectedExam.questions.forEach(q => {
      if (answers[q.id] === q.correctAnswer) score++;
    });

    const status: ExamSession['status'] = riskScore >= 40 ? 'flagged' : 'completed';
    const submittedSession: ExamSession | undefined = activeSessions.find(s => s.id === sessionId);

    if (isDemoMode) {
      if (submittedSession) {
        const completed: ExamSession = {
          ...submittedSession,
          answers,
          events,
          riskScore,
          score,
          totalQuestions,
          status,
          endTime: new Date(),
        };
        setSessions(prev => [completed, ...prev.filter(s => s.id !== sessionId)]);
      }
      setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      setCurrentSession(null);
      setSelectedExam(null);
      return;
    }

    const { error } = await supabase.from('exam_sessions').update({
      answers: answers as unknown as Json,
      events: events as unknown as Json,
      score,
      total_questions: totalQuestions,
      risk_score: riskScore,
      submitted_at: new Date().toISOString(),
      is_flagged: status === 'flagged',
    }).eq('id', sessionId);
    if (error) { console.error('Error submitting exam:', error); throw error; }

    setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
    setCurrentSession(null);
    setSelectedExam(null);
    await refreshSessions();
  }, [isDemoMode, selectedExam, activeSessions, refreshSessions]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const getSession = useCallback((sessionId: string) => {
    return sessions.find(s => s.id === sessionId);
  }, [sessions]);

  const generateReport = useCallback((sessionId: string): ViolationReport | null => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return null;

    const violationsByType: Record<string, number> = {};
    session.events.forEach(event => {
      violationsByType[event.eventType] = (violationsByType[event.eventType] || 0) + 1;
    });

    return {
      sessionId: session.id,
      studentName: session.studentName,
      examTitle: session.examTitle,
      totalRiskScore: session.riskScore,
      totalViolations: session.events.length,
      violationsByType: violationsByType as Record<any, number>,
      violations: session.events,
      generatedAt: new Date(),
    };
  }, [sessions]);

  return (
    <ExamContext.Provider value={{
      exams,
      selectedExam,
      sessions,
      currentSession,
      activeSessions,
      loading,
      selectExam,
      startExam,
      submitExam,
      getSession,
      generateReport,
      updateActiveSession,
      terminateSession,
      refreshExams,
      refreshSessions,
      createExam,
      updateExam,
      deleteExam,
      addQuestion,
      updateQuestion,
      deleteQuestion,
    }}>
      {children}
    </ExamContext.Provider>
  );
};

export const useExam = () => {
  const context = useContext(ExamContext);
  if (context === undefined) {
    throw new Error('useExam must be used within an ExamProvider');
  }
  return context;
};
