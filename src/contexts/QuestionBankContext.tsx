import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { QuestionBankItem } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { Json } from '@/integrations/supabase/types';

// ─── Demo question bank ────────────────────────────────────────────────────────
const DEMO_BANK_QUESTIONS: QuestionBankItem[] = [
  {
    id: 'bank-001',
    text: 'What is the time complexity of quicksort in the average case?',
    options: [
      { id: 'a', text: 'O(n)' },
      { id: 'b', text: 'O(n log n)' },
      { id: 'c', text: 'O(n²)' },
      { id: 'd', text: 'O(log n)' },
    ],
    correctAnswer: 'b',
    category: 'Algorithms',
    difficulty: 'medium',
    tags: ['sorting', 'complexity', 'divide-and-conquer'],
  },
  {
    id: 'bank-002',
    text: 'Which of the following is NOT a valid HTTP method?',
    options: [
      { id: 'a', text: 'GET' },
      { id: 'b', text: 'POST' },
      { id: 'c', text: 'SEND' },
      { id: 'd', text: 'DELETE' },
    ],
    correctAnswer: 'c',
    category: 'Web Development',
    difficulty: 'easy',
    tags: ['http', 'rest', 'web'],
  },
  {
    id: 'bank-003',
    text: 'In object-oriented programming, what is encapsulation?',
    options: [
      { id: 'a', text: 'The ability to create multiple objects from a class' },
      { id: 'b', text: 'Hiding internal state and requiring all interaction through methods' },
      { id: 'c', text: 'The ability of a class to inherit from multiple parents' },
      { id: 'd', text: 'Creating abstract classes that cannot be instantiated' },
    ],
    correctAnswer: 'b',
    category: 'Programming Concepts',
    difficulty: 'medium',
    tags: ['oop', 'encapsulation', 'design'],
  },
  {
    id: 'bank-004',
    text: 'What does SQL stand for?',
    options: [
      { id: 'a', text: 'Structured Query Language' },
      { id: 'b', text: 'Simple Query Language' },
      { id: 'c', text: 'Standard Question Language' },
      { id: 'd', text: 'Structured Question List' },
    ],
    correctAnswer: 'a',
    category: 'Databases',
    difficulty: 'easy',
    tags: ['sql', 'databases', 'queries'],
  },
  {
    id: 'bank-005',
    text: 'Which design pattern defines a one-to-many dependency between objects?',
    options: [
      { id: 'a', text: 'Singleton' },
      { id: 'b', text: 'Factory' },
      { id: 'c', text: 'Observer' },
      { id: 'd', text: 'Strategy' },
    ],
    correctAnswer: 'c',
    category: 'Design Patterns',
    difficulty: 'hard',
    tags: ['design-patterns', 'observer', 'architecture'],
  },
];

interface QuestionBankContextType {
  questions: QuestionBankItem[];
  categories: string[];
  loading: boolean;
  addQuestion: (question: Omit<QuestionBankItem, 'id'>) => Promise<void>;
  updateQuestion: (id: string, question: Omit<QuestionBankItem, 'id'>) => Promise<void>;
  deleteQuestion: (id: string) => Promise<void>;
  getQuestionsByCategory: (category: string) => QuestionBankItem[];
  getQuestionsByDifficulty: (difficulty: 'easy' | 'medium' | 'hard') => QuestionBankItem[];
  getQuestionsByIds: (ids: string[]) => QuestionBankItem[];
  getRandomQuestions: (count: number, poolIds?: string[]) => QuestionBankItem[];
  refreshQuestions: () => Promise<void>;
}

const QuestionBankContext = createContext<QuestionBankContextType | undefined>(undefined);

const dbToQuestion = (dbQuestion: any): QuestionBankItem => ({
  id: dbQuestion.id,
  text: dbQuestion.question,
  options: (dbQuestion.options as any[]) || [],
  correctAnswer: String.fromCharCode(97 + dbQuestion.correct_answer),
  category: dbQuestion.category || 'General',
  difficulty: dbQuestion.difficulty || 'medium',
  tags: dbQuestion.tags || [],
});

export const QuestionBankProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoMode } = useAuth();
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState(true);

  const categories = [...new Set(questions.map(q => q.category))];

  // Demo seed
  useEffect(() => {
    if (isDemoMode && user) {
      setQuestions(DEMO_BANK_QUESTIONS);
      setLoading(false);
    }
  }, [isDemoMode, user]);

  const refreshQuestions = useCallback(async () => {
    if (isDemoMode) return;
    const { data, error } = await supabase
      .from('question_bank')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) { console.error('Error fetching questions:', error); return; }
    setQuestions((data || []).map(dbToQuestion));
  }, [isDemoMode]);

  useEffect(() => {
    if (isDemoMode || !user) return;
    setLoading(true);
    refreshQuestions().finally(() => setLoading(false));
  }, [user, isDemoMode, refreshQuestions]);

  const addQuestion = useCallback(async (questionData: Omit<QuestionBankItem, 'id'>) => {
    if (isDemoMode) {
      const newQ: QuestionBankItem = { ...questionData, id: `bank-demo-${Date.now()}` };
      setQuestions(prev => [newQ, ...prev]);
      return;
    }
    const correctIndex = questionData.correctAnswer.toLowerCase().charCodeAt(0) - 97;
    const { error } = await supabase.from('question_bank').insert({
      question: questionData.text,
      options: questionData.options as unknown as Json,
      correct_answer: correctIndex,
      category: questionData.category,
      difficulty: questionData.difficulty,
      tags: questionData.tags,
      created_by: user?.id,
    });
    if (error) { console.error('Error adding question:', error); throw error; }
    await refreshQuestions();
  }, [isDemoMode, user?.id, refreshQuestions]);

  const updateQuestion = useCallback(async (id: string, questionData: Omit<QuestionBankItem, 'id'>) => {
    if (isDemoMode) {
      setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...questionData } : q));
      return;
    }
    const correctIndex = questionData.correctAnswer.toLowerCase().charCodeAt(0) - 97;
    const { error } = await supabase.from('question_bank').update({
      question: questionData.text,
      options: questionData.options as unknown as Json,
      correct_answer: correctIndex,
      category: questionData.category,
      difficulty: questionData.difficulty,
      tags: questionData.tags,
    }).eq('id', id);
    if (error) { console.error('Error updating question:', error); throw error; }
    await refreshQuestions();
  }, [isDemoMode, refreshQuestions]);

  const deleteQuestion = useCallback(async (id: string) => {
    if (isDemoMode) {
      setQuestions(prev => prev.filter(q => q.id !== id));
      return;
    }
    const { error } = await supabase.from('question_bank').delete().eq('id', id);
    if (error) { console.error('Error deleting question:', error); throw error; }
    await refreshQuestions();
  }, [isDemoMode, refreshQuestions]);

  const getQuestionsByCategory = useCallback((category: string) =>
    questions.filter(q => q.category === category), [questions]);

  const getQuestionsByDifficulty = useCallback((difficulty: 'easy' | 'medium' | 'hard') =>
    questions.filter(q => q.difficulty === difficulty), [questions]);

  const getQuestionsByIds = useCallback((ids: string[]) =>
    questions.filter(q => ids.includes(q.id)), [questions]);

  const getRandomQuestions = useCallback((count: number, poolIds?: string[]) => {
    const pool = poolIds?.length ? questions.filter(q => poolIds.includes(q.id)) : questions;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }, [questions]);

  return (
    <QuestionBankContext.Provider value={{
      questions,
      categories,
      loading,
      addQuestion,
      updateQuestion,
      deleteQuestion,
      getQuestionsByCategory,
      getQuestionsByDifficulty,
      getQuestionsByIds,
      getRandomQuestions,
      refreshQuestions,
    }}>
      {children}
    </QuestionBankContext.Provider>
  );
};

export const useQuestionBank = () => {
  const context = useContext(QuestionBankContext);
  if (context === undefined) throw new Error('useQuestionBank must be used within a QuestionBankProvider');
  return context;
};
