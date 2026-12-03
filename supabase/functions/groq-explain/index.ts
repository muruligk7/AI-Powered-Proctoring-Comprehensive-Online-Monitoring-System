import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ExplainRequest {
  events: Array<{
    eventType: string;
    severity: string;
    details?: string;
    timestamp: string;
  }>;
  riskScore: number;
  studentName: string;
  examTitle: string;
}

interface ExplainResponse {
  summary: string;
  severityLevel: "safe" | "suspicious" | "critical";
  verdict: string;
  teacherExplanation: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ error: "GROQ_API_KEY not configured as Supabase secret" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: ExplainRequest = await req.json();
    const { events, riskScore, studentName, examTitle } = body;

    const eventsSummary = events
      .map((e) => `- [${e.severity.toUpperCase()}] ${e.eventType}: ${e.details || ""}`)
      .join("\n");

    const prompt = `You are an AI exam integrity analyst for a proctored online exam system called APPCOM.

Analyze the following behavioral log from a student's exam session and return a structured JSON response.

Student: ${studentName}
Exam: ${examTitle}
Risk Score: ${riskScore}/100
Total Events: ${events.length}

Behavioral Events:
${eventsSummary || "No suspicious events detected."}

Return ONLY a valid JSON object (no markdown, no extra text) in exactly this format:
{
  "summary": "2-3 sentence description of the behavioral patterns observed",
  "severityLevel": "safe",
  "verdict": "Clean Session",
  "teacherExplanation": "One friendly sentence for the teacher explaining what happened and recommended action"
}

Rules:
- severityLevel must be exactly one of: "safe", "suspicious", "critical"
- If riskScore < 25: severityLevel should be "safe", verdict should be "Clean Session"
- If riskScore 25-59: severityLevel should be "suspicious", verdict should be "Minor Concerns – Review Recommended"  
- If riskScore >= 60: severityLevel should be "critical", verdict should be "Investigation Required"
- Be factual and objective. Do not accuse without evidence.
- teacherExplanation should be warm, professional, and actionable.`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 400,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!groqResponse.ok) {
      throw new Error(`Groq API error: ${groqResponse.status}`);
    }

    const groqData = await groqResponse.json();
    const rawContent = groqData.choices?.[0]?.message?.content;

    let result: ExplainResponse;
    try {
      result = JSON.parse(rawContent);
      // Validate required fields
      if (!result.summary || !result.severityLevel || !result.verdict || !result.teacherExplanation) {
        throw new Error("Missing required fields");
      }
    } catch {
      // Fallback if JSON parsing fails
      result = {
        summary: `Analysis of ${studentName}'s session with risk score ${riskScore}/100 and ${events.length} detected events.`,
        severityLevel: riskScore >= 60 ? "critical" : riskScore >= 25 ? "suspicious" : "safe",
        verdict: riskScore >= 60 ? "Investigation Required" : riskScore >= 25 ? "Minor Concerns" : "Clean Session",
        teacherExplanation: "AI analysis completed. Please review the behavioral log for details.",
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    const isTimeout = error?.name === "AbortError";
    return new Response(
      JSON.stringify({
        error: isTimeout ? "AI analysis timed out. Please try again." : "Failed to generate AI explanation.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
