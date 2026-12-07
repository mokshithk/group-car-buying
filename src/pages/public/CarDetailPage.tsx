import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button, Badge, Card, Select, useToast } from '@/components/ui';
import { CarIllustration } from '@/components/feature/CarIllustration';
import { fetchModelById, fetchDistricts } from '@/lib/catalogService';
import { addToWishlist } from '@/lib/groupService';
import { supabase } from '@/lib/supabase';
import { Model, Variant, District } from '@/types';
import { formatINR } from '@/lib/formatters';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, Users, CheckCircle, ShieldCheck, PlusCircle, Bookmark, ExternalLink, Loader2 } from 'lucide-react';

export function CarDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [model, setModel] = useState<(Model & { variants: Variant[] }) | null>(null);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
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
      <div className="min-h-screen flex flex-col bg-[#05070b] text-slate-100">
        <Navbar />
        <main className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !model) {
    return (
      <div className="min-h-screen flex flex-col bg-[#05070b] text-slate-100">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 py-16 text-center">
          <h2 className="text-xl font-bold text-white">Car Model Not Found</h2>
          <p className="text-sm text-slate-400 mt-2">{error || 'The requested car model could not be found.'}</p>
          <Link to="/" className="mt-4 inline-block">
            <Button variant="primary">Return to Catalog</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#05070b] text-slate-100">
      <Navbar />

      <main className="flex-1 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back button */}
          <div className="mb-6">
            <Link
              to="/#cars"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Car Catalog
            </Link>
          </div>

          {/* Model Header & Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-7">
              <CarIllustration
                bodyType={model.body_type}
                imageUrl={model.image_url}
                modelName={model.name}
                alt={model.name}
                className="h-64 sm:h-96"
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Badge variant="brand">{model.manufacturer?.name}</Badge>
                  <Badge variant="default">{model.body_type}</Badge>
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  {model.name}
                </h1>

                <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                  Available in {model.fuel_types.join(', ')} powertrains with {model.variants.length} distinctive variant configurations. Form or join a group in your district to solicit dealer bids.
                </p>

                <div className="mt-6 p-4 rounded-2xl bg-[#0b1018] border border-white/[0.08]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Indicative Base Price
                  </div>
                  <div className="text-2xl font-black text-white tabular-nums mt-0.5">
                    Starting from {formatINR(model.starting_price)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    Indicative ex-showroom. Final on-road prices are itemized and locked upon booking.
                  </div>
                </div>
              </div>

              {/* District Selector & Group Action */}
              <div className="mt-6 p-4 rounded-2xl bg-[#0b1018] border border-white/[0.1] space-y-3.5">
                <Select
                  label="Select District to View Active Groups"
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
                  className="w-full"
                  onClick={() =>
                    handleActionRequiringAuth(
                      `/buyer/groups/create?modelId=${model.id}&districtId=${selectedDistrictId}`
                    )
                  }
                  leftIcon={<PlusCircle className="w-4 h-4" />}
                >
                  Create New Group in {selectedDistrict.name}
                </Button>
              </div>
            </div>
          </div>

          {/* VARIANTS TABLE & ACTIVE GROUPS */}
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white">
                  Variants & Local Buying Groups
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Groups form by <strong className="text-slate-200">exact variant</strong> in{' '}
                  <strong className="text-slate-200">{selectedDistrict.name}</strong>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {model.variants.map((v) => (
                <Card key={v.id} className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    {/* Variant specs */}
                    <div className="space-y-2.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-white">{v.name}</h3>
                        <Badge variant="outline" size="sm">{v.transmission}</Badge>
                        <Badge variant="default" size="sm">{v.fuel_type}</Badge>
                        {v.engine_cc && (
                          <span className="text-xs text-slate-400 font-mono">
                            {v.engine_cc} cc
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {v.features.map((feat) => (
                          <span
                            key={feat}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 bg-white/[0.05] border border-white/[0.08] px-2.5 py-0.5 rounded-md"
                          >
                            <CheckCircle className="w-3 h-3 text-emerald-400" />
                            {feat}
                          </span>
                        ))}
                      </div>

                      <div className="pt-1.5 text-sm">
                        <span className="text-slate-400">Indicative Ex-Showroom: </span>
                        <strong className="text-white font-bold tabular-nums">{formatINR(v.ex_showroom_price)}</strong>
                      </div>
                    </div>

                    {/* District Group Status & Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 lg:border-l lg:border-white/[0.08] lg:pl-6">
                      <div className="text-center sm:text-right pr-2">
                        {(() => {
                          const activeGrpCount = groupCountsByVariant.get(v.id) || 0;
                          const crossDistrictLocked =
                            Boolean(profile?.role === 'buyer' && profile.district_id && profile.district_id !== selectedDistrictId);
                          return (
                            <>
                              <div className="flex items-center justify-center sm:justify-end gap-1.5 text-xs font-semibold text-sky-300">
                                <Users className="w-4 h-4 text-sky-400" />
                                <span>
                                  {crossDistrictLocked
                                    ? 'Home District Only'
                                    : activeGrpCount > 0
                                    ? `${activeGrpCount} Active Group${activeGrpCount > 1 ? 's' : ''}`
                                    : 'No Active Group Yet'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {selectedDistrict.name}
                              </div>
                            </>
                          );
                        })()}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <Button
                          variant="secondary"
                          size="md"
                          isLoading={savingWishlistId === v.id}
                          onClick={() => handleWishlistClick(v.id)}
                          leftIcon={<Bookmark className="w-4 h-4" />}
                          title="Save to Wishlist"
                        >
                          Wishlist
                        </Button>

                        <Button
                          variant="primary"
                          size="md"
                          onClick={() =>
                            handleActionRequiringAuth(
                              `/buyer/groups/find?variantId=${v.id}&districtId=${selectedDistrictId}`
                            )
                          }
                          rightIcon={<ExternalLink className="w-4 h-4" />}
                        >
                          Find or Join Group
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* CONSUMER PROTECTION BANNER */}
          <div className="mt-12 p-6 rounded-2xl bg-[#0b1018] border border-white/[0.08] flex flex-col sm:flex-row items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h4 className="text-sm font-bold text-white">
                Transparent On-Road Pricing & Zero Fake Discount Claims
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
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
