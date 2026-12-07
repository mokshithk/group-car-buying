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
    <div className="min-h-screen flex items-center justify-center bg-[#05070b] text-slate-100 px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white text-slate-950 flex items-center justify-center shadow-sm">
              <Building2 className="w-5 h-5 text-slate-950" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">
              Auto<span className="text-slate-300">Group</span> <span className="text-xs bg-white/[0.08] border border-white/[0.12] text-slate-300 px-2 py-0.5 rounded-md font-mono">DEALER</span>
            </span>
          </Link>
        </div>

        <Card className="shadow-2xl border-white/[0.08] text-center">
          <CardHeader className="pb-4 items-center">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-3 border shadow-sm ${
              isRejected ? 'bg-rose-500/10 border-rose-400/25 text-rose-300' : 'bg-amber-500/10 border-amber-400/25 text-amber-300'
            }`}>
              {isRejected ? <XCircle className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
            </div>

            <CardTitle className="text-xl text-white">
              {isRejected ? 'Dealership Application Rejected' : isSuspended ? 'Dealership Account Suspended' : 'Account Under Review'}
            </CardTitle>

            <CardDescription className="text-sm font-medium text-slate-300 max-w-sm mx-auto leading-relaxed mt-1">
              {isRejected
                ? 'Your dealership registration could not be verified by AutoGroup administration.'
                : 'Your dealership account has been temporarily suspended from bidding on group tenders.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-0 text-left">
            {/* Rejection Details Box */}
            {isRejected && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-400/25 space-y-2">
                <span className="text-xs uppercase tracking-wider font-bold text-rose-200 block">
                  Rejection Reason:
                </span>
                <p className="text-xs text-rose-200 leading-relaxed font-medium">
                  {dealership?.rejection_reason || 'Documentation did not meet verification standards or dealership credentials could not be corroborated.'}
                </p>
              </div>
            )}

            {/* Suspended Details Box */}
            {isSuspended && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/25 space-y-2">
                <span className="text-xs uppercase tracking-wider font-bold text-amber-200 block">
                  Suspension Notice:
                </span>
                <p className="text-xs text-amber-200/85 leading-relaxed font-medium">
                  {dealership?.suspension_reason ||
                    'Access to live buyer groups and quotation submission is temporarily paused pending administrative review.'}
                </p>
              </div>
            )}

            {/* Dealership Details */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Showroom Name:</span>
                <span className="font-semibold text-white">{dealership?.name || 'Your Dealership'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">GSTIN:</span>
                <span className="font-mono font-semibold text-white">{dealership?.gst_number || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Official Contact:</span>
                <span className="text-white">{dealership?.contact_email || user?.email}</span>
              </div>
            </div>

            <div className="p-3 bg-white/[0.03] rounded-xl border border-white/[0.08] text-xs text-slate-300 flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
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
