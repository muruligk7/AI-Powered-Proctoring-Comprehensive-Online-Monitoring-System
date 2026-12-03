import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Lock, Eye, BarChart3, Users, CheckCircle2, Loader2,
  ArrowRight, Brain, Zap, Star, GitBranch, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from 'next-themes';
import { Sun, Moon } from 'lucide-react';

const features = [
  {
    icon: Eye,
    title: 'Behavioral Monitoring',
    description: 'Track tab switches, mouse patterns, and keyboard activity — no camera required.',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Lock,
    title: 'Privacy-First',
    description: 'No webcam, no microphone, no screen recording. Just smart behavioral analytics.',
    color: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Risk Scoring',
    description: 'Dynamic anomaly detection calculates a live risk score throughout the exam.',
    color: 'text-violet-500',
    bg: 'bg-violet-500/10',
  },
  {
    icon: Brain,
    title: 'Groq AI Insights',
    description: 'LLM-powered explanations turn raw logs into readable summaries for teachers.',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Users,
    title: 'Admin Dashboard',
    description: 'Comprehensive session overview with charts, reports, and live monitoring.',
    color: 'text-pink-500',
    bg: 'bg-pink-500/10',
  },
  {
    icon: GitBranch,
    title: 'Appeals System',
    description: 'Students can dispute flagged violations with an integrated review workflow.',
    color: 'text-cyan-500',
    bg: 'bg-cyan-500/10',
  },
];

const steps = [
  { n: '01', title: 'Student Starts Exam', desc: 'Fullscreen mode activates with behavioral monitoring running silently in the background.' },
  { n: '02', title: 'Activity Tracking',   desc: 'Tab switches, copy attempts, and unusual patterns are logged with timestamps and severity.' },
  { n: '03', title: 'Risk Scoring',        desc: 'An ML-based anomaly detection algorithm computes a real-time risk score for every session.' },
  { n: '04', title: 'AI Explanation',      desc: 'Groq LLM translates raw data into clear, teacher-friendly behavioral summaries.' },
  { n: '05', title: 'Admin Review',        desc: 'Admins review flagged sessions, view AI insights, and export detailed PDF/CSV reports.' },
];

const stats = [
  { value: '100%', label: 'Privacy Preserving' },
  { value: '<50ms', label: 'Detection Latency' },
  { value: '9',    label: 'Behavioral Signals' },
  { value: 'LLM',  label: 'AI Explanations' },
];

const Index = () => {
  const navigate = useNavigate();
  const { user, isLoading, isAuthenticated } = useAuth();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      navigate(user.role === 'admin' ? '/admin' : '/student');
    }
  }, [isLoading, isAuthenticated, user, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="h-12 w-12 rounded-full border-2 border-primary/20 animate-ping absolute" />
            <Shield className="h-12 w-12 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground animate-pulse">Loading APPCOM…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Navigation ───────────────────────────────────────── */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Shield className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground tracking-tight">APPCOM</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost" size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button size="sm" onClick={() => navigate('/login')}>
              Sign In <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24 px-4 overflow-hidden hero-gradient">
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -right-40 h-[600px] w-[600px] rounded-full bg-primary/20 blur-3xl opacity-40" />
          <div className="absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-3xl opacity-30" />
        </div>

        <div className="relative container mx-auto text-center max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-xs font-semibold mb-6 animate-fade-in">
            <Zap className="h-3.5 w-3.5" />
            AI-Powered · Privacy-First · Production Ready
          </div>

          {/* Heading */}
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold leading-tight mb-6 animate-fade-in-up text-white">
            Exam Proctoring
            <span className="block gradient-text mt-1">Without the Intrusion</span>
          </h1>

          <p className="text-lg md:text-xl text-white/70 mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-in-up stagger-2">
            APPCOM uses behavioral analytics and Groq AI to protect exam integrity — 
            no cameras, no microphones, no surveillance. Just smart, respectful monitoring.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up stagger-3">
            <Button
              size="lg"
              className="gradient-primary text-white shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-0.5 transition-all text-base px-8"
              onClick={() => navigate('/login')}
            >
              Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10 text-base px-8"
              onClick={() => navigate('/login')}
            >
              View Demo
            </Button>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ─────────────────────────────────────────── */}
      <section className="border-y border-border bg-card/50">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s, i) => (
              <div key={i} className="text-center animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                <p className="text-3xl font-extrabold gradient-text">{s.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────── */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">Features</p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need for Fair Exams
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A complete proctoring suite built with privacy, fairness, and teacher usability in mind.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <div
                key={i}
                className="group rounded-xl border border-border bg-card p-6 card-hover animate-fade-in-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.bg} mb-4 group-hover:scale-110 transition-transform`}>
                  <f.icon className={`h-5 w-5 ${f.color}`} />
                </div>
                <h3 className="font-semibold text-foreground mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────────── */}
      <section className="py-24 px-4 bg-card/50 border-y border-border">
        <div className="container mx-auto max-w-3xl">
          <div className="text-center mb-16">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">Process</p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              Simple, Effective, Non-Intrusive
            </h2>
          </div>

          <div className="space-y-6">
            {steps.map((step, i) => (
              <div
                key={i}
                className="flex gap-5 items-start animate-fade-in-up"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{step.n}</span>
                </div>
                <div className="pt-1">
                  <h3 className="font-semibold text-foreground mb-1">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section className="py-24 px-4">
        <div className="container mx-auto max-w-2xl text-center">
          <div className="rounded-2xl border border-border bg-card p-10 shadow-xl">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mx-auto mb-5">
              <Star className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
              Ready to Try APPCOM?
            </h2>
            <p className="text-muted-foreground mb-8">
              Sign in as a student or admin to explore the full system.
            </p>
            <Button
              size="lg"
              className="gradient-primary text-white shadow-lg shadow-primary/20 px-10"
              onClick={() => navigate('/login')}
            >
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-border py-8 px-4 bg-card/50">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <Shield className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm font-bold text-foreground">APPCOM</span>
          </div>
          <div className="text-center text-xs text-muted-foreground">
            <p>AI-Powered Proctoring Comprehensive Online Monitoring</p>
            <p className="mt-1 flex items-center justify-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-500" />
              Privacy-first · No cameras · No microphones
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            <Clock className="h-3 w-3 inline mr-1" />
            Built for integrity
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
