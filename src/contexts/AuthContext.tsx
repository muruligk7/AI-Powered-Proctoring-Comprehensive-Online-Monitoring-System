import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { User, UserRole } from '@/types';
import { DEMO_ADMIN, DEMO_STUDENT, DEMO_CREDENTIALS } from '@/lib/demoData';

// ─── Demo mode detection ──────────────────────────────────────────────────────
// Demo mode activates when:
// 1. VITE_DEMO_MODE=true is set in .env, OR
// 2. Supabase URL is missing/invalid (auto-detected on first failed fetch)
const VITE_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

// Persist demo session in sessionStorage so page refresh keeps you logged in
const DEMO_SESSION_KEY = 'appcom_demo_session';
const DEMO_USERS_KEY = 'appcom_demo_users';

function getDemoUsers(): User[] {
  try {
    const raw = localStorage.getItem(DEMO_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addDemoUser(user: User, passwordStr: string) {
  const users = getDemoUsers();
  users.push({ ...user, _password: passwordStr } as any);
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
}

function getDemoSession(): User | null {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setDemoSession(user: User | null) {
  if (user) {
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
  }
}

// ─── Context types ────────────────────────────────────────────────────────────
interface AuthContextType {
  user: User | null;
  supabaseUser: SupabaseUser | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, fullName: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDemoMode: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(VITE_DEMO_MODE);

  // Fetch user profile and role from Supabase
  const fetchUserData = useCallback(async (authUser: SupabaseUser) => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (profile) {
        setUser({
          id: authUser.id,
          email: profile.email,
          name: profile.full_name || profile.email,
          role: (roleData?.role as UserRole) || 'student',
        });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, []);

  // Bootstrap — check Supabase session first, fall back to demo session
  useEffect(() => {
    if (VITE_DEMO_MODE) {
      // Pure demo mode: restore from sessionStorage
      const saved = getDemoSession();
      if (saved) setUser(saved);
      setIsLoading(false);
      return;
    }

    // Try Supabase first; if it fails within 5 s, switch to demo mode
    const timeout = setTimeout(() => {
      console.warn('[APPCOM] Supabase unreachable after 5s — activating demo mode.');
      setIsDemoMode(true);
      const saved = getDemoSession();
      if (saved) setUser(saved);
      setIsLoading(false);
    }, 5000);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        clearTimeout(timeout);
        if (session?.user) {
          setSupabaseUser(session.user);
          setTimeout(() => fetchUserData(session.user), 100);
        } else {
          setSupabaseUser(null);
          setUser(null);
        }
        setIsLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        // Network error — activate demo mode
        clearTimeout(timeout);
        console.warn('[APPCOM] Supabase getSession failed — activating demo mode.', error.message);
        setIsDemoMode(true);
        const saved = getDemoSession();
        if (saved) setUser(saved);
        setIsLoading(false);
        return;
      }
      clearTimeout(timeout);
      if (session?.user) {
        setSupabaseUser(session.user);
        fetchUserData(session.user);
      }
      setIsLoading(false);
    }).catch(() => {
      clearTimeout(timeout);
      console.warn('[APPCOM] Supabase unavailable — activating demo mode.');
      setIsDemoMode(true);
      const saved = getDemoSession();
      if (saved) setUser(saved);
      setIsLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [fetchUserData]);

  // ── Login ──────────────────────────────────────────────────────────────────
  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // Demo mode login
    if (isDemoMode) {
      if (email === DEMO_CREDENTIALS.admin.email && password === DEMO_CREDENTIALS.admin.password) {
        setUser(DEMO_ADMIN);
        setDemoSession(DEMO_ADMIN);
        return { success: true };
      }
      if (email === DEMO_CREDENTIALS.student.email && password === DEMO_CREDENTIALS.student.password) {
        setUser(DEMO_STUDENT);
        setDemoSession(DEMO_STUDENT);
        return { success: true };
      }
      
      const demoUsers = getDemoUsers();
      const foundUser = demoUsers.find(u => u.email === email && (u as any)._password === password);
      if (foundUser) {
        const u = { id: foundUser.id, name: foundUser.name, email: foundUser.email, role: foundUser.role };
        setUser(u);
        setDemoSession(u);
        return { success: true };
      }

      return {
        success: false,
        error: `Invalid credentials.`,
      };
    }

    // Supabase login
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (error: any) {
      // Network failure — auto-switch to demo mode
      setIsDemoMode(true);
      return {
        success: false,
        error: 'Cannot reach the server. Demo mode activated. Use demo credentials.',
      };
    }
  }, [isDemoMode]);

  // ── Signup ─────────────────────────────────────────────────────────────────
  const signup = useCallback(async (email: string, password: string, fullName: string): Promise<{ success: boolean; error?: string }> => {
    if (isDemoMode) {
      const demoUsers = getDemoUsers();
      if (demoUsers.some(u => u.email === email)) {
        return { success: false, error: 'User already exists' };
      }
      const newUser: User = {
        id: crypto.randomUUID(),
        name: fullName,
        email: email,
        role: 'student'
      };
      addDemoUser(newUser, password);
      return { success: true };
    }

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: fullName },
        },
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Signup failed' };
    }
  }, [isDemoMode]);

  // ── Logout ─────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    if (isDemoMode) {
      setUser(null);
      setDemoSession(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
    setSupabaseUser(null);
    setDemoSession(null);
  }, [isDemoMode]);

  return (
    <AuthContext.Provider value={{
      user,
      supabaseUser,
      login,
      signup,
      logout,
      isAuthenticated: !!user,
      isLoading,
      isDemoMode,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
