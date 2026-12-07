import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useUISurface } from '@/context/SurfaceContext';
import { Button } from '@/components/ui';
import { Car, Menu, X, User, LogOut, LayoutDashboard, Bookmark, Compass } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavbarProps {
  theme?: 'light' | 'dark-glass';
  overlay?: boolean;
}

export function Navbar({ theme, overlay = false }: NavbarProps) {
  const { user, profile, dealership, logout } = useAuth();
  const surface = useUISurface();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const resolvedTheme = theme ?? (surface === 'studio' ? 'dark-glass' : 'light');
  const isDark = resolvedTheme === 'dark-glass';

  const getDashboardPath = () => {
    if (profile?.role === 'admin' || profile?.role === 'super_admin') {
      return '/admin/dashboard';
    }
    if (profile?.role === 'dealer') {
      if (dealership?.status === 'REJECTED' || dealership?.status === 'SUSPENDED') {
        return '/dealer/status';
      }
      if (dealership?.status !== 'VERIFIED') {
        return '/dealer/pending';
      }
      return '/dealer/dashboard';
    }
    return '/buyer/dashboard';
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname === '/') {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <header
      className={cn(
        'z-40 w-full border-b backdrop-blur-md transition-colors duration-300',
        overlay ? 'fixed top-0 left-0 right-0' : 'sticky top-0',
        isDark
          ? 'border-white/10 bg-[#05070b]/80 text-white backdrop-blur-xl'
          : 'border-slate-200/80 bg-white/95 text-slate-900 shadow-subtle'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
            <Car className="w-5 h-5" />
          </div>
          <span
            className={cn(
              'text-xl font-bold tracking-tight transition-colors',
              isDark ? 'text-white' : 'text-slate-900'
            )}
          >
            Auto<span className={isDark ? 'text-sky-400' : 'text-brand-600'}>Group</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          className={cn(
            'hidden md:flex items-center gap-8 text-sm font-medium transition-colors',
            isDark ? 'text-slate-200' : 'text-slate-600'
          )}
        >
          <a
            href="#cars"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('cars');
            }}
            className={cn(
              'transition-colors cursor-pointer',
              isDark ? 'hover:text-white' : 'hover:text-brand-600'
            )}
          >
            Browse Cars
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('how-it-works');
            }}
            className={cn(
              'transition-colors cursor-pointer',
              isDark ? 'hover:text-white' : 'hover:text-brand-600'
            )}
          >
            How It Works
          </a>
          {profile?.role === 'buyer' && (
            <>
              <Link
                to="/buyer/groups/find"
                className={cn(
                  'transition-colors flex items-center gap-1.5',
                  isDark ? 'hover:text-white' : 'hover:text-brand-600',
                  location.pathname === '/buyer/groups/find' &&
                    (isDark ? 'text-sky-300 font-semibold' : 'text-brand-600 font-semibold')
                )}
              >
                <Compass className="w-4 h-4" /> Find Groups
              </Link>
              <Link
                to="/buyer/wishlist"
                className={cn(
                  'transition-colors flex items-center gap-1.5',
                  isDark ? 'hover:text-white' : 'hover:text-brand-600',
                  location.pathname === '/buyer/wishlist' &&
                    (isDark ? 'text-sky-300 font-semibold' : 'text-brand-600 font-semibold')
                )}
              >
                <Bookmark className="w-4 h-4" /> Wishlist
              </Link>
            </>
          )}
        </nav>

        {/* Desktop Auth Controls */}
        <div className="hidden md:flex items-center gap-3">
          {user && profile ? (
            <div className="flex items-center gap-3">
              <Link to={getDashboardPath()}>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<LayoutDashboard className="w-4 h-4" />}
                  className={
                    isDark
                      ? 'bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white'
                      : undefined
                  }
                >
                  {profile.role === 'admin' || profile.role === 'super_admin'
                    ? 'Admin Portal'
                    : profile.role === 'dealer'
                    ? 'Dealer Portal'
                    : 'My Dashboard'}
                </Button>
              </Link>
              <div
                className={cn(
                  'flex items-center gap-2 pl-2 border-l',
                  isDark ? 'border-white/15' : 'border-slate-200'
                )}
              >
                <div className="text-right">
                  <div
                    className={cn(
                      'text-xs font-semibold truncate max-w-[120px]',
                      isDark ? 'text-white' : 'text-slate-900'
                    )}
                  >
                    {profile.full_name}
                  </div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">
                    {profile.role}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className={cn(
                    'p-1.5 rounded-lg transition-colors',
                    isDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                  )}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className={isDark ? 'text-slate-100 hover:bg-white/10 hover:text-white' : undefined}
                >
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center gap-2">
          {user && profile && (
            <Link to={getDashboardPath()} aria-label="Open portal dashboard">
              <button
                className={cn(
                  'p-2 rounded-lg transition-colors',
                  isDark ? 'text-sky-400 hover:bg-white/10' : 'text-brand-600 hover:bg-brand-50'
                )}
              >
                <User className="w-5 h-5" />
              </button>
            </Link>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile menu"
            className={cn(
              'p-2 rounded-lg transition-colors',
              isDark
                ? 'text-slate-200 hover:text-white hover:bg-white/10'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            )}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className={cn(
            'md:hidden border-t px-4 pt-3 pb-6 space-y-3 shadow-lg',
            isDark
              ? 'border-white/10 bg-[#090d14]/95 text-slate-100 backdrop-blur-xl'
              : 'border-slate-200 bg-white text-slate-700'
          )}
        >
          <a
            href="#cars"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('cars');
            }}
            className={cn(
              'block py-2 text-sm font-medium cursor-pointer',
              isDark ? 'text-slate-100 hover:text-sky-300' : 'text-slate-700 hover:text-brand-600'
            )}
          >
            Browse Cars
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('how-it-works');
            }}
            className={cn(
              'block py-2 text-sm font-medium cursor-pointer',
              isDark ? 'text-slate-100 hover:text-sky-300' : 'text-slate-700 hover:text-brand-600'
            )}
          >
            How It Works
          </a>
          {profile?.role === 'buyer' && (
            <>
              <Link
                to="/buyer/groups/find"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'block py-2 text-sm font-medium',
                  isDark ? 'text-slate-100 hover:text-sky-300' : 'text-slate-700 hover:text-brand-600'
                )}
              >
                Find Groups
              </Link>
              <Link
                to="/buyer/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'block py-2 text-sm font-medium',
                  isDark ? 'text-slate-100 hover:text-sky-300' : 'text-slate-700 hover:text-brand-600'
                )}
              >
                Saved Wishlist
              </Link>
            </>
          )}
          <div
            className={cn(
              'pt-3 border-t flex flex-col gap-2',
              isDark ? 'border-white/10' : 'border-slate-100'
            )}
          >
            {user && profile ? (
              <>
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Button variant="primary" size="md" className="w-full">
                    Go to{' '}
                    {profile.role === 'admin' || profile.role === 'super_admin'
                      ? 'Admin Portal'
                      : profile.role === 'dealer'
                      ? 'Dealer Portal'
                      : 'My Dashboard'}
                  </Button>
                </Link>
                <Button variant="ghost" size="md" onClick={handleLogout} className="w-full text-rose-500">
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant="secondary"
                    size="md"
                    className={cn(
                      'w-full',
                      isDark && 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    )}
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="md" className="w-full">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
