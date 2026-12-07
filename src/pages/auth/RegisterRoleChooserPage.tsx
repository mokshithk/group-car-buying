import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge } from '@/components/ui';
import { Car, ShoppingBag, Building2, ArrowRight, CheckCircle2 } from 'lucide-react';

export function RegisterRoleChooserPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F2F1F1] text-[#101820] px-4 py-12">
      <div className="w-full max-w-3xl">
        {/* Brand Header */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <div className="w-9 h-9 bg-[#101820] flex items-center justify-center text-white">
              <Car className="w-4 h-4" />
            </div>
            <span className="text-xl font-medium tracking-[-0.03em] text-[#101820]">
              AutoGroup
            </span>
          </Link>
          <h2 className="mt-5 text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#101820]">
            Choose Your Account Type
          </h2>
          <p className="mt-2 text-sm text-[#53565A] max-w-md mx-auto">
            Select how you plan to use the AutoGroup platform. Account roles are strictly determined by registration.
          </p>
        </div>

        {/* 2-Option Chooser Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-[#D9D9D6] bg-white divide-y md:divide-y-0 md:divide-x divide-[#D9D9D6]">
          {/* Buyer Option */}
          <Card hoverable className="flex flex-col justify-between border-0 p-2">
            <CardHeader className="pb-4">
              <div className="w-11 h-11 bg-[#F2F1F1] border border-[#D9D9D6] flex items-center justify-center text-[#101820] mb-3">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <Badge variant="brand" className="w-fit mb-2">Car Buyers</Badge>
              <CardTitle className="text-xl">I&apos;m a Buyer</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Join or form local buying groups with other verified buyers in your district. Pool volume on the exact same variant to receive competitive dealership bids.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-5">
              <ul className="text-xs text-[#53565A] space-y-2.5">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#F06E00] shrink-0" />
                  <span>Free to join; zero buying obligation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#F06E00] shrink-0" />
                  <span>Compare authorized showroom quotes side-by-side</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#F06E00] shrink-0" />
                  <span>Lock guaranteed delivery price snapshots</span>
                </li>
              </ul>

              <Link to="/register/buyer" className="block pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full justify-between"
                  rightIcon={<ArrowRight className="w-4 h-4 text-[#F06E00]" />}
                >
                  Register as Buyer
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Dealership Option */}
          <Card hoverable className="flex flex-col justify-between border-0 p-2">
            <CardHeader className="pb-4">
              <div className="w-11 h-11 bg-[#F2F1F1] border border-[#D9D9D6] flex items-center justify-center text-[#101820] mb-3">
                <Building2 className="w-5 h-5" />
              </div>
              <Badge variant="default" className="w-fit mb-2">Showrooms &amp; OEM Dealers</Badge>
              <CardTitle className="text-xl">I&apos;m a Dealership</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Access qualified district-level group purchase tenders. Submit on-road price quotations, receive high-intent buyer leads, and close volume sales.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0 space-y-5">
              <ul className="text-xs text-[#53565A] space-y-2.5">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#101820] shrink-0" />
                  <span>High-intent buyers looking for your brand</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#101820] shrink-0" />
                  <span>Compete with transparent quotation breakdown</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#101820] shrink-0" />
                  <span>Verified dealership status protection</span>
                </li>
              </ul>

              <Link to="/register/dealer" className="block pt-2">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full justify-between"
                  rightIcon={<ArrowRight className="w-4 h-4 text-[#F06E00]" />}
                >
                  Register Dealership
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Footer Link */}
        <div className="mt-8 text-center text-xs text-[#53565A]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#101820] hover:text-[#F06E00] underline underline-offset-4 transition-colors">
            Sign In here
          </Link>
        </div>
      </div>
    </div>
  );
}
