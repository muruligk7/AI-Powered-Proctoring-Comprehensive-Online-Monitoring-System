import { useState, useCallback, useRef } from 'react';
import { RunResult, CodingLanguage, TestCase, ExecutionStatus } from '@/types';
import { runCode, submitCode } from '@/lib/codeService';

const EMPTY_RESULT: RunResult = {
  status: 'idle',
  stdout: '',
  stderr: '',
  compilationError: '',
  executionTime: 0,
  testResults: [],
  allPassed: false,
};

export function useCodeExecution(problemId: string) {
  const [result, setResult] = useState<RunResult>(EMPTY_RESULT);
  const [status, setStatus] = useState<ExecutionStatus>('idle');
  const abortRef = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    setResult(EMPTY_RESULT);
    setStatus('idle');
  }, []);

  const run = useCallback(async (
    code: string,
    language: CodingLanguage,
    stdin: string,
  ) => {
    if (!code.trim()) {
      setResult({ ...EMPTY_RESULT, status: 'error', stderr: 'Please write some code before running.' });
      setStatus('error');
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setStatus('running');
    setResult({ ...EMPTY_RESULT, status: 'running' });

    try {
      const r = await runCode(code, language, stdin, problemId);
      setResult(r);
      setStatus(r.status);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown execution error';
      const r: RunResult = {
        ...EMPTY_RESULT,
        status: 'error',
        stderr: msg,
      };
      setResult(r);
      setStatus('error');
    }
  }, [problemId]);

  const submit = useCallback(async (
    code: string,
    language: CodingLanguage,
    testCases: TestCase[],
  ) => {
    if (!code.trim()) {
      setResult({ ...EMPTY_RESULT, status: 'error', stderr: 'Please write some code before submitting.' });
      setStatus('error');
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setStatus('submitting');
    setResult({ ...EMPTY_RESULT, status: 'submitting' });

    try {
      const r = await submitCode(code, language, testCases, problemId);
      setResult(r);
      setStatus(r.status);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed';
      const r: RunResult = {
        ...EMPTY_RESULT,
        status: 'error',
        stderr: msg,
      };
      setResult(r);
      setStatus('error');
    }
  }, [problemId]);

  return { result, status, run, submit, reset };
}
