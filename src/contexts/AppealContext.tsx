import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { Appeal, AppealStatus } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { useExam } from './ExamContext';
import { DEMO_APPEALS } from '@/lib/demoData';

interface AppealContextType {
  appeals: Appeal[];
  loading: boolean;
  getAppealsByStudent: (studentId: string) => Appeal[];
  getAppealsBySession: (sessionId: string) => Appeal[];
  getPendingAppeals: () => Appeal[];
  submitAppeal: (appeal: Omit<Appeal, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  respondToAppeal: (appealId: string, status: 'approved' | 'rejected', response: string, adminName: string) => Promise<void>;
  refreshAppeals: () => Promise<void>;
}

const AppealContext = createContext<AppealContextType | undefined>(undefined);

export const AppealProvider = ({ children }: { children: ReactNode }) => {
  const { user, isDemoMode } = useAuth();
  const { sessions } = useExam();
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [loading, setLoading] = useState(true);

  // Demo mode seed
  useEffect(() => {
    if (isDemoMode && user) {
      setAppeals(DEMO_APPEALS);
      setLoading(false);
    }
  }, [isDemoMode, user]);

  const refreshAppeals = useCallback(async () => {
    if (isDemoMode) return;

    const { data, error } = await supabase
      .from('appeals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) { console.error('Error fetching appeals:', error); return; }

    const mappedAppeals: Appeal[] = (data || []).map(dbAppeal => {
      const session = sessions.find(s => s.id === dbAppeal.session_id);
      return {
        id: dbAppeal.id,
        sessionId: dbAppeal.session_id,
        studentId: dbAppeal.user_id,
        studentName: session?.studentName || 'Unknown Student',
        examTitle: session?.examTitle || 'Unknown Exam',
        violationIds: [],
        reason: dbAppeal.reason,
        status: dbAppeal.status as AppealStatus,
        createdAt: new Date(dbAppeal.created_at),
        adminResponse: dbAppeal.admin_response || undefined,
        respondedAt: dbAppeal.responded_at ? new Date(dbAppeal.responded_at) : undefined,
        respondedBy: dbAppeal.admin_name || undefined,
      };
    });

    setAppeals(mappedAppeals);
  }, [isDemoMode, sessions]);

  useEffect(() => {
    if (isDemoMode || !user || sessions.length === 0) return;
    setLoading(true);
    refreshAppeals().finally(() => setLoading(false));
  }, [user, sessions, isDemoMode, refreshAppeals]);

  const getAppealsByStudent = useCallback((studentId: string) => {
    return appeals.filter(a => a.studentId === studentId);
  }, [appeals]);

  const getAppealsBySession = useCallback((sessionId: string) => {
    return appeals.filter(a => a.sessionId === sessionId);
  }, [appeals]);

  const getPendingAppeals = useCallback(() => {
    return appeals.filter(a => a.status === 'pending');
  }, [appeals]);

  const submitAppeal = useCallback(async (appealData: Omit<Appeal, 'id' | 'status' | 'createdAt'>) => {
    if (isDemoMode) {
      const newAppeal: Appeal = {
        ...appealData,
        id: `appeal-demo-${Date.now()}`,
        status: 'pending',
        createdAt: new Date(),
      };
      setAppeals(prev => [newAppeal, ...prev]);
      return;
    }

    const { error } = await supabase.from('appeals').insert({
      session_id: appealData.sessionId,
      user_id: appealData.studentId,
      reason: appealData.reason,
      details: appealData.reason,
      status: 'pending',
    });
    if (error) { console.error('Error submitting appeal:', error); throw error; }
    await refreshAppeals();
  }, [isDemoMode, refreshAppeals]);

  const respondToAppeal = useCallback(async (
    appealId: string,
    status: 'approved' | 'rejected',
    response: string,
    adminName: string
  ) => {
    if (isDemoMode) {
      setAppeals(prev => prev.map(a => a.id === appealId ? {
        ...a,
        status,
        adminResponse: response || undefined,
        respondedAt: new Date(),
        respondedBy: adminName,
      } : a));
      return;
    }

    const { error } = await supabase.from('appeals').update({
      status,
      admin_response: response,
      admin_name: adminName,
      responded_at: new Date().toISOString(),
    }).eq('id', appealId);
    if (error) { console.error('Error responding to appeal:', error); throw error; }
    await refreshAppeals();
  }, [isDemoMode, refreshAppeals]);

  return (
    <AppealContext.Provider value={{
      appeals,
      loading,
      getAppealsByStudent,
      getAppealsBySession,
      getPendingAppeals,
      submitAppeal,
      respondToAppeal,
      refreshAppeals,
    }}>
      {children}
    </AppealContext.Provider>
  );
};

export const useAppeal = () => {
  const context = useContext(AppealContext);
  if (!context) throw new Error('useAppeal must be used within an AppealProvider');
  return context;
};
