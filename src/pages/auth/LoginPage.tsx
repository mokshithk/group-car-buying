import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button, Input, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { Car, Lock, Mail, ArrowRight } from 'lucide-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await login(email.trim(), password);

      if (res.success) {
        if (res.role === 'admin' || res.role === 'super_admin') {
          if (res.mustChangePassword) {
            navigate('/admin/set-password', { replace: true });
          } else if (redirectUrl && redirectUrl.startsWith('/admin')) {
            navigate(redirectUrl, { replace: true });
          } else {
            navigate('/admin/dashboard', { replace: true });
          }
        } else if (res.role === 'dealer') {
          const dStatus = res.dealershipStatus;
          if (dStatus === 'REJECTED' || dStatus === 'SUSPENDED') {
            navigate('/dealer/status', { replace: true });
          } else if (dStatus === 'PENDING') {
            navigate('/dealer/pending', { replace: true });
          } else {
            // VERIFIED dealer
            if (
              redirectUrl &&
              redirectUrl.startsWith('/dealer') &&
              !redirectUrl.includes('pending') &&
              !redirectUrl.includes('status')
            ) {
              navigate(redirectUrl, { replace: true });
            } else {
              navigate('/dealer/dashboard', { replace: true });
            }
          }
        } else if (res.role === 'buyer') {
          if (redirectUrl && redirectUrl.startsWith('/buyer')) {
            navigate(redirectUrl, { replace: true });
          } else {
            navigate('/buyer/dashboard', { replace: true });
          }
        } else {
          navigate('/', { replace: true });
        }
      } else {
        if (res.isUnconfirmedEmail) {
          navigate(`/register/verify-otp?email=${encodeURIComponent(email.trim())}&type=signup`, { replace: true });
          return;
        }
        setError(res.error || 'Invalid credentials');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#05070b] text-slate-100 px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08)_0%,transparent_55%)]"
      />
      <div className="w-full max-w-md relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
              <Car className="w-5 h-5" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">
              Auto<span className="text-sky-400">Group</span>
            </span>
          </Link>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">Welcome Back</h2>
          <p className="mt-1 text-sm text-slate-400">Sign in to your buyer or dealer account</p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">Account Login</CardTitle>
            <CardDescription>Enter your email address and password to access your dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-400/25 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="name@domain.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
              />

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Password</span>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <Input
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-semibold mt-2"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign In
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-white/[0.08] text-center">
              <p className="text-xs text-slate-400">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="font-semibold text-white hover:text-sky-300 transition-colors">
                  Create an account
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
