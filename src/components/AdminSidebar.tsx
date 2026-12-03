import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  BarChart3,
  FileText,
  GraduationCap,
  Users,
  MessageSquare,
  BookOpen,
  Settings,
  LogOut,
  Shield,
  ChevronRight,
  Code2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppeal } from '@/contexts/AppealContext';
import { cn } from '@/lib/utils';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard',        path: '/admin' },
  { icon: Radio,           label: 'Live Monitoring',  path: '/admin/monitoring' },
  { icon: BarChart3,       label: 'Analytics',        path: '/admin/analytics' },
  { icon: FileText,        label: 'Manage Exams',     path: '/admin/exams' },
  { icon: BookOpen,        label: 'Question Bank',    path: '/admin/question-bank' },
  { icon: Code2,           label: 'Coding Problems',  path: '/admin/coding' },
  { icon: GraduationCap,   label: 'Gradebook',        path: '/admin/gradebook' },
  { icon: Users,           label: 'Student Reports',  path: '/admin/students' },
  { icon: MessageSquare,   label: 'Appeals',          path: '/admin/appeals' },
];

export const AdminSidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { getPendingAppeals } = useAppeal();

  const pendingAppeals = getPendingAppeals().length;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path: string) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar border-r border-sidebar-border">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/20 ring-1 ring-primary/40">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-bold text-sidebar-foreground leading-none">APPCOM</p>
          <p className="text-xs text-sidebar-foreground/50 mt-0.5">Admin Console</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
        <div className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path);
            const isAppeals = item.path === '/admin/appeals';
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={cn(
                  'group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-primary/20 text-primary'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )}
              >
                <item.icon className={cn('h-4 w-4 flex-shrink-0', active ? 'text-primary' : 'text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground')} />
                <span className="flex-1 text-left">{item.label}</span>
                {isAppeals && pendingAppeals > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold text-destructive-foreground">
                    {pendingAppeals}
                  </span>
                )}
                {active && <ChevronRight className="h-3.5 w-3.5 text-primary" />}
              </button>
            );
          })}
        </div>
      </nav>

      {/* User Footer */}
      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">
            {user?.name?.charAt(0)?.toUpperCase() ?? 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-sidebar-foreground truncate">{user?.name}</p>
            <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="ml-auto p-1.5 rounded-md text-sidebar-foreground/40 hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

/** Wrap any admin page content with this to get the sidebar layout automatically */
export const AdminLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen bg-background">
    <AdminSidebar />
    <div className="flex-1 ml-64 flex flex-col min-h-screen overflow-x-hidden">
      {children}
    </div>
  </div>
);
