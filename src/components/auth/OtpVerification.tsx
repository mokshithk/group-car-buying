import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useUISurface } from '@/context/SurfaceContext';
import { cn } from '@/lib/utils';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { Mail, ArrowRight, RefreshCw, ArrowLeft, ShieldCheck, AlertCircle, KeyRound, Sparkles } from 'lucide-react';

interface OtpVerificationProps {
  email: string;
  type: 'signup' | 'recovery' | 'email';
  provider?: 'portal_fallback' | 'supabase_otp';
  allowCreateUser?: boolean;
  title?: string;
  description?: string;
  initialDevOtp?: string;
  smtpError?: string;
  initialChallengeToken?: string;
  otpAlreadyDispatched?: boolean;
  enableSupabaseLinkAutoDetect?: boolean;
  onSuccess: (verificationToken?: string) => void | Promise<void>;
  onChangeEmail?: () => void;
}

export function OtpVerification({
  email,
  type,
  provider = 'portal_fallback',
  allowCreateUser = true,
  title,
  description,
  initialDevOtp,
  smtpError: initialSmtpError,
  initialChallengeToken,
  otpAlreadyDispatched = false,
  enableSupabaseLinkAutoDetect = false,
  onSuccess,
  onChangeEmail,
}: OtpVerificationProps) {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [resendNotice, setResendNotice] = useState('');
  const [devCode, setDevCode] = useState<string | null>(initialDevOtp || null);
  const [smtpErr, setSmtpErr] = useState<string | null>(initialSmtpError || null);
  const [challengeToken, setChallengeToken] = useState<string>(initialChallengeToken || '');
  const [isSmtpConfigured, setIsSmtpConfigured] = useState<boolean | null>(null);
  const hasDispatchedRef = useRef(otpAlreadyDispatched);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // 1. Auto-focus first input on mount
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // 2. Sync props if updated
  useEffect(() => {
    if (initialDevOtp) setDevCode(initialDevOtp);
    if (initialSmtpError) setSmtpErr(initialSmtpError);
    if (initialChallengeToken) setChallengeToken(initialChallengeToken);
  }, [initialDevOtp, initialSmtpError, initialChallengeToken]);

  // 3. Query SMTP status and dispatch initial OTP ONLY if parent didn't already dispatch it
  useEffect(() => {
    if (provider === 'supabase_otp') {
      if (!hasDispatchedRef.current && email) {
        hasDispatchedRef.current = true;
        supabase.auth
          .signInWithOtp({
            email,
            options: { shouldCreateUser: allowCreateUser },
          })
          .then(({ error: otpErr }) => {
            if (otpErr) {
              setError(otpErr.message);
            } else {
              setResendNotice(`A 6-digit verification code has been sent to ${email}.`);
            }
          });
      }
      return;
    }

    fetch('/api/auth/smtp-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setIsSmtpConfigured(Boolean(data.configured));
      })
      .catch(() => {});

    if (!hasDispatchedRef.current && email) {
      hasDispatchedRef.current = true;
      fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, type }),
      })
        .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => null) }))
        .then(({ ok, data }) => {
          if (!ok || !data?.success) {
            setError(data?.error || 'Unable to send verification code. Please check email server settings.');
            return;
          }
          if (data.challengeToken) setChallengeToken(data.challengeToken);
          if (data.devOtp) setDevCode(data.devOtp);
          if (data.smtpError) setSmtpErr(data.smtpError);
          if (data.channel === 'smtp') {
            setDevCode(null);
            setSmtpErr(null);
            setIsSmtpConfigured(true);
          }
        })
        .catch(() => {
          setError('Unable to reach OTP email service.');
        });
    }
  }, [email, type, provider, allowCreateUser]);

  // 4. 60-second cooldown countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // 5. Optional Supabase email link confirmation detector (disabled during local OTP flow)
  useEffect(() => {
    if (!enableSupabaseLinkAutoDetect) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user && (session.user as any).email_confirmed_at) {
        await onSuccess();
      }
    });
    return () => subscription.unsubscribe();
  }, [enableSupabaseLinkAutoDetect, onSuccess]);

  // Handle individual digit change
  const handleChange = (index: number, value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    const digit = cleaned.slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits are filled
    if (next.every((d) => d.length === 1)) {
      handleVerify(undefined, next.join(''));
    }
  };

  // Handle backspace navigation
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste support (splits 6 digits across all boxes & auto-submits)
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) return;

    const next = [...digits];
    for (let i = 0; i < 6; i++) {
      next[i] = pasteData[i] || '';
    }
    setDigits(next);

    if (pasteData.length === 6) {
      handleVerify(undefined, pasteData);
    } else {
      const targetIndex = Math.min(pasteData.length, 5);
      inputRefs.current[targetIndex]?.focus();
    }
  };

  // Verify OTP submission
  const handleVerify = async (e?: React.FormEvent, codeOverride?: string) => {
    if (e) e.preventDefault();
    const token = codeOverride || digits.join('');
    if (token.length < 6) {
      setError('Please enter all 6 digits of the code.');
      return;
    }

    setError('');
    setIsVerifying(true);

    try {
      let handledByPortal = false;
      if (provider !== 'supabase_otp') {
        // 1. Verify against SMTP OTP server (/api/auth/verify-otp)
        const portalRes = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code: token, type, challengeToken }),
        });

        if (portalRes.status === 404) {
          setError('OTP verification service (/api/auth/verify-otp) is unavailable on this deployment.');
          return;
        }

        handledByPortal = true;
        const portalData = await portalRes.json().catch(() => null);
        if (portalData?.nextChallengeToken) {
          setChallengeToken(portalData.nextChallengeToken);
        }
        if (portalRes.ok && portalData?.success) {
          await onSuccess(portalData.verificationToken);
          return;
        }
        setError(portalData?.error || 'Incorrect verification code. Please try again.');
        return;
      }

      if (!handledByPortal) {
        // 2. Supabase Auth verifyOtp
        const { error: verifyErr } = await supabase.auth.verifyOtp({
          email,
          token,
          type: provider === 'supabase_otp' ? 'email' : type,
        });

        if (verifyErr) {
          let friendlyMsg = verifyErr.message;
          if (friendlyMsg.toLowerCase().includes('expired')) {
            friendlyMsg = 'This verification code has expired. Please click "Resend Code" for a new one.';
          } else if (friendlyMsg.toLowerCase().includes('invalid')) {
            friendlyMsg = 'Invalid verification code. Please check your email inbox and enter the 6-digit code.';
          } else if (friendlyMsg.toLowerCase().includes('rate limit')) {
            friendlyMsg = 'Too many attempts. Please wait a few moments before trying again.';
          }
          setError(friendlyMsg);
          return;
        }

        await onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification failed.';
      setError(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  // Resend OTP with cooldown
  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;

    setError('');
    setIsResending(true);
    setResendNotice('');

    try {
      if (provider === 'supabase_otp') {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: allowCreateUser },
        });
        if (otpErr) throw otpErr;
        setResendNotice('A fresh 6-digit verification code has been sent to your email.');
      } else {
        const res = await fetch('/api/auth/send-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, type }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || 'Failed to resend verification code.');
        }
        if (data.challengeToken) {
          setChallengeToken(data.challengeToken);
        }

        if (data.channel === 'smtp') {
          setDevCode(null);
          setSmtpErr(null);
          setIsSmtpConfigured(true);
          setResendNotice('A fresh 6-digit verification code has been sent to your email.');
        } else if (data.devOtp) {
          setDevCode(data.devOtp);
          setSmtpErr(data.smtpError || null);
          setResendNotice('Fresh verification code generated.');
        }
      }

      setResendCooldown(60);
      setDigits(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to resend code.';
      setError(msg);
    } finally {
      setIsResending(false);
    }
  };

  const isStudio = useUISurface() === 'studio';
  const isComplete = digits.every((d) => d.length === 1);

  return (
    <Card className={cn('max-w-md mx-auto', !isStudio && 'shadow-elevated border-slate-200/80')}>
      <CardHeader className="text-center pb-2">
        <div
          className={cn(
            'w-12 h-12 border flex items-center justify-center mx-auto mb-3',
            isStudio
              ? 'bg-[#F2F1F1] border-[#D9D9D6] text-[#101820]'
              : 'rounded-2xl bg-brand-50 border-brand-200 text-brand-600'
          )}
        >
          <Mail className="w-6 h-6" />
        </div>
        <CardTitle className={cn('text-xl', isStudio ? 'text-[#101820] font-normal' : 'text-slate-900')}>
          {title || 'Verify Your Email'}
        </CardTitle>
        <CardDescription
          className={cn(
            'text-xs max-w-sm mx-auto leading-relaxed mt-1',
            isStudio ? 'text-[#53565A]' : 'text-slate-600'
          )}
        >
          {description || (
            <>
              Enter the 6-digit verification code for{' '}
              <strong className={isStudio ? 'text-[#101820] font-medium' : 'text-slate-900'}>{email}</strong>.
              {onChangeEmail && (
                <button
                  type="button"
                  onClick={onChangeEmail}
                  className={cn(
                    'block mx-auto mt-1 font-medium underline text-[11px]',
                    isStudio ? 'text-[#101820] hover:text-[#F06E00]' : 'text-brand-600 hover:text-brand-700'
                  )}
                >
                  Change email address
                </button>
              )}
            </>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-3">
        {/* Status Banner: Real SMTP vs Missing/Failed Credentials */}
        {devCode && (
          <div
            className={cn(
              'p-3 border text-xs space-y-2',
              isStudio
                ? 'bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]'
                : 'rounded-xl bg-amber-50 border-amber-200 text-amber-900 shadow-subtle'
            )}
          >
            <div className={cn('text-[11px] leading-snug', isStudio ? 'text-[#9A3412]' : 'text-amber-800')}>
              {smtpErr ? (
                <span>
                  <strong>SMTP delivery failed:</strong> {smtpErr}. Verify{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>SMTP_EMAIL</code> &amp;{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>SMTP_PASSWORD</code> in{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>.env.local</code>.
                </span>
              ) : (
                <span>
                  <strong>Email not sent:</strong> Fill{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>SMTP_EMAIL</code> &amp;{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>SMTP_PASSWORD</code> in{' '}
                  <code className={cn('px-1', isStudio ? 'bg-white border border-[#FDBA74]' : 'rounded bg-amber-100')}>.env.local</code> to receive emails in Gmail.
                </span>
              )}
            </div>
            <div
              className={cn(
                'flex items-center justify-between pt-1.5 border-t',
                isStudio ? 'border-[#FDBA74]' : 'border-amber-200/70'
              )}
            >
              <div className="flex items-center gap-1.5">
                <KeyRound className={cn('w-3.5 h-3.5 shrink-0', isStudio ? 'text-[#F06E00]' : 'text-amber-600')} />
                <span>
                  [Dev OTP] Code:{' '}
                  <strong className={cn('font-mono text-sm tracking-wider font-bold', isStudio ? 'text-[#101820]' : 'text-amber-950')}>
                    {devCode}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const split = devCode.split('');
                  setDigits(split);
                  handleVerify(undefined, devCode);
                }}
                className={cn(
                  'px-2.5 py-1 font-medium text-xs transition-colors flex items-center gap-1',
                  isStudio
                    ? 'bg-[#101820] hover:bg-black text-white'
                    : 'rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-semibold'
                )}
              >
                <Sparkles className="w-3 h-3 text-[#F06E00]" /> Auto-Fill
              </button>
            </div>
          </div>
        )}

        {isSmtpConfigured && !devCode && (
          <div
            className={cn(
              'p-2.5 border text-xs flex items-center gap-2',
              isStudio
                ? 'bg-[#F2F1F1] border-[#D9D9D6] text-[#101820]'
                : 'rounded-lg bg-blue-50 border-blue-200 text-blue-800'
            )}
          >
            <ShieldCheck className={cn('w-4 h-4 shrink-0', isStudio ? 'text-[#F06E00]' : 'text-blue-600')} />
            <span>6-digit OTP email sent via Gmail SMTP</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className={cn(
              'p-3 border text-xs font-medium flex items-start gap-2',
              isStudio
                ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                : 'rounded-xl bg-rose-50 border-rose-200 text-rose-700'
            )}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {resendNotice && (
          <div
            className={cn(
              'p-3 border text-xs font-medium flex items-center gap-2',
              isStudio
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : 'rounded-xl bg-emerald-50 border-emerald-200 text-emerald-800'
            )}
          >
            <ShieldCheck className={cn('w-4 h-4 shrink-0', isStudio ? 'text-[#047857]' : 'text-emerald-600')} />
            <span>{resendNotice}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-6">
          {/* 6 Digit Input Boxes */}
          <div className="flex justify-between items-center gap-2">
            {digits.map((digit, i) => (
              <input
                key={i}
                ref={(el) => (inputRefs.current[i] = el)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                autoComplete="one-time-code"
                aria-label={`Digit ${i + 1}`}
                className={cn(
                  'w-12 h-14 text-center text-2xl font-medium font-mono border focus:outline-none transition-colors',
                  isStudio
                    ? 'text-[#101820] bg-white border-[#D9D9D6] focus:border-[#F06E00] focus:ring-1 focus:ring-[#F06E00]'
                    : 'rounded-xl font-bold text-slate-900 bg-white border-slate-300 focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20 shadow-subtle'
                )}
              />
            ))}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full justify-between"
            isLoading={isVerifying}
            disabled={!isComplete || isVerifying}
            rightIcon={<ArrowRight className={cn('w-4 h-4', isStudio && 'text-[#F06E00]')} />}
          >
            Verify &amp; Continue
          </Button>
        </form>

        {/* Resend Cooldown and Change Email Actions */}
        <div
          className={cn(
            'space-y-3 pt-3 border-t text-center text-xs',
            isStudio ? 'border-[#D9D9D6]' : 'border-slate-100'
          )}
        >
          <div className={cn('flex items-center justify-center gap-1.5', isStudio ? 'text-[#53565A]' : 'text-slate-500')}>
            <span>Didn&apos;t receive the code?</span>
            {resendCooldown > 0 ? (
              <span className={cn('font-medium', isStudio ? 'text-[#101820]' : 'text-slate-700 font-semibold')}>
                Resend in {resendCooldown}s
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className={cn(
                  'font-medium inline-flex items-center gap-1',
                  isStudio ? 'text-[#101820] hover:text-[#F06E00] underline underline-offset-4' : 'font-semibold text-brand-600 hover:text-brand-700'
                )}
              >
                <RefreshCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
                Resend Code
              </button>
            )}
          </div>

          {onChangeEmail && (
            <div>
              <button
                type="button"
                onClick={onChangeEmail}
                className={cn(
                  'font-medium inline-flex items-center gap-1',
                  isStudio ? 'text-[#53565A] hover:text-[#101820]' : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Change Email Address
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
