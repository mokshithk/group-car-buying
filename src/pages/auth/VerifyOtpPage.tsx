import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { OtpVerification } from '@/components/auth/OtpVerification';
import { useAuth } from '@/context/AuthContext';
import { Car } from 'lucide-react';

export function VerifyOtpPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshProfile, profile, dealership } = useAuth();

  const emailParam = searchParams.get('email') || '';
  const typeParam = (searchParams.get('type') as 'signup' | 'recovery') || 'signup';
  const [email] = useState(emailParam);

  const handleSuccess = async () => {
    const res = await refreshProfile();
    const currentRole = res?.profile?.role || profile?.role;
    if (currentRole === 'admin' || currentRole === 'super_admin') {
      navigate(res?.profile?.must_change_password ? '/admin/set-password' : '/admin/dashboard', { replace: true });
    } else if (currentRole === 'dealer') {
      const dStatus = res?.dealership?.status || dealership?.status;
      if (dStatus === 'REJECTED' || dStatus === 'SUSPENDED') {
        navigate('/dealer/status', { replace: true });
      } else if (dStatus === 'PENDING') {
        navigate('/dealer/pending', { replace: true });
      } else {
        navigate('/dealer/dashboard', { replace: true });
      }
    } else {
      navigate('/buyer/dashboard', { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#05070b] text-slate-100 px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08)_0%,transparent_55%)]"
      />
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
              <Car className="w-5 h-5" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">
              Auto<span className="text-sky-400">Group</span>
            </span>
          </Link>
        </div>

        {!email ? (
          <div className="bg-[#0b1018] rounded-2xl border border-white/[0.08] p-6 text-center space-y-3 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
            <h2 className="text-base font-bold text-white">No Email Specified</h2>
            <p className="text-xs text-slate-400">
              Please sign in or start registration so we know which email address to verify.
            </p>
            <div className="flex justify-center gap-4 pt-2">
              <Link to="/login" className="text-xs font-semibold text-sky-400 hover:underline">
                Back to Sign In
              </Link>
              <Link to="/register" className="text-xs font-semibold text-slate-200 hover:underline">
                Create Account
              </Link>
            </div>
          </div>
        ) : (
          <OtpVerification
            email={email}
            type={typeParam}
            provider="supabase_otp"
            allowCreateUser={false}
            title="Enter 6-Digit Verification Code"
            description={`Enter the 6-digit email verification code sent to ${email} to activate your account.`}
            onSuccess={handleSuccess}
            onChangeEmail={() => navigate('/login')}
          />
        )}
      </div>
    </div>
  );
}
