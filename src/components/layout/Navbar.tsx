import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';
import { Car, Menu, X, User, LogOut, LayoutDashboard, Bookmark, Compass, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavbarProps {
  theme?: 'light' | 'dark-glass';
  overlay?: boolean;
}

export function Navbar({ theme = 'light', overlay = false }: NavbarProps) {
  const { user, profile, dealership, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isDark = theme === 'dark-glass';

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
        'z-40 w-full border-b transition-colors duration-200',
        overlay ? 'fixed top-0 left-0 right-0' : 'sticky top-0',
        isDark
          ? 'border-white/15 bg-[#05070b]/75 text-white backdrop-blur-xl'
          : 'border-[#D9D9D6] bg-white text-[#101820]'
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 group">
          <div
            className={cn(
              'w-8 h-8 rounded-none flex items-center justify-center transition-colors',
              isDark ? 'bg-white text-[#101820]' : 'bg-[#101820] text-white'
            )}
          >
            <Car className="w-4 h-4" />
          </div>
          <span
            className={cn(
              'text-[17px] font-medium tracking-[-0.03em] transition-colors',
              isDark ? 'text-white' : 'text-[#101820]'
            )}
          >
            AutoGroup
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav
          className={cn(
            'hidden md:flex items-center gap-8 text-[13px] font-normal tracking-[-0.01em] transition-colors',
            isDark ? 'text-slate-200' : 'text-[#53565A]'
          )}
        >
          <a
            href="#cars"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('cars');
            }}
            className={cn(
              'transition-colors cursor-pointer py-1',
              isDark ? 'hover:text-white' : 'hover:text-[#101820]'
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
              'transition-colors cursor-pointer py-1',
              isDark ? 'hover:text-white' : 'hover:text-[#101820]'
            )}
          >
            How It Works
          </a>
          {profile?.role === 'buyer' && (
            <>
              <Link
                to="/buyer/groups/find"
                className={cn(
                  'transition-colors flex items-center gap-1.5 py-1 border-b-2',
                  location.pathname === '/buyer/groups/find'
                    ? isDark
                      ? 'border-[#F06E00] text-white'
                      : 'border-[#F06E00] text-[#101820]'
                    : 'border-transparent hover:text-[#101820]',
                  isDark && 'hover:text-white'
                )}
              >
                <Compass className="w-3.5 h-3.5" /> Find Groups
              </Link>
              <Link
                to="/buyer/wishlist"
                className={cn(
                  'transition-colors flex items-center gap-1.5 py-1 border-b-2',
                  location.pathname === '/buyer/wishlist'
                    ? isDark
                      ? 'border-[#F06E00] text-white'
                      : 'border-[#F06E00] text-[#101820]'
                    : 'border-transparent hover:text-[#101820]',
                  isDark && 'hover:text-white'
                )}
              >
                <Bookmark className="w-3.5 h-3.5" /> Wishlist
              </Link>
            </>
          )}
        </nav>

        {/* Desktop Auth Controls */}
        <div className="hidden md:flex items-center gap-4">
          {user && profile ? (
            <div className="flex items-center gap-4">
              <Link to={getDashboardPath()}>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<LayoutDashboard className="w-3.5 h-3.5" />}
                  className={cn(
                    'rounded-none h-9 px-3.5 text-xs',
                    isDark && 'bg-transparent text-white border-white/35 hover:bg-white/10 hover:text-white'
                  )}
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
                  'flex items-center gap-3 pl-4 border-l',
                  isDark ? 'border-white/20' : 'border-[#D9D9D6]'
                )}
              >
                <div className="text-right">
                  <div
                    className={cn(
                      'text-xs font-medium truncate max-w-[120px]',
                      isDark ? 'text-white' : 'text-[#101820]'
                    )}
                  >
                    {profile.full_name}
                  </div>
                  <div className={cn('text-[10px] uppercase tracking-[0.06em]', isDark ? 'text-slate-400' : 'text-[#75787B]')}>
                    {profile.role}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className={cn(
                    'p-1.5 transition-colors',
                    isDark
                      ? 'text-slate-300 hover:text-white hover:bg-white/10'
                      : 'text-[#53565A] hover:text-[#101820] hover:bg-[#F2F1F1]'
                  )}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className={cn(
                  'text-[13px] font-normal px-3 py-2 transition-colors',
                  isDark ? 'text-slate-200 hover:text-white' : 'text-[#53565A] hover:text-[#101820]'
                )}
              >
                Sign In
              </Link>
              <Link to="/register">
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5 text-[#F06E00]" />}
                  className={cn(
                    'rounded-none h-9 px-4 text-xs',
                    isDark && 'bg-white text-[#101820] border-white hover:bg-[#ECECE7]'
                  )}
                >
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
                  'p-2 transition-colors',
                  isDark ? 'text-white hover:bg-white/10' : 'text-[#101820] hover:bg-[#F2F1F1]'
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
              'p-2 transition-colors',
              isDark
                ? 'text-white hover:bg-white/10'
                : 'text-[#101820] hover:bg-[#F2F1F1]'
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
            'md:hidden border-t px-4 pt-3 pb-6 space-y-3',
            isDark
              ? 'border-white/15 bg-[#05070b]/95 text-slate-100 backdrop-blur-xl'
              : 'border-[#D9D9D6] bg-white text-[#101820]'
          )}
        >
          <a
            href="#cars"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('cars');
            }}
            className="block py-2 text-sm font-normal cursor-pointer"
          >
            Browse Cars
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('how-it-works');
            }}
            className="block py-2 text-sm font-normal cursor-pointer"
          >
            How It Works
          </a>
          {profile?.role === 'buyer' && (
            <>
              <Link
                to="/buyer/groups/find"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-normal"
              >
                Find Groups
              </Link>
              <Link
                to="/buyer/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-normal"
              >
                Saved Wishlist
              </Link>
            </>
          )}
          <div
            className={cn(
              'pt-3 border-t flex flex-col gap-2',
              isDark ? 'border-white/15' : 'border-[#D9D9D6]'
            )}
          >
            {user && profile ? (
              <>
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Button
                    variant="primary"
                    size="md"
                    className={cn('w-full', isDark && 'bg-white text-[#101820] border-white hover:bg-[#ECECE7]')}
                  >
                    Go to{' '}
                    {profile.role === 'admin' || profile.role === 'super_admin'
                      ? 'Admin Portal'
                      : profile.role === 'dealer'
                      ? 'Dealer Portal'
                      : 'My Dashboard'}
                  </Button>
                </Link>
                <Button variant="ghost" size="md" onClick={handleLogout} className="w-full text-[#B91C1C]">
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
                      isDark && 'bg-transparent text-white border-white/35 hover:bg-white/10'
                    )}
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant="primary"
                    size="md"
                    className={cn('w-full', isDark && 'bg-white text-[#101820] border-white hover:bg-[#ECECE7]')}
                  >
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
