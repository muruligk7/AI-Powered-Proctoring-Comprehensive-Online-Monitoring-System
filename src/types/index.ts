// User roles
export type UserRole = 'student' | 'admin';

// User type
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

// Behavioral event types
export type EventType = 
  | 'tab_switch'
  | 'window_blur'
  | 'fullscreen_exit'
  | 'copy_attempt'
  | 'paste_attempt'
  | 'right_click'
  | 'keyboard_idle'
  | 'mouse_idle'
  | 'rapid_typing'
  | 'exam_started'
  | 'exam_submitted';

export type SeverityLevel = 'low' | 'medium' | 'high';

// Behavioral event
export interface BehavioralEvent {
  id: string;
  sessionId: string;
  userId: string;
  timestamp: Date;
  eventType: EventType;
  severity: SeverityLevel;
  details?: string;
}

// Exam session
export interface ExamSession {
  id: string;
  userId: string;
  studentName: string;
  examId: string;
  examTitle: string;
  startTime: Date;
  endTime?: Date;
  status: 'in_progress' | 'completed' | 'flagged';
  riskScore: number;
  events: BehavioralEvent[];
  answers: Record<string, string>;
  // Grading
  score?: number; // Number of correct answers
  totalQuestions?: number;
}

// Question type
export interface Question {
  id: string;
  text: string;
  options: { id: string; text: string }[];
  correctAnswer: string;
}

// Question bank item (extends Question with metadata)
export interface QuestionBankItem extends Question {
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
}

// Exam randomization settings
export interface ExamRandomizationSettings {
  enabled: boolean;
  questionCount: number; // How many questions to pull from pool
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  poolQuestionIds: string[]; // IDs from question bank to pull from
}

// Per-event proctoring configuration
export interface EventProctoringConfig {
  enabled: boolean;
  severity: SeverityLevel;
  scoreWeight: number; // Points added to risk score when event occurs
}

// Exam proctoring settings
export interface ExamProctoringSettings {
  tab_switch: EventProctoringConfig;
  window_blur: EventProctoringConfig;
  fullscreen_exit: EventProctoringConfig;
  copy_attempt: EventProctoringConfig;
  paste_attempt: EventProctoringConfig;
  right_click: EventProctoringConfig;
  keyboard_idle: EventProctoringConfig;
  mouse_idle: EventProctoringConfig;
  rapid_typing: EventProctoringConfig;
}

// Default proctoring settings
export const DEFAULT_PROCTORING_SETTINGS: ExamProctoringSettings = {
  tab_switch: { enabled: true, severity: 'high', scoreWeight: 10 },
  window_blur: { enabled: true, severity: 'high', scoreWeight: 10 },
  fullscreen_exit: { enabled: true, severity: 'high', scoreWeight: 10 },
  copy_attempt: { enabled: true, severity: 'medium', scoreWeight: 5 },
  paste_attempt: { enabled: true, severity: 'medium', scoreWeight: 5 },
  right_click: { enabled: true, severity: 'medium', scoreWeight: 5 },
  keyboard_idle: { enabled: true, severity: 'low', scoreWeight: 2 },
  mouse_idle: { enabled: true, severity: 'low', scoreWeight: 2 },
  rapid_typing: { enabled: true, severity: 'low', scoreWeight: 2 },
};

// Exam type
export interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number; // in minutes
  questions: Question[];
  scheduledStart?: Date;
  scheduledEnd?: Date;
  randomization?: ExamRandomizationSettings;
  proctoring?: ExamProctoringSettings;
}

// Violation report
export interface ViolationReport {
  sessionId: string;
  studentName: string;
  examTitle: string;
  totalRiskScore: number;
  totalViolations: number;
  violationsByType: Record<EventType, number>;
  violations: BehavioralEvent[];
  generatedAt: Date;
}

// Appeal status
export type AppealStatus = 'pending' | 'approved' | 'rejected';

// Student appeal
export interface Appeal {
  id: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  examTitle: string;
  violationIds: string[]; // IDs of disputed violations
  reason: string;
  status: AppealStatus;
  createdAt: Date;
  adminResponse?: string;
  respondedAt?: Date;
  respondedBy?: string;
}

// ─── AI / Groq Types ─────────────────────────────────────────────────────────

/** Severity level returned by the Groq AI analysis */
export type AIInsightLevel = 'safe' | 'suspicious' | 'critical';

/** Structured response from the Groq AI explanation endpoint */
export interface GroqExplanation {
  summary: string;
  severityLevel: AIInsightLevel;
  verdict: string;
  teacherExplanation: string;
  generatedAt: Date;
}

/** State wrapper for async AI explanation loading */
export interface AIExplanationState {
  data: GroqExplanation | null;
  isLoading: boolean;
  error: string | null;
}

// ─── Coding Module Types ──────────────────────────────────────────────────────

export type CodingLanguage = 'python' | 'cpp' | 'c' | 'java';

export interface TestCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

export interface CodingExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface CodingProblem {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  /** Code execution time limit in milliseconds (e.g. 2000 = 2s per test case) */
  timeLimit: number;
  memoryLimit: number; // MB
  /** Session timer shown in the toolbar, in minutes. Defaults to 30 if not set. */
  examDurationMinutes?: number;
  description: string;
  constraints: string[];
  examples: CodingExample[];
  testCases: TestCase[];
  starterCode: string;
  starterCodeByLanguage: Record<CodingLanguage, string>;
}

export interface TestCaseResult {
  testCaseId: string;
  label: string;
  passed: boolean;
  actualOutput: string;
  expectedOutput: string;
  executionTime?: number;
  isHidden: boolean;
}

export type ExecutionStatus =
  | 'idle'
  | 'running'
  | 'submitting'
  | 'success'
  | 'error'
  | 'compile_error'
  | 'timeout';

export interface RunResult {
  status: ExecutionStatus;
  stdout: string;
  stderr: string;
  compilationError: string;
  executionTime: number; // ms
  testResults: TestCaseResult[];
  allPassed: boolean;
}

export interface CodeSubmission {
  problemId: string;
  language: CodingLanguage;
  code: string;
  stdin?: string;
}
