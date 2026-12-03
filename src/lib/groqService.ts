import { ExamSession, GroqExplanation, AIInsightLevel } from '@/types';

// ─── Request Shape ────────────────────────────────────────────────────────────
interface GroqExplainPayload {
  events: ExamSession['events'];
  riskScore: number;
  studentName: string;
  examTitle: string;
}

// ─── Fallback mock (used when the API is unreachable) ────────────────────────
function buildFallback(riskScore: number, studentName: string, events: ExamSession['events']): GroqExplanation {
  const level: AIInsightLevel = riskScore >= 60 ? 'critical' : riskScore >= 25 ? 'suspicious' : 'safe';

  const verdictMap: Record<AIInsightLevel, string> = {
    safe: 'Clean Session',
    suspicious: 'Minor Concerns – Review Recommended',
    critical: 'Investigation Required',
  };

  const summaryMap: Record<AIInsightLevel, string> = {
    safe: `${studentName}'s session completed with minimal anomalies. The risk score of ${riskScore} indicates compliant behavior throughout the exam.`,
    suspicious: `${studentName}'s session recorded ${events.length} behavioral event(s) with a risk score of ${riskScore}. Some patterns warrant a manual review before finalizing results.`,
    critical: `${studentName}'s session triggered ${events.length} violation(s), resulting in a high risk score of ${riskScore}. Several high-severity events were detected that require immediate attention.`,
  };

  const explanationMap: Record<AIInsightLevel, string> = {
    safe: 'The student demonstrated consistent, focused behavior — no further action is needed.',
    suspicious: 'A few unexpected behaviors were logged; it is recommended to review the session log before finalizing the grade.',
    critical: 'Multiple concerning events were detected during this session — please review the full violation log and consider scheduling a follow-up with the student.',
  };

  return {
    summary: summaryMap[level],
    severityLevel: level,
    verdict: verdictMap[level],
    teacherExplanation: explanationMap[level],
    generatedAt: new Date(),
  };
}

// ─── Main Service Function ────────────────────────────────────────────────────
/**
 * Fetches an AI-generated explanation for a completed exam session.
 *
 * In development  → calls /api/groq-explain (Vite dev server proxy, key stays server-side)
 * In production   → calls the Supabase Edge Function endpoint
 * On failure      → returns a structured fallback so the UI always has data
 */
export async function fetchAIExplanation(session: ExamSession): Promise<GroqExplanation> {
  const payload: GroqExplainPayload = {
    events: session.events,
    riskScore: session.riskScore,
    studentName: session.studentName,
    examTitle: session.examTitle,
  };

  // Determine endpoint: dev proxy or Supabase edge function
  const isDev = import.meta.env.DEV;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const endpoint = isDev
    ? '/api/groq-explain'
    : `${supabaseUrl}/functions/v1/groq-explain`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const headers: HeadersInit = { 'Content-Type': 'application/json' };

    // In production add the Supabase anon key for edge function auth
    if (!isDev) {
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
      if (anonKey) headers['apikey'] = anonKey;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn('[groqService] Non-OK response:', res.status, '— using fallback');
      return buildFallback(session.riskScore, session.studentName, session.events);
    }

    const data = await res.json();

    // If the server returned an error object, fall back
    if (data.error) {
      console.warn('[groqService] Server error:', data.error, '— using fallback');
      return buildFallback(session.riskScore, session.studentName, session.events);
    }

    return {
      summary: data.summary ?? '',
      severityLevel: data.severityLevel ?? 'safe',
      verdict: data.verdict ?? 'Analysis Complete',
      teacherExplanation: data.teacherExplanation ?? '',
      generatedAt: new Date(),
    };
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    console.warn('[groqService]', isAbort ? 'Request timed out' : 'Fetch error', '— using fallback');
    return buildFallback(session.riskScore, session.studentName, session.events);
  }
}
