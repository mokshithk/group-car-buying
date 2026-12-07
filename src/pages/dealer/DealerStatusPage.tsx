import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Dealership } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '@/components/ui';
import { XCircle, AlertTriangle, Building2, LogOut, Mail, RefreshCw } from 'lucide-react';

export function DealerStatusPage() {
  const { user, dealership: contextDealership, logout, refreshProfile } = useAuth();
  const [dealership, setDealership] = useState<Dealership | null>(contextDealership);
  const navigate = useNavigate();

  const loadStatus = useCallback(async () => {
    if (!user) return;
    try {
      const { data: du } = await supabase
        .from('dealer_users')
        .select('dealership_id')
        .eq('user_id', user.id)
        .maybeSingle();

      let targetId = du?.dealership_id;
      if (!targetId && user.email) {
        const { data: d } = await supabase
          .from('dealerships')
          .select('id')
          .eq('contact_email', user.email)
          .maybeSingle();
        targetId = d?.id;
      }

      if (targetId) {
        const { data: dRow } = await supabase
          .from('dealerships')
          .select('*')
          .eq('id', targetId)
          .maybeSingle();
        if (dRow) {
          const d = dRow as Dealership;
          setDealership(d);
          if (d.status === 'VERIFIED') {
            navigate('/dealer/dashboard', { replace: true });
          } else if (d.status === 'PENDING') {
            navigate('/dealer/pending', { replace: true });
          }
        }
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Failed to load dealer status:', err);
      }
    }
  }, [user, navigate]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const status = dealership?.status || 'PENDING';
  const isRejected = status === 'REJECTED';
  const isSuspended = status === 'SUSPENDED';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F2F1F1] text-[#101820] px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-none bg-[#101820] text-white flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-medium tracking-tight text-[#101820]">
              Auto<span className="text-[#53565A]">Group</span> <span className="text-[11px] bg-white border border-[#D9D9D6] text-[#101820] px-2 py-0.5 rounded-none font-mono uppercase tracking-wider">DEALER</span>
            </span>
          </Link>
        </div>

        <Card className="border-[#D9D9D6] text-center">
          <CardHeader className="pb-4 items-center">
            <div className={`w-16 h-16 rounded-none flex items-center justify-center mx-auto mb-3 border ${
 isRejected ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]' : 'bg-[#FFF7ED] border-[#FDBA74] text-[#C2410C]'
 }`}>
              {isRejected ? <XCircle className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
            </div>

            <CardTitle className="text-xl text-[#101820]">
              {isRejected ? 'Dealership Application Rejected' : isSuspended ? 'Dealership Account Suspended' : 'Account Under Review'}
            </CardTitle>

            <CardDescription className="text-sm font-medium text-[#53565A] max-w-sm mx-auto leading-relaxed mt-1">
              {isRejected
                ? 'Your dealership registration could not be verified by AutoGroup administration.'
                : 'Your dealership account has been temporarily suspended from bidding on group tenders.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-0 text-left">
            {/* Rejection Details Box */}
            {isRejected && (
              <div className="p-4 rounded-none bg-[#FEF2F2] border border-[#FECACA] space-y-2">
                <span className="text-xs uppercase tracking-wider font-medium text-[#991B1B] block">
                  Rejection Reason:
                </span>
                <p className="text-xs text-[#991B1B] leading-relaxed font-medium">
                  {dealership?.rejection_reason || 'Documentation did not meet verification standards or dealership credentials could not be corroborated.'}
                </p>
              </div>
            )}

            {/* Suspended Details Box */}
            {isSuspended && (
              <div className="p-4 rounded-none bg-[#FFF7ED] border border-[#FDBA74] space-y-2">
                <span className="text-xs uppercase tracking-wider font-medium text-[#C2410C] block">
                  Suspension Notice:
                </span>
                <p className="text-xs text-[#C2410C] leading-relaxed font-medium">
                  {dealership?.suspension_reason ||
                    'Access to live buyer groups and quotation submission is temporarily paused pending administrative review.'}
                </p>
              </div>
            )}

            {/* Dealership Details */}
            <div className="p-4 rounded-none bg-[#F2F1F1] border border-[#D9D9D6] space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#75787B]">Showroom Name:</span>
                <span className="font-semibold text-[#101820]">{dealership?.name || 'Your Dealership'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75787B]">GSTIN:</span>
                <span className="font-mono font-semibold text-[#101820]">{dealership?.gst_number || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75787B]">Official Contact:</span>
                <span className="text-[#101820]">{dealership?.contact_email || user?.email}</span>
              </div>
            </div>

            <div className="p-3 bg-[#F2F1F1] rounded-none border border-[#D9D9D6] text-xs text-[#53565A] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#75787B] shrink-0" />
              <span>Questions? Contact platform compliance at <strong>support@autogroup.in</strong></span>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={async () => {
                  await refreshProfile();
                  await loadStatus();
                }}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Re-check Status
              </Button>

              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={logout}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
