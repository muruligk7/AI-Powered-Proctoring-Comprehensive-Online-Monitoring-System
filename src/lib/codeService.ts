/**
 * codeService.ts
 * Handles code run/submit API calls.
 * - If VITE_JUDGE0_API_KEY is set: routes through /api/code/run (Vite dev proxy → Judge0)
 * - Otherwise: demo simulation with realistic delay and output
 */

import { CodingLanguage, RunResult, TestCase, TestCaseResult } from '@/types';
import { DEMO_CODING_PROBLEMS } from './codingDemoData';

// ─── Judge0 language IDs ───────────────────────────────────────────────────────
const JUDGE0_LANG_ID: Record<CodingLanguage, number> = {
  python: 71,  // Python 3.8.1
  cpp: 54,     // C++ (GCC 9.2.0)
  c: 75,       // C (GCC 8.1.0)
  java: 62,    // Java (OpenJDK 13.0.1)
};

const isDemoMode = !import.meta.env.VITE_JUDGE0_API_KEY ||
  import.meta.env.VITE_DEMO_MODE === 'true';

// ─── Normalize stdout (trim trailing whitespace/newlines per line) ─────────────
function normalizeOutput(s: string): string {
  return s
    .split('\n')
    .map(l => l.trimEnd())
    .join('\n')
    .trim();
}

// ─── Demo simulation ────────────────────────────────────────────────────────────
const DEMO_CORRECT_OUTPUTS: Record<string, Record<string, string>> = {
  'prob-001': {
    '4\n2 7 11 15\n9':  '[0, 1]',
    '3\n3 2 4\n6':      '[1, 2]',
    '2\n3 3\n6':        '[0, 1]',
    '5\n1 5 3 8 2\n10': '[1, 3]',
  },
  'prob-002': {
    'A man, a plan, a canal: Panama': 'true',
    'race a car':                     'false',
    ' ':                              'true',
    'Was it a car or a cat I saw?':   'true',
  },
  'prob-003': {
    '2':  '1',
    '10': '55',
    '0':  '0',
    '30': '832040',
  },
};

async function simulateRun(
  code: string,
  language: CodingLanguage,
  stdin: string,
  problemId?: string,
): Promise<RunResult> {
  // Simulate network + compile + execute delay
  await new Promise(r => setTimeout(r, 900 + Math.random() * 600));

  // Basic checks
  if (!code.trim()) {
    return {
      status: 'error', stdout: '', stderr: 'No code provided.',
      compilationError: '', executionTime: 0, testResults: [], allPassed: false,
    };
  }

  // Detect obvious syntax errors (very lightweight heuristics)
  if (language === 'python' && code.includes('def ') && !code.includes(':')) {
    return {
      status: 'compile_error', stdout: '', stderr: '',
      compilationError: 'SyntaxError: invalid syntax (missing colon after def)',
      executionTime: 0, testResults: [], allPassed: false,
    };
  }

  // Look up expected output
  const stdinNorm = normalizeOutput(stdin);
  const expected = problemId ? DEMO_CORRECT_OUTPUTS[problemId]?.[stdinNorm] : undefined;
  const execTime = Math.round(50 + Math.random() * 150);

  if (expected !== undefined) {
    return {
      status: 'success',
      stdout: expected,
      stderr: '',
      compilationError: '',
      executionTime: execTime,
      testResults: [],
      allPassed: true,
    };
  }

  // Generic success with placeholder
  return {
    status: 'success',
    stdout: `Program executed successfully.\n(Demo mode: connect Judge0 for real compilation)`,
    stderr: '',
    compilationError: '',
    executionTime: execTime,
    testResults: [],
    allPassed: false,
  };
}

async function simulateSubmit(
  code: string,
  language: CodingLanguage,
  testCases: TestCase[],
  problemId: string,
): Promise<RunResult> {
  await new Promise(r => setTimeout(r, 1400 + Math.random() * 800));

  if (!code.trim()) {
    return {
      status: 'error', stdout: '', stderr: 'No code provided.',
      compilationError: '', executionTime: 0, testResults: [], allPassed: false,
    };
  }

  const lookup = DEMO_CORRECT_OUTPUTS[problemId] ?? {};
  const results: TestCaseResult[] = testCases.map(tc => {
    const expected = normalizeOutput(tc.expectedOutput);
    const actual = lookup[normalizeOutput(tc.input)] ?? 'N/A (demo mode)';
    return {
      testCaseId: tc.id,
      label: tc.label,
      passed: normalizeOutput(actual) === expected,
      actualOutput: actual,
      expectedOutput: expected,
      executionTime: Math.round(40 + Math.random() * 120),
      isHidden: tc.isHidden,
    };
  });

  const allPassed = results.every(r => r.passed);
  return {
    status: allPassed ? 'success' : 'error',
    stdout: '',
    stderr: '',
    compilationError: '',
    executionTime: Math.round(results.reduce((s, r) => s + (r.executionTime ?? 0), 0)),
    testResults: results,
    allPassed,
  };
}

// ─── Real Judge0 integration ───────────────────────────────────────────────────
async function judge0Run(
  code: string,
  language: CodingLanguage,
  stdin: string,
): Promise<RunResult> {
  const res = await fetch('/api/code/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source_code: code,
      language_id: JUDGE0_LANG_ID[language],
      stdin,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `Execution service returned ${res.status}`);
  }

  const data = await res.json();

  const compilationError = data.compile_output ?? '';
  const stderr = data.stderr ?? '';
  const stdout = data.stdout ?? '';
  const statusId: number = data.status?.id ?? 0;

  // Judge0 status IDs: 1=queued, 2=processing, 3=accepted, 4=wrong answer,
  // 5=TLE, 6=compile error, 11-14=runtime errors
  let status: RunResult['status'] = 'success';
  if (statusId === 5) status = 'timeout';
  else if (statusId === 6) status = 'compile_error';
  else if (statusId >= 7) status = 'error';

  return {
    status,
    stdout: normalizeOutput(stdout),
    stderr: normalizeOutput(stderr),
    compilationError: normalizeOutput(compilationError),
    executionTime: Math.round((data.time ?? 0) * 1000),
    testResults: [],
    allPassed: false,
  };
}

async function judge0Submit(
  code: string,
  language: CodingLanguage,
  testCases: TestCase[],
): Promise<RunResult> {
  const results: TestCaseResult[] = [];
  let totalTime = 0;

  for (const tc of testCases) {
    try {
      const r = await judge0Run(code, language, tc.input);
      const actual = normalizeOutput(r.stdout);
      const expected = normalizeOutput(tc.expectedOutput);
      results.push({
        testCaseId: tc.id,
        label: tc.label,
        passed: actual === expected,
        actualOutput: actual,
        expectedOutput: expected,
        executionTime: r.executionTime,
        isHidden: tc.isHidden,
      });
      totalTime += r.executionTime;

      // Stop on compile error — all subsequent cases will fail anyway
      if (r.status === 'compile_error' || r.status === 'timeout') {
        break;
      }
    } catch {
      results.push({
        testCaseId: tc.id, label: tc.label, passed: false,
        actualOutput: 'Execution failed', expectedOutput: tc.expectedOutput,
        isHidden: tc.isHidden,
      });
    }
  }

  const allPassed = results.length === testCases.length && results.every(r => r.passed);
  return {
    status: allPassed ? 'success' : 'error',
    stdout: '',
    stderr: '',
    compilationError: '',
    executionTime: totalTime,
    testResults: results,
    allPassed,
  };
}

// ─── Public API ────────────────────────────────────────────────────────────────
export async function runCode(
  code: string,
  language: CodingLanguage,
  stdin: string,
  problemId?: string,
): Promise<RunResult> {
  if (isDemoMode) return simulateRun(code, language, stdin, problemId);
  return judge0Run(code, language, stdin);
}

export async function submitCode(
  code: string,
  language: CodingLanguage,
  testCases: TestCase[],
  problemId: string,
): Promise<RunResult> {
  if (isDemoMode) return simulateSubmit(code, language, testCases, problemId);
  return judge0Submit(code, language, testCases);
}

export function getCodingProblems(): CodingProblem[] {
  return DEMO_CODING_PROBLEMS;
}

export function getCodingProblemById(id: string): CodingProblem | undefined {
  return DEMO_CODING_PROBLEMS.find(p => p.id === id);
}

// Re-export for convenience
export type { CodingLanguage, RunResult };
