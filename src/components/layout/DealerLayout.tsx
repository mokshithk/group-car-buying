import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from './Navbar';
import { Badge } from '@/components/ui';
import {
  LayoutDashboard,
  Users,
  Tag,
  PhoneCall,
  ShoppingBag,
  Building2,
  UserCheck,
  Star,
  Bell,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

interface DealerLayoutProps {
  children: React.ReactNode;
}

export function DealerLayout({ children }: DealerLayoutProps) {
  const { dealership } = useAuth();
  const location = useLocation();

  const isVerified = dealership?.status === 'VERIFIED';
  const status = dealership?.status || 'PENDING';

  const allNavItems = [
    { label: 'Dashboard', path: '/dealer/dashboard', icon: LayoutDashboard, requiresVerified: true },
    { label: 'Eligible Groups', path: '/dealer/groups', icon: Users, requiresVerified: true },
    { label: 'My Quotations', path: '/dealer/quotes', icon: Tag, requiresVerified: true },
    { label: 'Interested Leads', path: '/dealer/leads', icon: PhoneCall, requiresVerified: true },
    { label: 'Bookings Received', path: '/dealer/bookings', icon: ShoppingBag, requiresVerified: true },
    { label: 'Showroom Profile', path: '/dealer/profile', icon: Building2, requiresVerified: false },
    { label: 'Staff Management', path: '/dealer/staff', icon: UserCheck, requiresVerified: false },
    { label: 'Customer Ratings', path: '/dealer/ratings', icon: Star, requiresVerified: false },
    { label: 'Notifications', path: '/dealer/notifications', icon: Bell, requiresVerified: false },
  ];

  const navItems = isVerified
    ? allNavItems
    : allNavItems.filter((item) => !item.requiresVerified);

  const isNavItemActive = (itemPath: string) =>
    location.pathname === itemPath ||
    (itemPath === '/dealer/groups' && location.pathname.startsWith('/dealer/groups/'));

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101820] pb-20 md:pb-0">
      <Navbar />

      {/* Mobile secondary navigation pills for routes beyond the 4 bottom tabs */}
      <div className="md:hidden bg-[#F2F1F1] border-b border-[#D9D9D6] px-3 py-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-none text-[11px] font-medium whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-[#101820] text-white border-[#101820]'
                    : 'bg-white text-[#53565A] border-[#D9D9D6] hover:text-[#101820] hover:border-[#101820]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 flex flex-col md:flex-row gap-8">
        {/* Dealership Sidebar */}
        <aside className="hidden md:block w-64 shrink-0 space-y-6">
          <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
            {/* Showroom card */}
            <div className="pb-3 border-b border-[#D9D9D6]">
              <div className="flex items-center gap-2 mb-1.5">
                <Building2 className="w-4 h-4 text-[#53565A]" />
                <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#75787B]">
                  Dealership Portal
                </span>
              </div>
              <div className="text-sm font-medium text-[#101820] truncate">
                {dealership?.name || 'Showroom Name'}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                {status === 'VERIFIED' ? (
                  <Badge variant="success" size="sm">
                    <ShieldCheck className="w-3 h-3 text-[#047857] mr-1" /> Verified Partner
                  </Badge>
                ) : status === 'SUSPENDED' ? (
                  <Badge variant="danger" size="sm">
                    <ShieldAlert className="w-3 h-3 text-[#B91C1C] mr-1" /> Suspended
                  </Badge>
                ) : status === 'REJECTED' ? (
                  <Badge variant="danger" size="sm">
                    <ShieldAlert className="w-3 h-3 text-[#B91C1C] mr-1" /> Rejected
                  </Badge>
                ) : (
                  <Badge variant="warning" size="sm">
                    <ShieldAlert className="w-3 h-3 text-[#F06E00] mr-1" /> Pending Approval
                  </Badge>
                )}
              </div>
            </div>

            <nav className="mt-4 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = isNavItemActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-none text-xs font-medium transition-colors border-l-2 ${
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

        {/* Content Area */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Mobile dealer tab bar */}
      <nav
        aria-label="Mobile Dealer Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#D9D9D6] py-2 px-3 flex items-center justify-around"
      >
        <Link
          to="/dealer/dashboard"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            location.pathname === '/dealer/dashboard' ? 'text-[#101820]' : 'text-[#75787B] hover:text-[#101820]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Dashboard</span>
        </Link>
        <Link
          to="/dealer/groups"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            location.pathname === '/dealer/groups' ? 'text-[#101820]' : 'text-[#75787B] hover:text-[#101820]'
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Groups</span>
        </Link>
        <Link
          to="/dealer/leads"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            location.pathname === '/dealer/leads' ? 'text-[#101820]' : 'text-[#75787B] hover:text-[#101820]'
          }`}
        >
          <PhoneCall className="w-5 h-5" />
          <span>Leads</span>
        </Link>
        <Link
          to="/dealer/bookings"
          className={`flex flex-col items-center gap-1 text-[10px] font-medium ${
            location.pathname === '/dealer/bookings' ? 'text-[#101820]' : 'text-[#75787B] hover:text-[#101820]'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Bookings</span>
        </Link>
      </nav>
    </div>
  );
}
