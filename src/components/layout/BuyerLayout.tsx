import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { fetchDistricts } from '@/lib/catalogService';
import { Navbar } from './Navbar';
import {
  LayoutDashboard,
  Compass,
  Users,
  Bookmark,
  ShoppingBag,
  Sliders,
  Bell,
  Shield,
} from 'lucide-react';

interface BuyerLayoutProps {
  children: React.ReactNode;
}

export function BuyerLayout({ children }: BuyerLayoutProps) {
  const { profile } = useAuth();
  const location = useLocation();
  const [districtLabel, setDistrictLabel] = useState<string>('General');

  useEffect(() => {
    let cancelled = false;
    if (!profile?.district_id) {
      setDistrictLabel('Not Set');
      return;
    }
    fetchDistricts()
      .then((list) => {
        if (cancelled) return;
        const found = list.find((d) => d.id === profile.district_id);
        setDistrictLabel(found ? found.name : 'Registered');
      })
      .catch(() => {
        if (!cancelled) setDistrictLabel('Registered');
      });
    return () => {
      cancelled = true;
    };
  }, [profile?.district_id]);

  const isPathActive = (path: string) => {
    if (path === '/buyer/groups/find') {
      return location.pathname === '/buyer/groups/find' || location.pathname === '/buyer/groups/create';
    }
    if (path === '/buyer/groups') {
      return (
        location.pathname === '/buyer/groups' ||
        (location.pathname.startsWith('/buyer/groups/') &&
          location.pathname !== '/buyer/groups/find' &&
          location.pathname !== '/buyer/groups/create')
      );
    }
    if (path === '/buyer/bookings') {
      return (
        location.pathname === '/buyer/bookings' ||
        location.pathname.startsWith('/buyer/booking-confirmation/') ||
        location.pathname.startsWith('/buyer/quote/')
      );
    }
    return location.pathname === path;
  };

  const navItems = [
    { label: 'Dashboard', path: '/buyer/dashboard', icon: LayoutDashboard },
    { label: 'Find Groups', path: '/buyer/groups/find', icon: Compass },
    { label: 'My Groups', path: '/buyer/groups', icon: Users },
    { label: 'My Bookings', path: '/buyer/bookings', icon: ShoppingBag },
    { label: 'Wishlist', path: '/buyer/wishlist', icon: Bookmark },
    { label: 'Preferences', path: '/buyer/preferences', icon: Sliders },
    { label: 'Notifications', path: '/buyer/notifications', icon: Bell },
    { label: 'Profile & Privacy', path: '/buyer/profile', icon: Shield },
  ];

  // Mobile bottom tab bar items (Top 4 most critical)
  const mobileTabItems = [
    { label: 'Dashboard', path: '/buyer/dashboard', icon: LayoutDashboard },
    { label: 'Find Groups', path: '/buyer/groups/find', icon: Compass },
    { label: 'My Groups', path: '/buyer/groups', icon: Users },
    { label: 'Bookings', path: '/buyer/bookings', icon: ShoppingBag },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101820] pb-20 md:pb-0">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 flex flex-col md:flex-row gap-8">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden md:block w-64 shrink-0 space-y-6">
          <div className="p-4 bg-[#F2F1F1] border border-[#D9D9D6]">
            <div className="flex items-center gap-3 pb-3.5 border-b border-[#D9D9D6]">
              <div className="w-10 h-10 bg-[#101820] text-white font-medium flex items-center justify-center text-sm shrink-0">
                {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : 'B'}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#101820] truncate">
                  {profile?.full_name || 'Buyer'}
                </div>
                <div className="text-xs text-[#53565A] truncate">
                  District: {districtLabel}
                </div>
              </div>
            </div>

            <nav className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = isPathActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2 text-xs font-medium transition-colors border-l-2 ${
                      isActive
                        ? 'bg-white text-[#101820] border-[#F06E00]'
                        : 'border-transparent text-[#53565A] hover:text-[#101820] hover:bg-white/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#F06E00]' : 'text-[#75787B]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-4">
          {/* Mobile Secondary Quick Nav Strip (Preferences, Notifications, Profile, Wishlist) */}
          <div className="md:hidden -mx-1 px-1 flex items-center gap-2 overflow-x-auto pb-1">
            {navItems
              .filter((i) => !mobileTabItems.some((m) => m.path === i.path))
              .map((item) => {
                const Icon = item.icon;
                const isActive = isPathActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
                      isActive
                        ? 'bg-[#101820] text-white border-[#F06E00]'
                        : 'bg-[#F2F1F1] text-[#53565A] border-[#D9D9D6] hover:text-[#101820] hover:bg-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
          </div>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#D9D9D6] py-2 px-3 flex items-center justify-around"
      >
        {mobileTabItems.map((tab) => {
          const Icon = tab.icon;
          const isActive = isPathActive(tab.path);
          return (
            <Link
              key={tab.path}
              to={tab.path}
              className={`flex flex-col items-center gap-1 py-1 px-2.5 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#101820]' : 'text-[#75787B] hover:text-[#101820]'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#F06E00]' : ''}`} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
