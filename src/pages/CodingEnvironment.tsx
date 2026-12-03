import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  PanelGroup, Panel, PanelResizeHandle,
} from 'react-resizable-panels';
import { useAuth } from '@/contexts/AuthContext';
import { CodingProvider, useCoding } from '@/contexts/CodingContext';
import { MonacoEditor } from '@/components/coding/MonacoEditor';
import { ProblemPanel } from '@/components/coding/ProblemPanel';
import { OutputConsole } from '@/components/coding/OutputConsole';
import { TestCasePanel } from '@/components/coding/TestCasePanel';
import { CodingToolbar } from '@/components/coding/CodingToolbar';
import { useCodeExecution } from '@/hooks/useCodeExecution';
import { useToast } from '@/hooks/use-toast';

// ─── Inner layout (needs CodingContext) ────────────────────────────────────────
const CodingLayout: React.FC = () => {
  const {
    currentProblem,
    language, setLanguage,
    code, setCode,
    customInput, setCustomInput,
    activeTestCaseId, setActiveTestCaseId,
  } = useCoding();

  const { toast } = useToast();

  const { result, status, run, submit, reset } = useCodeExecution(
    currentProblem?.id ?? '',
  );

  if (!currentProblem) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground">
        <p>Problem not found.</p>
      </div>
    );
  }

  const handleRun = () => {
    run(code, language, customInput);
  };

  const handleSubmit = () => {
    submit(code, language, currentProblem.testCases);
  };

  const handleReset = () => {
    const starter = currentProblem.starterCodeByLanguage[language] ?? currentProblem.starterCode;
    setCode(starter);
    reset();
  };

  const handleLanguageChange = (lang: typeof language) => {
    setLanguage(lang);
    // Code will be updated via CodingContext useEffect
    reset();
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Top toolbar */}
      <CodingToolbar
        problem={currentProblem}
        language={language}
        onLanguageChange={handleLanguageChange}
        onRun={handleRun}
        onSubmit={handleSubmit}
        onReset={handleReset}
        status={status}
      />

      {/* 3-panel main area */}
      <div className="flex-1 min-h-0">
        <PanelGroup direction="horizontal" className="h-full">

          {/* ── LEFT: Problem description ── */}
          <Panel defaultSize={27} minSize={18} maxSize={45}>
            <div className="h-full border-r border-border bg-card">
              <ProblemPanel problem={currentProblem} />
            </div>
          </Panel>

          <PanelResizeHandle className="w-1 bg-border hover:bg-primary/40 transition-colors cursor-col-resize" />

          {/* ── CENTER: Editor + Console (vertical split) ── */}
          <Panel defaultSize={47} minSize={30}>
            <PanelGroup direction="vertical" className="h-full">
              {/* Editor */}
              <Panel defaultSize={65} minSize={30}>
                <div className="h-full">
                  <MonacoEditor
                    value={code}
                    onChange={setCode}
                    language={language}
                  />
                </div>
              </Panel>

              <PanelResizeHandle className="h-1 bg-border hover:bg-primary/40 transition-colors cursor-row-resize" />

              {/* Output console */}
              <Panel defaultSize={35} minSize={20}>
                <div className="h-full border-t border-border">
                  <OutputConsole
                    result={result}
                    status={status}
                    customInput={customInput}
                    onCustomInputChange={setCustomInput}
                  />
                </div>
              </Panel>
            </PanelGroup>
          </Panel>

          <PanelResizeHandle className="w-1 bg-border hover:bg-primary/40 transition-colors cursor-col-resize" />

          {/* ── RIGHT: Test cases ── */}
          <Panel defaultSize={26} minSize={18} maxSize={40}>
            <div className="h-full border-l border-border bg-card">
              <TestCasePanel
                testCases={currentProblem.testCases}
                results={result.testResults}
                status={status}
                activeId={activeTestCaseId}
                onSelectCase={setActiveTestCaseId}
              />
            </div>
          </Panel>

        </PanelGroup>
      </div>
    </div>
  );
};

// ─── Page wrapper (with auth guard) ───────────────────────────────────────────
const CodingEnvironment: React.FC = () => {
  const { problemId } = useParams<{ problemId: string }>();
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || user?.role !== 'student')) {
      navigate('/');
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <CodingProvider problemId={problemId}>
      <CodingLayout />
    </CodingProvider>
  );
};

export default CodingEnvironment;
