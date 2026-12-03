import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CodingLanguage, CodingProblem } from '@/types';
import { getCodingProblems, getCodingProblemById } from '@/lib/codeService';

const LS_CODE_KEY = (problemId: string, lang: CodingLanguage) =>
  `appcom_code_${problemId}_${lang}`;

interface CodingContextType {
  // Problem state
  problems: CodingProblem[];
  currentProblem: CodingProblem | null;
  loadProblem: (id: string) => void;

  // Editor state
  language: CodingLanguage;
  setLanguage: (lang: CodingLanguage) => void;
  code: string;
  setCode: (code: string) => void;

  // Console input
  customInput: string;
  setCustomInput: (input: string) => void;

  // Active test case tab
  activeTestCaseId: string;
  setActiveTestCaseId: (id: string) => void;
}

const CodingContext = createContext<CodingContextType | undefined>(undefined);

export const CodingProvider: React.FC<{ children: React.ReactNode; problemId?: string }> = ({
  children, problemId,
}) => {
  const problems = getCodingProblems();
  const [currentProblem, setCurrentProblem] = useState<CodingProblem | null>(
    problemId ? (getCodingProblemById(problemId) ?? null) : null,
  );
  const [language, setLanguageState] = useState<CodingLanguage>('python');
  const [code, setCodeState] = useState<string>('');
  const [customInput, setCustomInput] = useState<string>('');
  const [activeTestCaseId, setActiveTestCaseId] = useState<string>('');

  // Load code from localStorage when problem/language changes
  useEffect(() => {
    if (!currentProblem) return;
    const saved = localStorage.getItem(LS_CODE_KEY(currentProblem.id, language));
    if (saved !== null) {
      setCodeState(saved);
    } else {
      setCodeState(currentProblem.starterCodeByLanguage[language] ?? currentProblem.starterCode);
    }
    setActiveTestCaseId(currentProblem.testCases[0]?.id ?? '');
    // Pre-fill custom input with the first example
    setCustomInput(currentProblem.examples[0]?.input ?? '');
  }, [currentProblem, language]);

  // Persist code to localStorage on every change
  useEffect(() => {
    if (!currentProblem || !code) return;
    localStorage.setItem(LS_CODE_KEY(currentProblem.id, language), code);
  }, [code, currentProblem, language]);

  const loadProblem = useCallback((id: string) => {
    const p = getCodingProblemById(id);
    if (p) setCurrentProblem(p);
  }, []);

  const setLanguage = useCallback((lang: CodingLanguage) => {
    setLanguageState(lang);
  }, []);

  const setCode = useCallback((c: string) => {
    setCodeState(c);
  }, []);

  return (
    <CodingContext.Provider value={{
      problems,
      currentProblem,
      loadProblem,
      language,
      setLanguage,
      code,
      setCode,
      customInput,
      setCustomInput,
      activeTestCaseId,
      setActiveTestCaseId,
    }}>
      {children}
    </CodingContext.Provider>
  );
};

export const useCoding = () => {
  const ctx = useContext(CodingContext);
  if (!ctx) throw new Error('useCoding must be used within CodingProvider');
  return ctx;
};
