import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import type { IncomingMessage, ServerResponse } from "http";

// ─── Groq Dev Proxy Plugin ───────────────────────────────────────────────────
// In development, this Vite middleware intercepts POST /api/groq-explain,
// reads GROQ_API_KEY from process.env (not VITE_ → never bundled into client),
// calls the Groq API server-side, and returns the result to the browser.
// In production, the Supabase Edge Function handles this endpoint instead.
// ─────────────────────────────────────────────────────────────────────────────
function groqProxyPlugin(): Plugin {
  return {
    name: "groq-proxy",
    configureServer(server) {
      server.middlewares.use(
        "/api/groq-explain",
        async (req: IncomingMessage, res: ServerResponse) => {
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.setHeader("Content-Type", "application/json");

          if (req.method === "OPTIONS") {
            res.statusCode = 204;
            res.end();
            return;
          }

          if (req.method !== "POST") {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: "Method Not Allowed" }));
            return;
          }

          const apiKey = process.env.GROQ_API_KEY;
          if (!apiKey) {
            res.statusCode = 503;
            res.end(
              JSON.stringify({
                error: "GROQ_API_KEY not set in .env — AI explanations unavailable",
              })
            );
            return;
          }

          // Collect request body
          const chunks: Buffer[] = [];
          req.on("data", (chunk: Buffer) => chunks.push(chunk));
          await new Promise<void>((resolve) => req.on("end", resolve));
          const body = JSON.parse(Buffer.concat(chunks).toString());

          const { events = [], riskScore = 0, studentName = "Unknown", examTitle = "Unknown" } = body;

          const eventsSummary = events
            .map(
              (e: { severity: string; eventType: string; details?: string }) =>
                `- [${e.severity?.toUpperCase()}] ${e.eventType}: ${e.details || ""}`
            )
            .join("\n");

          const prompt = `You are an AI exam integrity analyst for APPCOM, a privacy-first online proctoring system.

Analyze this exam session and return ONLY a valid JSON object with no extra text.

Student: ${studentName}
Exam: ${examTitle}
Risk Score: ${riskScore}/100
Total Events: ${events.length}

Behavioral Events:
${eventsSummary || "No suspicious events detected."}

Return exactly:
{
  "summary": "2-3 sentence objective description of behavioral patterns",
  "severityLevel": "safe",
  "verdict": "Clean Session",
  "teacherExplanation": "One warm, professional sentence for the teacher with a recommended action"
}

Rules:
- severityLevel must be one of: "safe", "suspicious", "critical"
- riskScore 0-24 → safe; 25-59 → suspicious; 60+ → critical
- Be factual. Do not accuse without clear evidence.`;

          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 12000);

            const groqRes = await fetch(
              "https://api.groq.com/openai/v1/chat/completions",
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${apiKey}`,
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
              }
            );

            clearTimeout(timeoutId);

            if (!groqRes.ok) {
              throw new Error(`Groq API returned ${groqRes.status}`);
            }

            const groqData = await groqRes.json();
            const content = groqData.choices?.[0]?.message?.content ?? "{}";
            const parsed = JSON.parse(content);

            res.statusCode = 200;
            res.end(JSON.stringify(parsed));
          } catch (err: unknown) {
            const isTimeout = err instanceof Error && err.name === "AbortError";
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                error: isTimeout
                  ? "AI analysis timed out. Please try again."
                  : "Failed to generate AI explanation.",
              })
            );
          }
        }
      );
    },
  };
}

// ─── Judge0 Code Execution Proxy Plugin ──────────────────────────────────────
// In development, intercepts POST /api/code/run, calls Judge0 CE server-side,
// and returns the result. VITE_JUDGE0_API_KEY never reaches the client bundle.
// In production, replace with a Supabase Edge Function or any secure backend.
// ─────────────────────────────────────────────────────────────────────────────
function codeRunPlugin(): Plugin {
  return {
    name: 'code-run-proxy',
    configureServer(server) {
      server.middlewares.use(
        '/api/code/run',
        async (req: IncomingMessage, res: ServerResponse) => {
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Content-Type', 'application/json');

          if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }
          if (req.method !== 'POST') {
            res.statusCode = 405;
            res.end(JSON.stringify({ error: 'Method Not Allowed' }));
            return;
          }

          const apiKey = process.env.VITE_JUDGE0_API_KEY;
          if (!apiKey) {
            res.statusCode = 503;
            res.end(JSON.stringify({ error: 'VITE_JUDGE0_API_KEY not set — using demo simulation' }));
            return;
          }

          const chunks: Buffer[] = [];
          req.on('data', (chunk: Buffer) => chunks.push(chunk));
          await new Promise<void>((resolve) => req.on('end', resolve));

          let body: { source_code?: string; language_id?: number; stdin?: string };
          try {
            body = JSON.parse(Buffer.concat(chunks).toString());
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid JSON body' }));
            return;
          }

          if (!body.source_code || !body.language_id) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'source_code and language_id are required' }));
            return;
          }

          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000);

            // POST to Judge0 — create submission with wait=true for synchronous result
            const j0Res = await fetch(
              'https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true',
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-RapidAPI-Key': apiKey,
                  'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
                },
                body: JSON.stringify({
                  source_code: body.source_code,
                  language_id: body.language_id,
                  stdin: body.stdin ?? '',
                  cpu_time_limit: 5,
                  wall_time_limit: 10,
                  memory_limit: 262144,
                }),
                signal: controller.signal,
              }
            );

            clearTimeout(timeout);

            if (!j0Res.ok) {
              throw new Error(`Judge0 returned ${j0Res.status}`);
            }

            const data = await j0Res.json();
            res.statusCode = 200;
            res.end(JSON.stringify(data));
          } catch (err: unknown) {
            const isAbort = err instanceof Error && err.name === 'AbortError';
            res.statusCode = 500;
            res.end(JSON.stringify({
              error: isAbort ? 'Execution timed out' : 'Code execution service unavailable',
            }));
          }
        }
      );
    },
  };
}

// https://vitejs.dev/config/

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    groqProxyPlugin(),
    codeRunPlugin(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
