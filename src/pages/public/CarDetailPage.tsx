import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button, Badge, Select, useToast } from '@/components/ui';
import { CarIllustration } from '@/components/feature/CarIllustration';
import { fetchModelById, fetchDistricts } from '@/lib/catalogService';
import { addToWishlist } from '@/lib/groupService';
import { supabase } from '@/lib/supabase';
import { Model, Variant, District } from '@/types';
import { formatINR } from '@/lib/formatters';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  ArrowRight,
  Users,
  CheckCircle,
  ShieldCheck,
  PlusCircle,
  Bookmark,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function CarDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [model, setModel] = useState<(Model & { variants: Variant[] }) | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [groupCountsByVariant, setGroupCountsByVariant] = useState<Map<string, number>>(new Map());
  const [savingWishlistId, setSavingWishlistId] = useState<string | null>(null);
  const userChangedDistrictRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    Promise.all([
      id ? fetchModelById(id) : Promise.resolve(null),
      fetchDistricts(),
    ])
      .then(([m, dList]) => {
        if (cancelled) return;
        setModel(m);
        if (m && m.variants.length > 0) {
          setSelectedVariantId(m.variants[0].id);
        }
        setDistricts(dList);
        if (dList.length > 0 && !userChangedDistrictRef.current) {
          setSelectedDistrictId(profile?.district_id || dList[0].id);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load car details.');
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, profile?.district_id]);

  useEffect(() => {
    if (!model || !selectedDistrictId || model.variants.length === 0) {
      setGroupCountsByVariant(new Map());
      return;
    }
    const variantIds = model.variants.map((v) => v.id);
    supabase
      .from('groups')
      .select('id, variant_id')
      .eq('district_id', selectedDistrictId)
      .in('variant_id', variantIds)
      .in('status', ['FORMING', 'OPEN_FOR_QUOTES', 'OFFERS_RECEIVED'])
      .then(({ data }) => {
        const counts = new Map<string, number>();
        for (const row of (data || []) as { variant_id: string }[]) {
          counts.set(row.variant_id, (counts.get(row.variant_id) || 0) + 1);
        }
        setGroupCountsByVariant(counts);
      });
  }, [model, selectedDistrictId]);

  const selectedDistrict =
    districts.find((d) => d.id === selectedDistrictId) || districts[0] || { id: '', name: 'Selected District', state: '' };

  const activeVariant =
    model?.variants.find((v) => v.id === selectedVariantId) || model?.variants[0] || null;

  const handleActionRequiringAuth = (targetPath: string) => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(targetPath)}`);
      return;
    }
    if (profile && profile.role !== 'buyer') {
      toast({
        type: 'info',
        title: 'Buyer Account Required',
        message: `Signed in as ${profile.role}. Group creation and wishlist actions are only available to buyer accounts.`,
      });
      return;
    }
    navigate(targetPath);
  };

  const handleWishlistClick = async (variantId: string) => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/buyer/wishlist?addVariant=${variantId}`)}`);
      return;
    }
    if (profile && profile.role !== 'buyer') {
      toast({
        type: 'info',
        title: 'Buyer Account Required',
        message: 'Only buyer accounts can save variants to a wishlist.',
      });
      return;
    }
    setSavingWishlistId(variantId);
    const res = await addToWishlist(variantId, user.id);
    setSavingWishlistId(null);
    if (!res.success) {
      toast({ type: 'error', title: 'Wishlist Error', message: res.error || 'Could not update wishlist.' });
    } else {
      toast({
        type: 'success',
        title: res.alreadySaved ? 'Already in Wishlist' : 'Saved to Wishlist',
        message: res.alreadySaved
          ? 'This car variant is already saved in your wishlist.'
          : 'Variant added to your wishlist.',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-[#101820]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-[#101820] animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-[#101820]">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 py-16 text-center">
          <h2 className="text-xl font-normal text-[#101820]">Car Model Not Found</h2>
          <p className="text-sm text-[#53565A] mt-2">{error || 'The requested car model could not be found.'}</p>
          <Link to="/" className="mt-4 inline-block">
            <Button variant="primary">Return to Catalog</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101820]">
      <Navbar />

      {/* Polestar-style Sticky Secondary Sub-Bar */}
      <div className="sticky top-[72px] z-30 bg-white/95 backdrop-blur-sm border-b border-[#D9D9D6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              to="/#cars"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#53565A] hover:text-[#101820] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Catalog</span>
            </Link>
            <span className="text-[#D9D9D6]" aria-hidden="true">|</span>
            <div className="text-sm font-medium text-[#101820] truncate">
              {model.manufacturer?.name} {model.name}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                activeVariant && handleWishlistClick(activeVariant.id)
              }
              disabled={!activeVariant}
              isLoading={Boolean(activeVariant && savingWishlistId === activeVariant.id)}
              className="hidden sm:inline-flex"
            >
              Save Wishlist
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                handleActionRequiringAuth(
                  `/buyer/groups/create?modelId=${model.id}&districtId=${selectedDistrictId}`
                )
              }
              rightIcon={<ArrowRight className="w-3.5 h-3.5 text-[#F06E00]" />}
            >
              Start Group
            </Button>
          </div>
        </div>
      </div>

      <main className="flex-1 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Split-Screen Configurator Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start mb-16">
            {/* Left: Sticky Studio Vehicle Stage + Spec Strip */}
            <div className="lg:col-span-7 lg:sticky lg:top-36 space-y-6">
              <div className="border border-[#D9D9D6] bg-[#F2F1F1]">
                <CarIllustration
                  bodyType={model.body_type}
                  imageUrl={model.image_url}
                  modelName={model.name}
                  alt={model.name}
                  className="h-72 sm:h-[430px]"
                />
              </div>

              {/* 4-Column Polestar Baseline Technical Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#D9D9D6] divide-y sm:divide-y-0 sm:divide-x divide-[#D9D9D6]">
                <div className="p-4">
                  <div className="text-[11px] uppercase tracking-[0.06em] text-[#75787B]">
                    Starting Price
                  </div>
                  <div className="text-sm font-medium text-[#101820] tabular-nums mt-1">
                    {formatINR(model.starting_price)}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] uppercase tracking-[0.06em] text-[#75787B]">
                    Body Type
                  </div>
                  <div className="text-sm font-medium text-[#101820] mt-1">{model.body_type}</div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] uppercase tracking-[0.06em] text-[#75787B]">
                    Powertrains
                  </div>
                  <div className="text-sm font-medium text-[#101820] mt-1">
                    {model.fuel_types.join(', ')}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-[11px] uppercase tracking-[0.06em] text-[#75787B]">
                    District
                  </div>
                  <div className="text-sm font-medium text-[#101820] truncate mt-1">
                    {selectedDistrict.name}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Configurator Header, District & Interactive Variant Cards */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="brand" size="sm">{model.manufacturer?.name}</Badge>
                  <Badge variant="outline" size="sm">{model.body_type}</Badge>
                </div>

                <h1 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[#101820]">
                  {model.name}
                </h1>

                <p className="mt-2.5 text-sm text-[#53565A] leading-relaxed">
                  Select a variant and district below to inspect active buyer groups or launch a new buying group for competitive dealer quotations.
                </p>
              </div>

              {/* District Selector Box */}
              <div className="p-5 bg-[#F2F1F1] border border-[#D9D9D6] space-y-4">
                <Select
                  label="Select District for Buying Groups"
                  value={selectedDistrictId}
                  onChange={(e) => {
                    userChangedDistrictRef.current = true;
                    setSelectedDistrictId(e.target.value);
                  }}
                  options={districts.map((d) => ({
                    value: d.id,
                    label: `${d.name} (${d.state})`,
                  }))}
                />
                <Button
                  variant="primary"
                  className="w-full justify-between"
                  onClick={() =>
                    handleActionRequiringAuth(
                      `/buyer/groups/create?modelId=${model.id}&districtId=${selectedDistrictId}`
                    )
                  }
                  leftIcon={<PlusCircle className="w-4 h-4" />}
                  rightIcon={<ArrowRight className="w-4 h-4 text-[#F06E00]" />}
                >
                  Create New Group in {selectedDistrict.name}
                </Button>
              </div>

              {/* Configurator Variant Selector List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-medium uppercase tracking-[0.06em] text-[#53565A]">
                    Select Variant Configuration ({model.variants.length})
                  </h2>
                </div>

                {model.variants.map((v) => {
                  const isSelected = activeVariant?.id === v.id;
                  const activeGrpCount = groupCountsByVariant.get(v.id) || 0;
                  const crossDistrictLocked = Boolean(
                    profile?.role === 'buyer' &&
                      profile.district_id &&
                      profile.district_id !== selectedDistrictId
                  );

                  return (
                    <div
                      key={v.id}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={cn(
                        'p-5 bg-white transition-colors cursor-pointer space-y-3.5',
                        isSelected
                          ? 'border-2 border-[#F06E00]'
                          : 'border border-[#D9D9D6] hover:border-[#53565A]'
                      )}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <h3 className="text-base font-medium text-[#101820] tracking-[-0.01em]">
                            {v.name}
                          </h3>
                          <div className="text-xs text-[#53565A]">
                            {v.transmission} · {v.fuel_type}
                            {v.engine_cc ? ` · ${v.engine_cc} cc` : ''}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-medium text-[#101820] tabular-nums">
                            {formatINR(v.ex_showroom_price)}
                          </div>
                          <div className="text-[10px] text-[#75787B]">Ex-Showroom</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {v.features.map((feat) => (
                          <span
                            key={feat}
                            className="inline-flex items-center gap-1 text-[11px] text-[#53565A] bg-[#F2F1F1] border border-[#D9D9D6] px-2 py-0.5"
                          >
                            <CheckCircle className="w-3 h-3 text-[#101820]" />
                            {feat}
                          </span>
                        ))}
                      </div>

                      <div className="pt-3 border-t border-[#D9D9D6] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-1.5 text-xs text-[#53565A]">
                          <Users className="w-3.5 h-3.5 text-[#F06E00]" />
                          <span className="font-medium text-[#101820]">
                            {crossDistrictLocked
                              ? 'Home District Only'
                              : activeGrpCount > 0
                              ? `${activeGrpCount} Active Group${activeGrpCount > 1 ? 's' : ''}`
                              : 'No Active Group Yet'}
                          </span>
                          <span className="text-[#75787B]">· {selectedDistrict.name}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            isLoading={savingWishlistId === v.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleWishlistClick(v.id);
                            }}
                            leftIcon={<Bookmark className="w-3.5 h-3.5" />}
                            title="Save to Wishlist"
                          >
                            Wishlist
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleActionRequiringAuth(
                                `/buyer/groups/find?variantId=${v.id}&districtId=${selectedDistrictId}`
                              );
                            }}
                            rightIcon={<ExternalLink className="w-3.5 h-3.5 text-[#F06E00]" />}
                          >
                            Find or Join Group
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CONSUMER PROTECTION BANNER */}
          <div className="p-6 bg-[#F2F1F1] border border-[#D9D9D6] flex flex-col sm:flex-row items-center gap-4">
            <div className="w-11 h-11 bg-white border border-[#D9D9D6] text-[#F06E00] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h4 className="text-sm font-medium text-[#101820]">
                Transparent On-Road Pricing &amp; Zero Fake Discount Claims
              </h4>
              <p className="text-xs text-[#53565A] mt-0.5 leading-relaxed">
                AutoGroup never shows artificial inflated MSRPs or misleading savings percentages. All quotes come from authorized dealerships with complete breakdowns for insurance, road tax, and accessories.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
