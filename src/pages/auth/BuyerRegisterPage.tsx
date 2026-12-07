import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button, Input, Select, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui';
import { OtpVerification } from '@/components/auth/OtpVerification';
import { fetchDistricts } from '@/lib/catalogService';
import { District } from '@/types';
import { Car, Lock, Mail, User, Phone, MapPin, ArrowRight } from 'lucide-react';

export function BuyerRegisterPage() {
  const [districts, setDistricts] = useState<District[]>([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [password, setPassword] = useState('');
  const [consentShareDetails, setConsentShareDetails] = useState(false);
  const [error, setError] = useState('');
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showOtp, setShowOtp] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [smtpError, setSmtpError] = useState('');
  const [challengeToken, setChallengeToken] = useState('');

  useEffect(() => {
    fetchDistricts().then((dList) => {
      setDistricts(dList);
      if (dList.length > 0) {
        setDistrictId((prev) => prev || dList[0].id);
      }
    }).catch(console.error);
  }, []);

  const { requestSignupOtp, registerBuyer, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlreadyRegistered(false);
    if (!consentShareDetails) {
      setError('You must consent to sharing contact details with quoting dealerships upon expressing interest or booking.');
      return;
    }
    if (!/^[+\d\s-]{10,16}$/.test(phone.trim())) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setError('');
    setIsLoading(true);
    try {
      const otpRes = await requestSignupOtp(email.trim(), fullName.trim());
      if (otpRes.success) {
        setDevOtp(otpRes.devOtp || '');
        setSmtpError(otpRes.smtpError || '');
        setChallengeToken(otpRes.challengeToken || '');
        setShowOtp(true);
      } else {
        setAlreadyRegistered(Boolean(otpRes.alreadyRegistered));
        setError(otpRes.error || 'Unable to start verification.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start verification.');
    } finally {
      setIsLoading(false);
    }
  };

  if (showOtp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F2F1F1] text-[#101820] px-4 py-12">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-9 h-9 bg-[#101820] flex items-center justify-center text-white">
                <Car className="w-4 h-4" />
              </div>
              <span className="text-xl font-medium tracking-[-0.03em] text-[#101820]">
                AutoGroup
              </span>
            </Link>
          </div>
          <OtpVerification
            email={email}
            type="signup"
            title="Verify Buyer Account"
            initialDevOtp={devOtp}
            smtpError={smtpError}
            initialChallengeToken={challengeToken}
            otpAlreadyDispatched={true}
            enableSupabaseLinkAutoDetect={false}
            onSuccess={async () => {
              const res = await registerBuyer({
                fullName,
                email,
                phone,
                districtId,
                password,
                consentShareDetails,
              });
              if (!res.success) {
                throw new Error(res.error || 'Registration failed after OTP verification.');
              }
              if (res.requiresEmailConfirmation) {
                navigate(`/register/verify-otp?email=${encodeURIComponent(email.trim())}&type=signup`, { replace: true });
                return;
              }
              await refreshProfile();
              navigate(redirectUrl || '/buyer/dashboard', { replace: true });
            }}
            onChangeEmail={() => setShowOtp(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F2F1F1] text-[#101820] px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Brand header */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="w-9 h-9 bg-[#101820] flex items-center justify-center text-white">
              <Car className="w-4 h-4" />
            </div>
            <span className="text-xl font-medium tracking-[-0.03em] text-[#101820]">
              AutoGroup
            </span>
          </Link>
          <h2 className="mt-5 text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#101820]">
            Create Buyer Account
          </h2>
          <p className="mt-1.5 text-sm text-[#53565A]">
            Form local buying groups to receive competitive quotes in your district
          </p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Buyer Registration</CardTitle>
            <CardDescription>
              District selection determines the local buying groups and dealerships available to you
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div
                role="alert"
                className="mb-4 p-3 border border-[#FECACA] bg-[#FEF2F2] text-xs font-medium text-[#991B1B] space-y-1.5"
              >
                <div>{error}</div>
                {alreadyRegistered && (
                  <div className="flex items-center gap-3 pt-1">
                    <Link to="/login" className="font-medium underline hover:text-[#101820]">
                      Sign In &rarr;
                    </Link>
                    <Link to="/forgot-password" className="font-medium underline hover:text-[#101820]">
                      Reset Password
                    </Link>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="Rahul Sharma"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftIcon={<User className="w-4 h-4" />}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="rahul@gmail.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                />
                <Input
                  label="Mobile Number"
                  type="tel"
                  placeholder="9876543210"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  leftIcon={<Phone className="w-4 h-4" />}
                />
              </div>

              <div className="space-y-1">
                <Select
                  label="Your District (Crucial for Group Matching)"
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  options={[
                    { value: '', label: 'Select your district...' },
                    ...districts.map((d) => ({
                      value: d.id,
                      label: `${d.name} (${d.state})`,
                    })),
                  ]}
                  required
                />
                <p className="text-[11px] text-[#75787B] flex items-center gap-1.5 pt-0.5">
                  <MapPin className="w-3 h-3 text-[#F06E00] shrink-0" />
                  You will only see buying groups and authorized dealer quotes in this district.
                </p>
              </div>

              <div className="space-y-1.5">
                <Input
                  label="Create Password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                />
                {password.length > 0 && (
                  <div className="flex items-center gap-3 text-[11px] pt-1">
                    <span className={password.length >= 8 ? 'text-emerald-700 font-medium' : 'text-[#75787B]'}>
                      {password.length >= 8 ? '✓' : '○'} 8+ characters
                    </span>
                    <span className={/[a-zA-Z]/.test(password) && /[0-9!@#$%^&*]/.test(password) ? 'text-emerald-700 font-medium' : 'text-[#75787B]'}>
                      {/[a-zA-Z]/.test(password) && /[0-9!@#$%^&*]/.test(password) ? '✓' : '○'} Letters & numbers/symbols
                    </span>
                  </div>
                )}
              </div>

              {/* Consent Checkbox */}
              <div className="pt-2">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentShareDetails}
                    onChange={(e) => setConsentShareDetails(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded-none border-[#D9D9D6] bg-white accent-[#101820] focus:ring-[#101820]"
                    required
                  />
                  <span className="text-xs text-[#53565A] leading-relaxed">
                    I consent to AutoGroup sharing my name and contact number with an authorized dealership{' '}
                    <strong className="text-[#101820] font-medium">only when I tap &quot;I&apos;m interested&quot; or &quot;Book now&quot;</strong> on their quote. My contact details will never be public to other group members.
                  </span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full justify-between mt-4"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4 text-[#F06E00]" />}
              >
                Create Buyer Account
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-[#D9D9D6] text-center">
              <p className="text-xs text-[#53565A]">
                Already registered?{' '}
                <Link to="/login" className="font-medium text-[#101820] hover:text-[#F06E00] underline underline-offset-4">
                  Sign In
                </Link>
                {' · '}
                <Link to="/register/dealer" className="font-medium text-[#53565A] hover:text-[#101820]">
                  Register as Dealership
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
