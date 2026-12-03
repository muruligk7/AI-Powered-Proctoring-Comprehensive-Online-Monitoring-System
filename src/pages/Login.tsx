import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Loader2, UserPlus, LogIn, Lock, Eye, EyeOff,
  CheckCircle2, Brain, Info, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { DEMO_CREDENTIALS } from '@/lib/demoData';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { login, signup, user, isDemoMode } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  if (user) {
    navigate(user.role === 'admin' ? '/admin' : '/student');
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);
    if (result.success) {
      toast({ title: 'Welcome back!', description: 'Login successful. Redirecting…' });
    } else {
      toast({ title: 'Login failed', description: result.error || 'Invalid email or password.', variant: 'destructive' });
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast({ title: 'Name required', description: 'Please enter your full name.', variant: 'destructive' });
      return;
    }
    setIsLoading(true);
    const result = await signup(email, password, fullName);
    setIsLoading(false);
    if (result.success) {
      toast({ title: 'Account created!', description: 'You can now sign in with your credentials.' });
    } else {
      toast({ title: 'Signup failed', description: result.error || 'Could not create account.', variant: 'destructive' });
    }
  };

  const quickLogin = async (role: 'admin' | 'student') => {
    const creds = role === 'admin' ? DEMO_CREDENTIALS.admin : DEMO_CREDENTIALS.student;
    setIsLoading(true);
    const result = await login(creds.email, creds.password);
    setIsLoading(false);
    if (!result.success) {
      toast({ title: 'Demo login failed', description: result.error, variant: 'destructive' });
    }
  };

  const privacyFeatures = [
    'No webcam or microphone access',
    'Behavioral analytics only',
    'AI-powered insights via Groq',
    'Student appeals system',
  ];

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel (branding) ─────────────────────────────── */}
      <div className="hidden lg:flex lg:w-1/2 hero-gradient flex-col justify-between p-12 relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -right-32 h-[400px] w-[400px] rounded-full bg-primary/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 h-[400px] w-[400px] rounded-full bg-violet-600/20 blur-3xl" />
        </div>

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/20">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-lg leading-none">APPCOM</p>
            <p className="text-xs text-white/60 mt-0.5">AI-Powered Proctoring</p>
          </div>
        </div>

        {/* Hero copy */}
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/80 text-xs font-medium mb-6">
            <Brain className="h-3.5 w-3.5 text-primary" />
            Powered by Groq AI · Privacy-First
          </div>
          <h1 className="text-4xl font-extrabold text-white leading-tight mb-4">
            Exam Integrity
            <br />
            <span className="gradient-text">Without Compromise</span>
          </h1>
          <p className="text-white/60 text-sm leading-relaxed mb-8 max-w-xs">
            Privacy-first behavioral proctoring that protects academic integrity without invading student privacy.
          </p>
          <ul className="space-y-3">
            {privacyFeatures.map((f, i) => (
              <li key={i} className="flex items-center gap-2.5 text-sm text-white/80">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <p className="relative text-xs text-white/40">
          © 2025 APPCOM · Privacy-first by design
        </p>
      </div>

      {/* ── Right panel (form) ────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-background overflow-y-auto">
        {/* Mobile logo */}
        <div className="flex lg:hidden items-center gap-2.5 mb-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-foreground text-xl">APPCOM</span>
        </div>

        <div className="w-full max-w-md animate-fade-in-up">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground">Welcome back</h2>
            <p className="text-sm text-muted-foreground mt-1">Sign in to your account or create a new one</p>
          </div>

          {/* Demo mode banner */}
          {isDemoMode && (
            <div className="mb-5 rounded-xl border border-primary/30 bg-primary/5 p-4 animate-fade-in">
              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 flex-shrink-0 mt-0.5">
                  <Zap className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground mb-1">Demo Mode Active</p>
                  <p className="text-xs text-muted-foreground mb-3">
                    Supabase is not configured — running with demo data. Use these credentials:
                  </p>
                  <div className="space-y-2">
                    <button
                      onClick={() => quickLogin('admin')}
                      disabled={isLoading}
                      className="w-full flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-muted/50 transition-colors disabled:opacity-50"
                    >
                      <div className="text-left">
                        <p className="font-semibold text-foreground">Admin Account</p>
                        <p className="text-muted-foreground font-mono">{DEMO_CREDENTIALS.admin.email}</p>
                      </div>
                      <div className="flex items-center gap-1.5 text-primary font-semibold">
                        <LogIn className="h-3.5 w-3.5" />
                        Quick Login
                      </div>
                    </button>
                    <button
                      onClick={() => quickLogin('student')}
                      disabled={isLoading}
                      className="w-full flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-xs hover:bg-muted/50 transition-colors disabled:opacity-50"
                    >
                      <div className="text-left">
                        <p className="font-semibold text-foreground">Student Account</p>
                        <p className="text-muted-foreground font-mono">{DEMO_CREDENTIALS.student.email}</p>
                      </div>
                      <div className="flex items-center gap-1.5 text-primary font-semibold">
                        <LogIn className="h-3.5 w-3.5" />
                        Quick Login
                      </div>
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <Info className="h-3 w-3" /> Password for both: <span className="font-mono font-semibold">demo1234</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card shadow-lg p-6">
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login" className="flex items-center gap-2 text-sm">
                  <LogIn className="h-3.5 w-3.5" /> Sign In
                </TabsTrigger>
                <TabsTrigger value="signup" className="flex items-center gap-2 text-sm">
                  <UserPlus className="h-3.5 w-3.5" /> Sign Up
                </TabsTrigger>
              </TabsList>

              {/* ── Login form ────── */}
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-sm font-medium">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="login-password" className="text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="h-10 pr-10"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-10 gradient-primary text-white" disabled={isLoading}>
                    {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in…</> : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>

              {/* ── Signup form ────── */}
              <TabsContent value="signup">
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="signup-name" className="text-sm font-medium">Full Name</Label>
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="John Doe"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        className="h-10"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-email" className="text-sm font-medium">Email</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="h-10"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signup-password" className="text-sm font-medium">Password</Label>
                      <div className="relative">
                        <Input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          minLength={6}
                          className="h-10 pr-10"
                        />
                        <button
                          type="button"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground">Minimum 6 characters</p>
                    </div>

                    <Button type="submit" className="w-full h-10 gradient-primary text-white" disabled={isLoading}>
                      {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating account…</> : 'Create Account'}
                    </Button>

                    <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
                      <Lock className="h-3 w-3" />
                      New accounts start as students. Contact admin to upgrade.
                    </p>
                  </form>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
