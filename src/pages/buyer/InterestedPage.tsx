import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BuyerLayout } from '@/components/layout/BuyerLayout';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { fetchQuotationById, isQuoteExpired } from '@/lib/quoteService';
import { fetchGroupById } from '@/lib/groupService';
import { fetchPlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '@/lib/catalogService';
import { expressInterest } from '@/lib/bookingService';
import { formatINR } from '@/lib/formatters';
import { Group, Quotation } from '@/types';
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export function InterestedPage() {
  const { quoteId } = useParams<{ quoteId: string }>();
  const { user, profile } = useAuth();

  const [quote, setQuote] = useState<Quotation | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [lockTotal, setLockTotal] = useState<number>(
    DEFAULT_PLATFORM_SETTINGS.bookingAmount + DEFAULT_PLATFORM_SETTINGS.platformFee
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!quoteId) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [target, settings] = await Promise.all([
          fetchQuotationById(quoteId),
          fetchPlatformSettings(),
        ]);
        if (cancelled) return;

        setLockTotal(settings.bookingAmount + settings.platformFee);

        if (!target) {
          setErrorMessage('The requested quotation could not be found.');
          return;
        }

        const resolvedGroup = target.group || (await fetchGroupById(target.group_id));
        if (cancelled) return;

        if (!resolvedGroup) {
          setErrorMessage('The buying group for this quotation could not be found.');
          return;
        }

        if (target.is_active === false) {
          setErrorMessage('This quotation is no longer active.');
          return;
        }
        if (!target.is_complete) {
          setErrorMessage('Incomplete quotations cannot be used to unlock showroom contact.');
          return;
        }
        if (isQuoteExpired(target.validity_date)) {
          setErrorMessage('This quotation has expired.');
          return;
        }

        setGroup(resolvedGroup);
        setQuote(target);

        if (user && profile) {
          const res = await expressInterest(
            target,
            resolvedGroup,
            user.id,
            profile.full_name,
            profile.phone || ''
          );
          if (cancelled) return;
          if (!res.success) {
            setErrorMessage(res.error || 'Could not register your showroom interest.');
          }
        } else {
          setErrorMessage('Please sign in with your buyer account to express showroom interest.');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : 'Unable to load quotation details.');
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
  }, [quoteId, user, profile]);

  if (isLoading) {
    return (
      <BuyerLayout>
        <div className="py-20 text-center text-[#75787B]">Loading showroom details...</div>
      </BuyerLayout>
    );
  }

  if (errorMessage || !quote || !group) {
    return (
      <BuyerLayout>
        <div className="py-16 max-w-lg mx-auto">
          <Card className="p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[#B91C1C] mx-auto" />
            <h2 className="text-lg font-medium text-[#101820]">
              {errorMessage || 'Quotation not found'}
            </h2>
            <p className="text-xs text-[#75787B]">
              Showroom contact details are only unlocked for active group members on valid, active quotations.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              {group ? (
                <Link to={`/buyer/groups/${group.id}/offers`}>
                  <Button variant="secondary" size="sm">Back to Offers</Button>
                </Link>
              ) : (
                <Link to="/buyer/groups">
                  <Button variant="secondary" size="sm">Back to My Groups</Button>
                </Link>
              )}
            </div>
          </Card>
        </div>
      </BuyerLayout>
    );
  }

  return (
    <BuyerLayout>
      <div className="space-y-6 max-w-2xl mx-auto">
        <div>
          <Link
            to={`/buyer/groups/${group.id}/offers`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#75787B] hover:text-[#101820] transition-colors mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Quotation Comparison
          </Link>

          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-[#047857] shrink-0" />
            <h1 className="text-2xl font-medium tracking-tight text-[#101820]">
              Interest Confirmed & Showroom Unlocked
            </h1>
          </div>
          <p className="text-xs text-[#75787B] mt-1">
            No money charged. The dealer has received your contact details to schedule your showroom visit.
          </p>
        </div>

        {/* MANDATORY DISCLAIMER: PRICE IS NOT LOCKED (Section 2) */}
        <div className="p-4 rounded-none bg-[#FFF7ED] border border-[#FDBA74] space-y-1.5 text-xs text-[#9A3412]">
          <div className="flex items-center gap-2 font-medium text-[#9A3412]">
            <AlertTriangle className="w-4 h-4 text-[#F06E00] shrink-0" />
            <span>Important Pricing Notice: Price Is NOT Locked</span>
          </div>
          <p className="leading-relaxed">
            By choosing <strong>"I'm interested"</strong>, you have unlocked direct showroom contact without paying a booking deposit. <strong>Your quotation price of {formatINR(quote.on_road_price)} is NOT locked.</strong> The price may vary based on vehicle availability, manufacturer tariff updates, or RTO revisions before booking.
          </p>
          <div className="pt-2">
            <Link
              to={`/buyer/quote/${quote.id}/book`}
              className="font-medium text-[#101820] underline flex items-center gap-1"
            >
              Want to strictly freeze this on-road price? Tap here to Book Now <Lock className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* SHOWROOM CONTACT & ADDRESS DETAILS */}
        <Card className="p-6">
          <CardHeader className="pb-3 border-b border-[#D9D9D6]">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] text-[#101820] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-lg text-[#101820]">
                  {quote.dealership?.name}
                </CardTitle>
                <CardDescription>
                  Authorized Dealership Partner · {group.district?.name}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 text-xs">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#75787B] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-[#101820]">Showroom Address:</div>
                <div className="text-[#53565A] leading-relaxed mt-0.5">
                  {quote.dealership?.address}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center gap-3 p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
                <Phone className="w-4 h-4 text-[#53565A] shrink-0" />
                <div>
                  <div className="text-[10px] text-[#75787B] font-medium uppercase">Phone Number</div>
                  <a
                    href={`tel:${quote.dealership?.contact_phone}`}
                    className="font-medium text-[#101820] hover:text-[#53565A]"
                  >
                    {quote.dealership?.contact_phone}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-none bg-[#F2F1F1] border border-[#D9D9D6]">
                <Mail className="w-4 h-4 text-[#53565A] shrink-0" />
                <div>
                  <div className="text-[10px] text-[#75787B] font-medium uppercase">Email Address</div>
                  <a
                    href={`mailto:${quote.dealership?.contact_email}`}
                    className="font-medium text-[#101820] hover:text-[#53565A]"
                  >
                    {quote.dealership?.contact_email}
                  </a>
                </div>
              </div>
            </div>

            {/* Quote Snapshot Preview */}
            <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] space-y-2 mt-4">
              <div className="font-medium text-[#101820] text-sm">
                Quoted Vehicle: {group.variant?.model?.name} {group.variant?.name}
              </div>
              <div className="flex justify-between">
                <span className="text-[#75787B]">Quoted On-Road Price:</span>
                <span className="font-medium text-[#101820]">{formatINR(quote.on_road_price)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75787B]">Group Corporate Discount:</span>
                <span className="font-medium text-[#047857]">-{formatINR(quote.discounts)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#75787B]">
                <span>Quote Validity Window:</span>
                <span>Until {quote.validity_date ? new Date(quote.validity_date).toLocaleDateString() : 'N/A'}</span>
              </div>
            </div>

            <div className="pt-2 text-[#75787B] text-[11px] leading-relaxed">
              Dealership sales executives have been notified of your interest with your registered contact details: <strong>{profile?.full_name}{profile?.phone ? ` (${profile.phone})` : ''}</strong>.
            </div>
          </CardContent>
        </Card>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Link to={`/buyer/quote/${quote.id}/book`} className="w-full">
            <Button variant="primary" size="lg" className="w-full font-medium">
              Lock This Price Now ({formatINR(lockTotal)})
            </Button>
          </Link>
          <Link to={`/buyer/groups/${group.id}/offers`} className="w-full sm:w-auto">
            <Button variant="secondary" size="lg" className="w-full">
              Compare Other Showrooms
            </Button>
          </Link>
        </div>
      </div>
    </BuyerLayout>
  );
}
