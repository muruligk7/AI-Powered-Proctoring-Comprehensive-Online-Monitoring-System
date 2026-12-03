import { Shield, LogOut, User, Sun, Moon, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

interface HeaderProps {
  /** When true, the header renders as a compact top bar (for non-sidebar pages) */
  compact?: boolean;
}

export const Header = ({ compact = false }: HeaderProps) => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className={cn(
      'border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-30',
      compact ? 'py-3' : 'py-4'
    )}>
      <div className="container mx-auto px-4 flex items-center justify-between gap-4">
        {/* Brand */}
        <div
          className="flex items-center gap-2.5 cursor-pointer select-none group"
          onClick={() => navigate('/')}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
            <Shield className="h-4.5 w-4.5 text-primary-foreground" style={{ width: 18, height: 18 }} />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground leading-none tracking-tight">APPCOM</p>
            <p className="text-xs text-muted-foreground leading-none mt-0.5">AI-Powered Proctoring</p>
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Dark mode toggle */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark'
              ? <Sun className="h-4 w-4 text-muted-foreground" />
              : <Moon className="h-4 w-4 text-muted-foreground" />
            }
          </Button>

          {/* User info + logout */}
          {isAuthenticated && user && (
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <div className="hidden sm:flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden md:block">
                  <p className="text-xs font-semibold text-foreground leading-none">{user.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 capitalize">{user.role}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-muted-foreground hover:text-foreground"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-1.5 text-xs">Logout</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
