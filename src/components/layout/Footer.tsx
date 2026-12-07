import { useState } from 'react';
import { Car, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Modal, Button } from '@/components/ui';

type PolicyKey = 'price-lock' | 'refund' | 'conduct' | 'privacy';

const POLICY_DOCS: Record<PolicyKey, { title: string; body: string }> = {
  'price-lock': {
    title: 'Price Lock Guarantee Terms',
    body: 'When a buyer pays the platform booking deposit and fee against an active, complete showroom quotation, the full itemized on-road price breakdown (ex-showroom, insurance, RTO/registration, discounts, and accessories) is recorded as an immutable price snapshot and honored until vehicle delivery.',
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    body: 'Buyer-initiated cancellations retain the configured dealership retention percentage (default 5%) from the booking deposit and do not refund the platform convenience fee. Dealership-fault cancellations issue a 100% deposit refund plus platform fee refund (when enabled by platform policy), leaving 0% retained by the showroom.',
  },
  conduct: {
    title: 'Dealer Code of Conduct',
    body: 'Only KYC/GST-verified OEM dealerships may submit quotations. Dealers must include both insurance and registration charges for complete offers, honor all price-locked snapshots, and refrain from hidden charges. Violations trigger administrative warnings or dealership suspension.',
  },
  privacy: {
    title: 'Privacy & Contact Redaction Policy',
    body: 'Fellow buying group members only see redacted display names (e.g., Rahul S.). Buyer phone numbers and email addresses are never exposed to other buyers and are shared with a specific verified dealership only when you explicitly click "I\'m Interested" or "Book Now".',
  },
};

export function Footer() {
  const [activePolicy, setActivePolicy] = useState<PolicyKey | null>(null);

  return (
    <footer className="border-t border-[#D9D9D6] bg-[#ECECE7] pt-14 pb-16 text-[#53565A] print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12">
          {/* Brand & Purpose */}
          <div className="md:col-span-2 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-8 h-8 bg-[#101820] flex items-center justify-center text-white">
                <Car className="w-4 h-4" />
              </div>
              <span className="text-[17px] font-medium tracking-[-0.03em] text-[#101820]">
                AutoGroup
              </span>
            </Link>
            <p className="text-sm text-[#53565A] max-w-md leading-relaxed">
              AutoGroup empowers car buyers in the same district wanting the same car variant to pool collective purchasing interest. Authorized local dealerships compete with transparent on-road quotations.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-normal text-[#101820] bg-white px-3.5 py-2 border border-[#D9D9D6]">
              <ShieldCheck className="w-4 h-4 text-[#F06E00] shrink-0" />
              <span>Transparent Price Locks &amp; Verified Dealerships</span>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B] mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#101820]">
              <li>
                <Link to="/#cars" className="hover:text-[#F06E00] transition-colors">
                  Browse Car Variants
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="hover:text-[#F06E00] transition-colors">
                  How Group Buying Works
                </Link>
              </li>
              <li>
                <Link to="/register/buyer" className="hover:text-[#F06E00] transition-colors">
                  Start or Join a Group
                </Link>
              </li>
              <li>
                <Link to="/register/dealer" className="hover:text-[#F06E00] transition-colors">
                  Dealership Enrollment
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Governance */}
          <div>
            <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B] mb-4">
              Governance
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#101820]">
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('price-lock')}
                  className="hover:text-[#F06E00] transition-colors text-left"
                >
                  Price Lock Guarantee Terms
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('refund')}
                  className="hover:text-[#F06E00] transition-colors text-left"
                >
                  Refund &amp; Cancellation Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('conduct')}
                  className="hover:text-[#F06E00] transition-colors text-left"
                >
                  Dealer Code of Conduct
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePolicy('privacy')}
                  className="hover:text-[#F06E00] transition-colors text-left"
                >
                  Privacy &amp; Contact Redaction
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Mandatory Regulatory Disclaimers (Section 1) */}
        <div className="pt-8 border-t border-[#D9D9D6] text-xs text-[#53565A] space-y-3">
          <div className="p-4 bg-white border border-[#D9D9D6] leading-relaxed">
            <strong className="text-[#101820] font-medium">Mandatory Consumer Notice:</strong> AutoGroup is a neutral buyer aggregation and quotation comparison platform. <strong className="text-[#101820] font-medium">AutoGroup does NOT sell automobiles and does NOT guarantee specific discounts.</strong> All quotations, price snapshots, vehicle deliveries, and statutory warranties are issued directly by verified authorized third-party automobile dealerships. Final on-road prices are determined through competitive dealer quotations and locked upon verified booking.
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-[11px] text-[#75787B]">
            <div>© {new Date().getFullYear()} AutoGroup Platform. All rights reserved.</div>
            <div className="flex gap-4">
              <span>Zero Misleading Savings Policy</span>
              <span>•</span>
              <span>Verified OEM Dealerships Only</span>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(activePolicy)}
        onClose={() => setActivePolicy(null)}
        title={activePolicy ? POLICY_DOCS[activePolicy].title : ''}
        footer={
          <Button variant="primary" size="sm" onClick={() => setActivePolicy(null)}>
            Close
          </Button>
        }
      >
        <p className="text-sm text-[#53565A] leading-relaxed">
          {activePolicy ? POLICY_DOCS[activePolicy].body : ''}
        </p>
      </Modal>
    </footer>
  );
}
