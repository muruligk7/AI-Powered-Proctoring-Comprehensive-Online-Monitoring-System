/**
 * APPCOM Demo Data
 * Used when Supabase is unreachable or VITE_DEMO_MODE=true.
 * Provides realistic seed data for a fully functional offline demo.
 */

import { Exam, ExamSession, BehavioralEvent, Appeal } from '@/types';

// ─── Demo Users ───────────────────────────────────────────────────────────────
export const DEMO_ADMIN = {
  id: 'demo-admin-001',
  email: 'admin@appcom.demo',
  name: 'Dr. Sarah Mitchell',
  role: 'admin' as const,
};

export const DEMO_STUDENT = {
  id: 'demo-student-001',
  email: 'student@appcom.demo',
  name: 'Alex Johnson',
  role: 'student' as const,
};

export const DEMO_CREDENTIALS = {
  admin: { email: 'admin@appcom.demo', password: 'demo1234' },
  student: { email: 'student@appcom.demo', password: 'demo1234' },
};

// ─── Demo Exams ────────────────────────────────────────────────────────────────
export const DEMO_EXAMS: Exam[] = [
  {
    id: 'exam-001',
    title: 'Introduction to Computer Science',
    description: 'Covers fundamental CS concepts including algorithms, data structures, and computational thinking.',
    duration: 60,
    questions: [
      {
        id: 'q1',
        text: 'What is the time complexity of binary search?',
        options: [
          { id: 'a', text: 'O(n)' },
          { id: 'b', text: 'O(log n)' },
          { id: 'c', text: 'O(n²)' },
          { id: 'd', text: 'O(1)' },
        ],
        correctAnswer: 'b',
      },
      {
        id: 'q2',
        text: 'Which data structure uses LIFO (Last In, First Out) ordering?',
        options: [
          { id: 'a', text: 'Queue' },
          { id: 'b', text: 'Array' },
          { id: 'c', text: 'Stack' },
          { id: 'd', text: 'Linked List' },
        ],
        correctAnswer: 'c',
      },
      {
        id: 'q3',
        text: 'What does CPU stand for?',
        options: [
          { id: 'a', text: 'Central Processing Unit' },
          { id: 'b', text: 'Computer Power Unit' },
          { id: 'c', text: 'Central Program Utility' },
          { id: 'd', text: 'Core Processing Utility' },
        ],
        correctAnswer: 'a',
      },
      {
        id: 'q4',
        text: 'Which sorting algorithm has the best average-case time complexity?',
        options: [
          { id: 'a', text: 'Bubble Sort' },
          { id: 'b', text: 'Insertion Sort' },
          { id: 'c', text: 'Merge Sort' },
          { id: 'd', text: 'Selection Sort' },
        ],
        correctAnswer: 'c',
      },
      {
        id: 'q5',
        text: 'What is a binary tree node with no children called?',
        options: [
          { id: 'a', text: 'Root node' },
          { id: 'b', text: 'Parent node' },
          { id: 'c', text: 'Leaf node' },
          { id: 'd', text: 'Branch node' },
        ],
        correctAnswer: 'c',
      },
    ],
  },
  {
    id: 'exam-002',
    title: 'Web Development Fundamentals',
    description: 'Assessment covering HTML, CSS, JavaScript, and modern web development practices.',
    duration: 45,
    questions: [
      {
        id: 'q1',
        text: 'Which HTML tag is used to create a hyperlink?',
        options: [
          { id: 'a', text: '<link>' },
          { id: 'b', text: '<a>' },
          { id: 'c', text: '<href>' },
          { id: 'd', text: '<url>' },
        ],
        correctAnswer: 'b',
      },
      {
        id: 'q2',
        text: 'What does CSS stand for?',
        options: [
          { id: 'a', text: 'Computer Style Sheets' },
          { id: 'b', text: 'Cascading Style Sheets' },
          { id: 'c', text: 'Creative Style System' },
          { id: 'd', text: 'Colorful Style Sheets' },
        ],
        correctAnswer: 'b',
      },
      {
        id: 'q3',
        text: 'Which JavaScript method is used to add an element to the end of an array?',
        options: [
          { id: 'a', text: 'append()' },
          { id: 'b', text: 'add()' },
          { id: 'c', text: 'push()' },
          { id: 'd', text: 'insert()' },
        ],
        correctAnswer: 'c',
      },
      {
        id: 'q4',
        text: 'What is the box model in CSS?',
        options: [
          { id: 'a', text: 'A design pattern for containers' },
          { id: 'b', text: 'A model describing element layout: content, padding, border, margin' },
          { id: 'c', text: 'A JavaScript animation framework' },
          { id: 'd', text: 'A layout grid system' },
        ],
        correctAnswer: 'b',
      },
    ],
    scheduledStart: new Date(Date.now() - 24 * 60 * 60 * 1000),
    scheduledEnd: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'exam-003',
    title: 'Data Privacy & Ethics',
    description: 'Covers GDPR, ethical AI principles, and data protection best practices.',
    duration: 30,
    questions: [
      {
        id: 'q1',
        text: 'What does GDPR stand for?',
        options: [
          { id: 'a', text: 'General Data Protection Regulation' },
          { id: 'b', text: 'Global Digital Privacy Rules' },
          { id: 'c', text: 'Government Data Protection Rights' },
          { id: 'd', text: 'General Digital Privacy Regulation' },
        ],
        correctAnswer: 'a',
      },
      {
        id: 'q2',
        text: 'Which principle requires data to be used only for its stated purpose?',
        options: [
          { id: 'a', text: 'Data minimization' },
          { id: 'b', text: 'Purpose limitation' },
          { id: 'c', text: 'Storage limitation' },
          { id: 'd', text: 'Accuracy' },
        ],
        correctAnswer: 'b',
      },
    ],
    scheduledStart: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    scheduledEnd: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
  },
];

// ─── Helper to create a realistic event ────────────────────────────────────────
const mkEvent = (
  id: string,
  sessionId: string,
  userId: string,
  minsAgo: number,
  eventType: BehavioralEvent['eventType'],
  severity: BehavioralEvent['severity'],
  details?: string
): BehavioralEvent => ({
  id,
  sessionId,
  userId,
  timestamp: new Date(Date.now() - minsAgo * 60 * 1000),
  eventType,
  severity,
  details,
});

// ─── Demo Sessions ─────────────────────────────────────────────────────────────
export const DEMO_SESSIONS: ExamSession[] = [
  {
    id: 'session-001',
    userId: 'demo-student-002',
    studentName: 'Emily Chen',
    examId: 'exam-001',
    examTitle: 'Introduction to Computer Science',
    startTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    endTime: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000),
    status: 'completed',
    riskScore: 8,
    score: 4,
    totalQuestions: 5,
    events: [
      mkEvent('e1', 'session-001', 'demo-student-002', 2820, 'exam_started', 'low'),
      mkEvent('e2', 'session-001', 'demo-student-002', 2774, 'mouse_idle', 'low', 'Idle for 45 seconds'),
      mkEvent('e3', 'session-001', 'demo-student-002', 2775, 'exam_submitted', 'low'),
    ],
    answers: { q1: 'b', q2: 'c', q3: 'a', q4: 'c', q5: 'c' },
  },
  {
    id: 'session-002',
    userId: 'demo-student-003',
    studentName: 'Marcus Rodriguez',
    examId: 'exam-001',
    examTitle: 'Introduction to Computer Science',
    startTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    endTime: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000 + 58 * 60 * 1000),
    status: 'completed',
    riskScore: 38,
    score: 3,
    totalQuestions: 5,
    events: [
      mkEvent('e10', 'session-002', 'demo-student-003', 4260, 'exam_started', 'low'),
      mkEvent('e11', 'session-002', 'demo-student-003', 4240, 'tab_switch', 'high', 'Switched to another tab'),
      mkEvent('e12', 'session-002', 'demo-student-003', 4235, 'tab_switch', 'high', 'Returned to exam tab'),
      mkEvent('e13', 'session-002', 'demo-student-003', 4210, 'copy_attempt', 'medium', 'Ctrl+C detected'),
      mkEvent('e14', 'session-002', 'demo-student-003', 4195, 'window_blur', 'high', 'Window lost focus'),
      mkEvent('e15', 'session-002', 'demo-student-003', 4190, 'window_blur', 'high', 'Window regained focus'),
      mkEvent('e16', 'session-002', 'demo-student-003', 4202, 'exam_submitted', 'low'),
    ],
    answers: { q1: 'b', q2: 'c', q3: 'a', q4: 'a', q5: 'b' },
  },
  {
    id: 'session-003',
    userId: 'demo-student-004',
    studentName: 'James Wilson',
    examId: 'exam-002',
    examTitle: 'Web Development Fundamentals',
    startTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    endTime: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 + 40 * 60 * 1000),
    status: 'flagged',
    riskScore: 82,
    score: 4,
    totalQuestions: 4,
    events: [
      mkEvent('e20', 'session-003', 'demo-student-004', 1480, 'exam_started', 'low'),
      mkEvent('e21', 'session-003', 'demo-student-004', 1475, 'fullscreen_exit', 'high', 'Exited fullscreen mode'),
      mkEvent('e22', 'session-003', 'demo-student-004', 1470, 'tab_switch', 'high', 'Switched to browser tab'),
      mkEvent('e23', 'session-003', 'demo-student-004', 1465, 'paste_attempt', 'medium', 'Ctrl+V detected in answer field'),
      mkEvent('e24', 'session-003', 'demo-student-004', 1460, 'tab_switch', 'high', 'Second tab switch'),
      mkEvent('e25', 'session-003', 'demo-student-004', 1455, 'copy_attempt', 'medium', 'Ctrl+C in question area'),
      mkEvent('e26', 'session-003', 'demo-student-004', 1450, 'window_blur', 'high', 'Window lost focus repeatedly'),
      mkEvent('e27', 'session-003', 'demo-student-004', 1445, 'right_click', 'medium', 'Right click context menu opened'),
      mkEvent('e28', 'session-003', 'demo-student-004', 1440, 'rapid_typing', 'low', 'Unusual typing speed: 180 WPM'),
      mkEvent('e29', 'session-003', 'demo-student-004', 1400, 'exam_submitted', 'low'),
    ],
    answers: { q1: 'b', q2: 'b', q3: 'c', q4: 'b' },
  },
  {
    id: 'session-004',
    userId: 'demo-student-001',
    studentName: 'Alex Johnson',
    examId: 'exam-001',
    examTitle: 'Introduction to Computer Science',
    startTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    endTime: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000 + 52 * 60 * 1000),
    status: 'flagged',
    riskScore: 55,
    score: 3,
    totalQuestions: 5,
    events: [
      mkEvent('e30', 'session-004', 'demo-student-001', 7520, 'exam_started', 'low'),
      mkEvent('e31', 'session-004', 'demo-student-001', 7500, 'tab_switch', 'high', 'Browser tab switch detected'),
      mkEvent('e32', 'session-004', 'demo-student-001', 7490, 'copy_attempt', 'medium', 'Ctrl+C detected'),
      mkEvent('e33', 'session-004', 'demo-student-001', 7480, 'window_blur', 'high', 'Window focus lost'),
      mkEvent('e34', 'session-004', 'demo-student-001', 7468, 'exam_submitted', 'low'),
    ],
    answers: { q1: 'b', q2: 'c', q3: 'a', q4: 'a', q5: 'c' },
  },
  {
    id: 'session-005',
    userId: 'demo-student-005',
    studentName: 'Priya Patel',
    examId: 'exam-002',
    examTitle: 'Web Development Fundamentals',
    startTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    endTime: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000 + 38 * 60 * 1000),
    status: 'completed',
    riskScore: 4,
    score: 3,
    totalQuestions: 4,
    events: [
      mkEvent('e40', 'session-005', 'demo-student-005', 6200, 'exam_started', 'low'),
      mkEvent('e41', 'session-005', 'demo-student-005', 6162, 'exam_submitted', 'low'),
    ],
    answers: { q1: 'b', q2: 'b', q3: 'c', q4: 'b' },
  },
];

// ─── Demo Appeals ──────────────────────────────────────────────────────────────
export const DEMO_APPEALS: Appeal[] = [
  {
    id: 'appeal-001',
    sessionId: 'session-004',
    studentId: 'demo-student-001',
    studentName: 'Alex Johnson',
    examTitle: 'Introduction to Computer Science',
    violationIds: ['e31', 'e32'],
    reason: 'The tab switch was caused by my screen reader application which opened automatically. I did not intentionally switch tabs to look up answers. The copy attempt was a keyboard shortcut accident while trying to highlight text.',
    status: 'pending',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'appeal-002',
    sessionId: 'session-002',
    studentId: 'demo-student-003',
    studentName: 'Marcus Rodriguez',
    examTitle: 'Introduction to Computer Science',
    violationIds: ['e11', 'e12'],
    reason: 'My browser automatically opened a system notification which caused the tab switch. I immediately returned to the exam. I was not accessing any external resources.',
    status: 'approved',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    adminResponse: 'After reviewing the session logs and timing, we accept that this was caused by a system notification. The flag has been noted but will not affect your grade.',
    respondedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    respondedBy: 'Dr. Sarah Mitchell',
  },
];
