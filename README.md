# APPCOM — AI-Powered Proctoring & Comprehensive Online Monitoring

A **privacy-preserving** online exam proctoring system that detects suspicious behavior using behavioral analytics — no webcam, no microphone, no screen recording. Now includes a full **Monaco-powered coding assessment environment** with support for Python, C, C++, and Java.

---

## 🚀 Quick Start

### Prerequisites

| Tool | Minimum Version | Check |
|------|----------------|-------|
| [Node.js](https://nodejs.org/) | v18+ | `node -v` |
| npm | v9+ | `npm -v` |
| Git | Any | `git --version` |

### 1 — Clone & Install

```bash
git clone https://github.com/your-username/exam-guardian.git
cd exam-guardian
npm install
```

### 2 — Configure Environment

```bash
# Windows
copy .env.example .env

# Mac / Linux
cp .env.example .env
```

Open `.env` and choose a mode:

#### Option A — Demo Mode (no backend required)

```env
VITE_DEMO_MODE="true"
```

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@appcom.demo` | `demo1234` |
| Student | `student@appcom.demo` | `demo1234` |

The app auto-detects when Supabase is unreachable and falls back to demo mode automatically — even without setting the flag.

#### Option B — Full Production Mode (Supabase + Groq)

```env
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key"
VITE_SUPABASE_PROJECT_ID="your-project-id"
GROQ_API_KEY="gsk_..."          # Server-side only — never exposed to client
VITE_DEMO_MODE="false"
```

> Get Supabase keys: **Dashboard → Project Settings → API**  
> Get Groq key: [console.groq.com/keys](https://console.groq.com/keys)

#### Option C — Real Code Execution (Judge0)

```env
VITE_JUDGE0_API_KEY="your-rapidapi-key"   # https://rapidapi.com/judge0-official/api/judge0-ce
```

Without this key, the coding module uses a built-in demo simulation (realistic pre-computed outputs). With it, code is compiled and run via Judge0 CE.

### 3 — Run

```bash
npm run dev
```

Open [http://localhost:8080](http://localhost:8080)

---

## 📦 Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot-reload |
| `npm run build` | Build production bundle → `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run lint` | Run ESLint |

---

## 🧠 System Architecture

```
Browser (React 18 + TypeScript)
│
├── AuthContext        → demo mode OR Supabase auth
├── ExamContext        → exam/session CRUD (in-memory or Supabase)
├── AppealContext      → dispute lifecycle
├── QuestionBankContext→ question management
└── CodingContext      → per-session editor state + localStorage

AI Explanation flow (exam proctoring):
  Browser → POST /api/groq-explain (Vite dev proxy)
                  ↓
       process.env.GROQ_API_KEY (server-side only)
                  ↓
         api.groq.com (Llama 3.1 8B)
                  ↓
       Structured JSON → AIExplanationPanel

Code Execution flow (coding module):
  Browser → POST /api/code/run (Vite dev proxy)
                  ↓
       process.env.VITE_JUDGE0_API_KEY (server-side only)
                  ↓
         judge0-ce.p.rapidapi.com
                  ↓
       stdout / stderr / status → OutputConsole
```

---

## ✨ Features

### Proctoring & Exam System

#### Authentication
- Role-based login (Student / Admin)
- Demo mode with one-click Quick Login
- Session persistence via `sessionStorage`
- Auto-detects Supabase unavailability → falls back to demo

#### Student Portal
- Exam dashboard with schedule-aware cards (upcoming / active / ended)
- Fullscreen enforcement during exams
- Multiple-choice question interface with countdown timer
- Practice mode (no monitoring, no risk scoring)
- Post-exam results with score breakdown
- Appeals submission for disputed violations

#### Behavioral Monitoring

| Event | Severity | Risk Points |
|-------|----------|-------------|
| Tab Switch | High | +10 |
| Fullscreen Exit | High | +10 |
| Window Blur | High | +10 |
| Copy Attempt | Medium | +5 |
| Paste Attempt | Medium | +5 |
| Right Click | Medium | +5 |
| Keyboard Idle | Low | +2 |
| Mouse Idle | Low | +2 |
| Rapid Typing | Low | +2 |

Sessions with risk score ≥ 40 are automatically flagged.

#### Admin Dashboard
- Live session monitoring with real-time updates
- Risk distribution pie chart
- Violation types bar chart
- Filterable session table with risk gauges
- Detailed session view with event timeline
- AI-generated session summaries (Groq / Llama 3.1)
- PDF & CSV export for reports
- Gradebook with per-student analytics
- Student report pages
- Question bank management (CRUD)
- Exam management (schedule, randomization, proctoring config)
- Appeals management (approve / reject with response)

---

### 💻 Coding Module *(New)*

A full programming assessment environment powered by Monaco Editor.

#### Student Experience (`/student/code`)
- Problem list with difficulty badges (Easy / Medium / Hard) and tag chips
- **3-panel resizable layout:**
  - **Left** — Problem description (markdown), examples, constraints
  - **Center** — Monaco editor with syntax highlighting + auto-save to localStorage
  - **Bottom center** — Output console (stdout, stderr, compile errors, custom stdin)
  - **Right** — Test cases with expandable pass/fail results
- Language selector: 🐍 Python 3 · ⚡ C++ · 🔧 C · ☕ Java
- Countdown timer with amber (5 min) and red pulsing (1 min) warning states
- **Run** — execute with custom input, see output instantly
- **Submit** — runs all test cases (public + hidden), shows pass/fail per case
- Code persists across page refreshes (localStorage, per problem × per language)

#### Admin Experience (`/admin/coding`)
- Problem list with difficulty, tag, and test case metadata
- Preview, Edit, Delete actions
- Diff between public/hidden test count

#### Execution Engine
- **Demo mode** (default): realistic simulation, pre-computed expected outputs, 900–2200ms delay
- **Judge0 mode**: set `VITE_JUDGE0_API_KEY` — Vite dev proxy calls Judge0 CE securely server-side

**Judge0 Language IDs:** Python=71, C++=54, C=75, Java=62

**Demo Problems included:**

| # | Problem | Difficulty |
|---|---------|-----------|
| 1 | Two Sum | Easy |
| 2 | Valid Palindrome | Easy |
| 3 | Fibonacci Number | Medium |

---

## 🔒 Security & Privacy

- **No webcam or microphone** — behavioral analytics only
- **No screen recording** — monitors browser events, not pixels
- **API keys stay server-side** — `GROQ_API_KEY` and `VITE_JUDGE0_API_KEY` are never bundled into client code; handled exclusively via Vite dev-proxy middleware (dev) and Supabase Edge Functions (prod)
- **Privacy-first by design** — students are monitored by actions, not appearances

---

## 🗂 Project Structure

```
src/
├── components/
│   ├── coding/
│   │   ├── MonacoEditor.tsx        # Lazy-loaded Monaco wrapper (theme-synced)
│   │   ├── LanguageSelector.tsx    # Python / C / C++ / Java dropdown
│   │   ├── ProblemPanel.tsx        # Markdown description + examples
│   │   ├── OutputConsole.tsx       # stdout / stderr / compile errors
│   │   ├── TestCasePanel.tsx       # Expandable pass/fail test results
│   │   ├── CodingTimer.tsx         # Countdown with warning states
│   │   └── CodingToolbar.tsx       # Back / language / timer / run / submit
│   ├── ui/                         # shadcn/ui primitives (Radix-based)
│   ├── AdminSidebar.tsx            # Sidebar + AdminLayout wrapper
│   ├── AIExplanationPanel.tsx      # Groq AI session analysis
│   ├── RiskScoreGauge.tsx
│   ├── ViolationBadge.tsx
│   ├── StatCard.tsx
│   └── LoadingSkeleton.tsx
├── contexts/
│   ├── AuthContext.tsx             # Auth + demo mode detection
│   ├── ExamContext.tsx             # Exam/session CRUD
│   ├── AppealContext.tsx           # Appeal lifecycle
│   ├── QuestionBankContext.tsx     # Question management
│   └── CodingContext.tsx           # Editor state + localStorage
├── hooks/
│   ├── useBehavioralTracking.ts    # Core proctoring hook
│   ├── useCodeExecution.ts         # Run/submit state machine
│   ├── useExamSchedule.ts
│   └── use-toast.ts
├── lib/
│   ├── demoData.ts                 # Exam/session/appeal seed data
│   ├── codingDemoData.ts           # Coding problems + starter code (4 langs)
│   ├── codeService.ts              # Judge0 integration + demo simulation
│   ├── groqService.ts              # AI explanation client
│   ├── csvExport.ts
│   └── pdfReportGenerator.ts
├── pages/
│   ├── Index.tsx                   # Landing page
│   ├── Login.tsx                   # Auth with demo Quick Login
│   ├── StudentDashboard.tsx        # Exam list + coding challenges card
│   ├── StudentExam.tsx             # Proctored exam
│   ├── StudentResult.tsx
│   ├── StudentAppeals.tsx
│   ├── CodingProblemsStudent.tsx   # Problem list (/student/code)
│   ├── CodingEnvironment.tsx       # Monaco editor (/student/code/:id)
│   ├── AdminDashboard.tsx
│   ├── AdminExamManagement.tsx
│   ├── AdminAppeals.tsx
│   ├── AdminCodingProblems.tsx     # (/admin/coding)
│   ├── LiveMonitoring.tsx
│   ├── ExamAnalytics.tsx
│   ├── QuestionBank.tsx
│   ├── AdminGradebook.tsx
│   └── AdminStudentReport.tsx
├── types/
│   └── index.ts                    # All TypeScript interfaces
└── App.tsx                         # Router + providers
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Styling | Tailwind CSS + custom design tokens |
| UI Components | shadcn/ui (Radix UI primitives) |
| Code Editor | Monaco Editor (`@monaco-editor/react`, lazy-loaded) |
| Charts | Recharts |
| State | React Context |
| Routing | React Router v6 |
| Backend | Supabase (PostgreSQL + Auth + Edge Functions) |
| AI | Groq API — Llama 3.1 8B Instant |
| Code Execution | Judge0 CE (via RapidAPI) |
| PDF Export | jsPDF + html2canvas |
| Panel Layout | react-resizable-panels |

---

## 🔧 Troubleshooting

**Port in use?**
```bash
npm run dev -- --port 3000
```

**Blank page / auth errors?**  
Set `VITE_DEMO_MODE="true"` in `.env` and restart.

**Coding editor won't load?**  
Monaco is lazy-loaded — give it 2–3 seconds on first visit. Check the browser console for CSP issues.

**Code execution returns demo output?**  
Set `VITE_JUDGE0_API_KEY` in `.env` for real compilation. Without it, the module uses built-in simulation.

**`node_modules` broken?**
```bash
rm -rf node_modules
npm install
```

**`.env` not picked up?**  
- File must be named exactly `.env`  
- All browser-exposed variables must start with `VITE_`  
- Restart the dev server after any `.env` change

---

## 🗺 Route Map

| Path | Role | Description |
|------|------|-------------|
| `/` | Public | Landing page |
| `/login` | Public | Sign in / sign up |
| `/student` | Student | Exam dashboard |
| `/student/exam` | Student | Proctored exam |
| `/student/result` | Student | Exam results |
| `/student/appeals` | Student | Appeal disputes |
| `/student/code` | Student | Coding problems list |
| `/student/code/:id` | Student | Monaco coding environment |
| `/admin` | Admin | Dashboard + analytics |
| `/admin/monitoring` | Admin | Live session monitoring |
| `/admin/analytics` | Admin | Charts + trends |
| `/admin/exams` | Admin | Exam management |
| `/admin/question-bank` | Admin | Question bank |
| `/admin/coding` | Admin | Coding problems management |
| `/admin/gradebook` | Admin | Grades overview |
| `/admin/students` | Admin | Student reports |
| `/admin/appeals` | Admin | Appeal review |

---

*APPCOM — Exam integrity without compromise. Privacy-first by design.*
