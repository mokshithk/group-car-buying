import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DealerLayout } from '@/components/layout/DealerLayout';
import { Button, Badge, Card, CardHeader, CardTitle, CardContent } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { fetchGroupById } from '@/lib/groupService';
import { fetchQuotationsForGroup, isQuoteExpired } from '@/lib/quoteService';
import { formatINR, formatDate } from '@/lib/formatters';
import { Group, Quotation } from '@/types';
import {
  Building2,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

export function DealerGroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { dealership } = useAuth();

  const [group, setGroup] = useState<Group | null>(null);
  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        const g = await fetchGroupById(id);
        if (cancelled) return;
        if (g) {
          setGroup(g);
          const qList = await fetchQuotationsForGroup(g.id);
          if (!cancelled) {
            setQuotes(qList);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Unable to load group tender details.');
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
  }, [id]);

  if (isLoading) {
    return (
      <DealerLayout>
        <div className="py-20 text-center text-[#75787B]">Loading tender data...</div>
      </DealerLayout>
    );
  }

  if (loadError || !group) {
    return (
      <DealerLayout>
        <div className="py-20 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
          <h2 className="text-lg font-medium text-[#101820]">
            {loadError || 'Group tender not found'}
          </h2>
          <Link to="/dealer/groups">
            <Button variant="secondary" size="sm">Back to Eligible Groups</Button>
          </Link>
        </div>
      </DealerLayout>
    );
  }

  const isOpenGroup = ['FORMING', 'OPEN_FOR_QUOTES', 'OFFERS_RECEIVED'].includes(group.status);
  const validCompleteQuotes = quotes
    .filter((q) => q.is_complete && q.is_active !== false && !isQuoteExpired(q.validity_date))
    .sort((a, b) => a.on_road_price - b.on_road_price);

  const myQuote = quotes.find((q) => q.dealership_id === dealership?.id) || null;
  const myRank = myQuote ? validCompleteQuotes.findIndex((q) => q.id === myQuote.id) + 1 : 0;

  return (
    <DealerLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/dealer/groups"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#75787B] hover:text-[#101820] transition-colors mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Eligible Groups
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="brand">{group.variant?.model?.manufacturer?.name}</Badge>
                <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
                  {group.variant?.model?.name} — {group.variant?.name}
                </h1>
              </div>
              <p className="text-xs text-[#75787B] mt-1">
                District: <strong>{group.district?.name}</strong> ·{' '}
                <strong>{group.member_count ?? 0} Active Buyers</strong> ·{' '}
                <strong className="text-[#047857]">{group.bookings_so_far || 0} Bookings so far</strong>
              </p>
            </div>

            {isOpenGroup && dealership?.status === 'VERIFIED' && (
              <Link to={`/dealer/groups/${group.id}/quote`}>
                <Button variant="primary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  {myQuote ? 'Revise Your Quotation' : 'Submit Quotation'}
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* LIVE COMPETITIVE RANKING BANNER (Section 3) */}
        {myQuote && myRank > 0 && (
          <div className="p-5 rounded-none bg-[#101820] border border-[#101820] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-none bg-[#F06E00] text-white flex items-center justify-center font-medium text-sm">
                #{myRank}
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#F06E00] uppercase tracking-[0.12em]">
                  Live Quotation Standing
                </div>
                <div className="text-base font-medium text-white mt-0.5">
                  You are currently #{myRank} of {validCompleteQuotes.length} active dealer quotes
                </div>
                <div className="text-xs text-[#101820]/75">
                  Your submitted on-road price: <strong className="font-medium text-white">{formatINR(myQuote.on_road_price)}</strong>
                </div>
              </div>
            </div>

            {myRank > 1 && (
              <Link to={`/dealer/groups/${group.id}/quote`}>
                <Button variant="secondary" size="sm" className="font-medium">
                  Sharpen Price to Compete for #1
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* ALL COMPETITORS' QUOTES VIEWER (Section 2 & 3: dealer names & full breakdown) */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-[#D9D9D6]">
            <CardTitle className="text-base text-[#101820]">
              Live Competitor Bidding Breakdown ({quotes.length} Showrooms)
            </CardTitle>
            <div className="text-xs text-[#75787B]">
              Platform transparency rule: All verified dealership quotes are visible to competing showrooms.
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {quotes.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#75787B]">
                No dealerships have submitted active quotations for this group yet. Be the first verified showroom to publish a quote.
              </div>
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#F2F1F1] border-b border-[#D9D9D6] text-[#75787B] font-medium uppercase tracking-wider">
                    <th className="py-3 px-4">Dealership</th>
                    <th className="py-3 px-4">Ex-Showroom</th>
                    <th className="py-3 px-4">Insurance</th>
                    <th className="py-3 px-4">RTO / Taxes</th>
                    <th className="py-3 px-4 text-[#047857]">Discounts</th>
                    <th className="py-3 px-4">Accessories</th>
                    <th className="py-3 px-4 font-medium text-[#101820]">Total On-Road</th>
                    <th className="py-3 px-4">Validity</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9D9D6]">
                  {quotes.map((q) => {
                    const isMyShowroom = q.dealership_id === dealership?.id;
                    const expired = isQuoteExpired(q.validity_date);

                    return (
                      <tr
                        key={q.id}
                        className={`transition-colors ${
 isMyShowroom ? 'bg-[#FFF7ED]/70 font-medium' : 'hover:bg-[#F2F1F1]/60'
 }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-[#75787B] shrink-0" />
                            <span className="font-medium text-[#101820]">
                              {q.dealership?.name}
                            </span>
                            {isMyShowroom && (
                              <Badge variant="brand" size="sm">Your Showroom</Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{formatINR(q.ex_showroom_price)}</td>
                        <td className="py-3.5 px-4">{formatINR(q.insurance)}</td>
                        <td className="py-3.5 px-4">{formatINR(q.registration_charges)}</td>
                        <td className="py-3.5 px-4 text-[#047857] font-medium">
                          -{formatINR(q.discounts)}
                        </td>
                        <td className="py-3.5 px-4">{formatINR(q.accessories_extras)}</td>
                        <td className="py-3.5 px-4 font-medium text-[#101820] text-sm">
                          {formatINR(q.on_road_price)}
                        </td>
                        <td className="py-3.5 px-4 text-[#53565A]">{formatDate(q.validity_date)}</td>
                        <td className="py-3.5 px-4">
                          {!q.is_complete ? (
                            <Badge variant="warning" size="sm">Incomplete (Excluded)</Badge>
                          ) : expired ? (
                            <Badge variant="danger" size="sm">Expired</Badge>
                          ) : (
                            <Badge variant="success" size="sm">Active</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DealerLayout>
  );
}
