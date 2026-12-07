import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DealerLayout } from '@/components/layout/DealerLayout';
import { Button, Badge, Card } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { fetchDealerEligibleGroups } from '@/lib/groupService';
import { fetchDealerQuotations, isQuoteExpired } from '@/lib/quoteService';
import { fetchDealerBookings, fetchDealerInterests } from '@/lib/bookingService';
import { fetchPlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '@/lib/catalogService';
import { supabase } from '@/lib/supabase';
import { formatINR, formatDateTime } from '@/lib/formatters';
import { Group, Notification } from '@/types';
import {
  Users,
  Tag,
  PhoneCall,
  ShoppingBag,
  ShieldCheck,
  ArrowRight,
  Bell,
  AlertCircle,
} from 'lucide-react';

export function DealerDashboardPage() {
  const { user, dealership } = useAuth();

  const [eligibleGroups, setEligibleGroups] = useState<Group[]>([]);
  const [activeQuotesCount, setActiveQuotesCount] = useState(0);
  const [totalLeads, setTotalLeads] = useState(0);
  const [totalBookings, setTotalBookings] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [retentionPercent, setRetentionPercent] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.buyerCancelRetentionPercent
  );
  const [feeRefundOnFault, setFeeRefundOnFault] = useState<boolean>(
    DEFAULT_PLATFORM_SETTINGS.feeRefundOnDealerFault
  );
  const [visibilityThreshold, setVisibilityThreshold] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.visibilityMemberThreshold
  );
  const [visibilityDays, setVisibilityDays] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.groupVisibilityDaysFor2Members
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!dealership?.id || !user?.id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        const districtIds = Array.from(
          new Set([dealership.district_id, ...(dealership.districts || [])].filter(Boolean))
        ) as string[];

        const [visible, myQuotes, leads, bks, settings, notifRes] = await Promise.all([
          fetchDealerEligibleGroups(districtIds, dealership.brands || []),
          fetchDealerQuotations(dealership.id),
          fetchDealerInterests(dealership.id),
          fetchDealerBookings(dealership.id),
          fetchPlatformSettings(),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(5),
        ]);

        if (cancelled) return;

        setEligibleGroups(visible);
        setActiveQuotesCount(
          myQuotes.filter((q) => q.is_active !== false && !isQuoteExpired(q.validity_date)).length
        );
        setTotalLeads(leads.length);
        setTotalBookings(bks.length);
        setRetentionPercent(settings.buyerCancelRetentionPercent);
        setFeeRefundOnFault(settings.feeRefundOnDealerFault);
        setVisibilityThreshold(settings.visibilityMemberThreshold);
        setVisibilityDays(settings.groupVisibilityDaysFor2Members);
        if (!notifRes.error && notifRes.data) {
          setNotifications(notifRes.data as Notification[]);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load dealership overview.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [dealership, user?.id]);

  return (
    <DealerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
              Dealership Operations Hub
            </h1>
            <p className="text-xs text-[#75787B] mt-1">
              {dealership?.name} · Operating in {dealership?.brands?.join(', ')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/dealer/groups">
              <Button variant="primary" size="sm" leftIcon={<Users className="w-4 h-4" />}>
                View Eligible Groups
              </Button>
            </Link>
          </div>
        </div>

        {loadError && (
          <div className="p-4 rounded-none bg-[#FEF2F2] border border-[#FECACA] flex items-center gap-2.5 text-xs text-[#991B1B]">
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* DEALER STATUTORY DISCLAIMERS BANNER (Section 3: Mandatory Dealer Disclaimers) */}
        <div className="p-5 rounded-none bg-[#101820] border border-[#101820] text-white space-y-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-white">
            <ShieldCheck className="w-4 h-4 text-[#F06E00]" />
            <span>Authorized Dealership Binding Code of Conduct</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] text-[#101820]/75">
            <div className="p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
              <strong className="text-white font-medium block mb-0.5">1. Price Lock Commitment</strong>
              Every submitted quote is legally locked upon buyer booking and must be honored until delivery.
            </div>
            <div className="p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
              <strong className="text-white font-medium block mb-0.5">2. {retentionPercent}% Retention on Buyer Cancel</strong>
              If a buyer cancels, {retentionPercent}% of the booking deposit is retained by your showroom as an administrative fee.
            </div>
            <div className="p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
              <strong className="text-white font-medium block mb-0.5">3. 100% Refund on Dealer Fault</strong>
              If your showroom cancels or alters the locked price, buyer receives 100% refund of deposit{feeRefundOnFault ? ' + platform fee' : ''}.
            </div>
          </div>
        </div>

        {/* SUMMARY STATS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-[#75787B]">Eligible Groups</span>
              <Users className="w-4 h-4 text-[#53565A]" />
            </div>
            <div className="text-2xl font-medium text-[#101820] mt-2">
              {eligibleGroups.length}
            </div>
            <div className="text-[11px] text-[#047857] font-semibold mt-1">
              Active local tenders
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-[#75787B]">Active Quotes</span>
              <Tag className="w-4 h-4 text-[#047857]" />
            </div>
            <div className="text-2xl font-medium text-[#101820] mt-2">{activeQuotesCount}</div>
            <div className="text-[11px] text-[#75787B] mt-1">Live in competition</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-[#75787B]">Interested Leads</span>
              <PhoneCall className="w-4 h-4 text-[#53565A]" />
            </div>
            <div className="text-2xl font-medium text-[#101820] mt-2">
              {totalLeads}
            </div>
            <div className="text-[11px] text-[#75787B] mt-1">Buyer contact unlocked</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-[#75787B]">Confirmed Bookings</span>
              <ShoppingBag className="w-4 h-4 text-[#C2410C]" />
            </div>
            <div className="text-2xl font-medium text-[#101820] mt-2">
              {totalBookings}
            </div>
            <div className="text-[11px] text-[#C2410C] font-semibold mt-1">
              Price snapshot locked
            </div>
          </Card>
        </div>

        {/* ELIGIBLE GROUPS READY FOR QUOTING */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#101820]">
              Eligible Buying Groups in Your District
            </h2>
            <Link to="/dealer/groups" className="text-xs font-semibold text-[#53565A] hover:underline">
              View all ({eligibleGroups.length})
            </Link>
          </div>

          {isLoading ? (
            <div className="py-8 text-center text-[#75787B]">Loading tenders...</div>
          ) : eligibleGroups.length === 0 ? (
            <Card className="text-center py-12 p-6">
              <Users className="w-10 h-10 text-[#75787B] mx-auto mb-2" />
              <h3 className="text-sm font-medium text-[#101820]">No eligible groups currently</h3>
              <p className="text-xs text-[#75787B] max-w-sm mx-auto mt-1">
                Groups become visible to dealers once they reach {visibilityThreshold} members or {visibilityDays} days with 2 members.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {eligibleGroups.slice(0, 5).map((g) => (
                <Card key={g.id} className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="brand" size="sm">
                          {g.variant?.model?.manufacturer?.name}
                        </Badge>
                        <h3 className="text-base font-medium text-[#101820]">
                          {g.variant?.model?.name} — {g.variant?.name}
                        </h3>
                        <Badge variant="success" size="sm">
                          {g.member_count ?? 0} Members Ready
                        </Badge>
                      </div>
                      <div className="text-xs text-[#75787B] flex flex-wrap items-center gap-2">
                        <span>District: {g.district?.name || '—'}</span>
                        <span>•</span>
                        <span>Indicative Ex-Showroom: {formatINR(g.variant?.ex_showroom_price)}</span>
                        <span>•</span>
                        <span>{g.bookings_so_far || 0} Bookings so far</span>
                        <span>•</span>
                        <span className="text-[#047857] font-semibold">Tender Open</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/dealer/groups/${g.id}`}>
                        <Button variant="secondary" size="sm">
                          View Competitor Quotes
                        </Button>
                      </Link>
                      <Link to={`/dealer/groups/${g.id}/quote`}>
                        <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                          Submit / Edit Quote
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* RECENT NOTIFICATIONS FEED FOR DEALERS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[#101820]">Dealership Alerts</h2>
            <Link to="/dealer/notifications" className="text-xs font-semibold text-[#53565A] hover:underline">
              View all notifications
            </Link>
          </div>
          {notifications.length === 0 ? (
            <Card className="p-6 text-center text-xs text-[#75787B]">
              <Bell className="w-6 h-6 text-[#75787B] mx-auto mb-2" />
              No new dealership alerts. Events for newly visible groups, competitor price revisions, buyer leads, and bookings appear here.
            </Card>
          ) : (
            <Card className="divide-y divide-[#D9D9D6] p-2 text-xs">
              {notifications.map((notif) => (
                <div key={notif.id} className="p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#F2F1F1] border border-[#D9D9D6] text-[#101820] flex items-center justify-center shrink-0">
                    {notif.type === 'NEW_BOOKING' ? (
                      <ShoppingBag className="w-4 h-4 text-[#047857]" />
                    ) : notif.type === 'PRICE_CHANGE' ? (
                      <Tag className="w-4 h-4 text-[#53565A]" />
                    ) : notif.type === 'NEW_LEAD' ? (
                      <PhoneCall className="w-4 h-4 text-[#C2410C]" />
                    ) : (
                      <Bell className="w-4 h-4 text-[#53565A]" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-[#101820]">{notif.title}</div>
                    <div className="text-[#75787B] mt-0.5">{notif.message}</div>
                    <div className="text-[10px] text-[#75787B] mt-1">
                      {formatDateTime(notif.created_at)}
                    </div>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </DealerLayout>
  );
}
