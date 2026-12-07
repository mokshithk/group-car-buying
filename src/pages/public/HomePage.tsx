import { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button, Input, Select, Badge, Card } from '@/components/ui';
import { CarIllustration } from '@/components/feature/CarIllustration';
import { ScrollCarShowcase } from '@/components/feature/ScrollCarShowcase';
import { fetchModels } from '@/lib/catalogService';
import { Model, Variant } from '@/types';
import { formatINR } from '@/lib/formatters';
import { Users, FileCheck, ShieldCheck, Search, Fuel, Loader2, ArrowUpRight } from 'lucide-react';

const BODY_TYPES = ['All', 'SUV', 'Sedan', 'Hatchback', 'MUV', 'EV'];
const FUEL_TYPES = ['All', 'Petrol', 'Diesel', 'CNG', 'Electric', 'Hybrid'];

export function HomePage() {
  const location = useLocation();
  const [models, setModels] = useState<(Model & { variants: Variant[] })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [selectedBodyType, setSelectedBodyType] = useState('All');
  const [selectedFuel, setSelectedFuel] = useState('All');
  const [budgetMax, setBudgetMax] = useState<number>(3000000);
  const [, setIsOverHero] = useState(true);

  const catalogMaxBudget = useMemo(() => {
    const highest = models.reduce((max, m) => Math.max(max, Number(m.starting_price || 0)), 3000000);
    return Math.max(3000000, Math.ceil(highest / 500000) * 500000);
  }, [models]);

  useEffect(() => {
    fetchModels()
      .then((data) => {
        setModels(data);
        const highest = data.reduce((max, m) => Math.max(max, Number(m.starting_price || 0)), 3000000);
        const ceil = Math.max(3000000, Math.ceil(highest / 500000) * 500000);
        setBudgetMax(ceil);
        setIsLoading(false);
      })
      .catch((err) => {
        setLoadError(err.message || 'Failed to load car models.');
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash) {
      const timer = setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  const brandOptions = useMemo(() => {
    const names = Array.from(
      new Set(models.map((m) => m.manufacturer?.name).filter((n): n is string => Boolean(n)))
    ).sort();
    return ['All', ...names];
  }, [models]);

  const filteredModels = useMemo(() => {
    return models.filter((model) => {
      // Search text match
      const matchesSearch =
        !searchQuery ||
        model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.manufacturer?.name.toLowerCase().includes(searchQuery.toLowerCase());

      // Brand match
      const matchesBrand =
        selectedBrand === 'All' || model.manufacturer?.name === selectedBrand;

      // Body type match
      const matchesBody =
        selectedBodyType === 'All' || model.body_type === selectedBodyType;

      // Fuel type match against active variants (fallback to model.fuel_types if empty)
      const matchesFuel =
        selectedFuel === 'All' ||
        (model.variants.length > 0
          ? model.variants.some((v) => v.fuel_type === selectedFuel)
          : model.fuel_types.includes(selectedFuel));

      // Budget match (starting price <= budgetMax)
      const matchesBudget = model.starting_price <= budgetMax;

      return matchesSearch && matchesBrand && matchesBody && matchesFuel && matchesBudget;
    });
  }, [models, searchQuery, selectedBrand, selectedBodyType, selectedFuel, budgetMax]);

  return (
    <div className="min-h-screen flex flex-col bg-[#05070b] text-slate-100">
      <Navbar theme="dark-glass" overlay />

      <main className="flex-1">
        {/* SCROLL-SCRUBBED STUDIO SHOWCASE + HOW AUTOGROUP WORKS */}
        <ScrollCarShowcase onHeroVisibilityChange={setIsOverHero} />

        {/* CAR CATALOG WITH WORKING FILTERS */}
        <section id="cars" className="scroll-mt-16 pt-20 pb-24 bg-[#05070b] relative z-10 border-t border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
              <div>
                <Badge variant="brand" className="mb-2.5">Available Models</Badge>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Browse Vehicles & Form Groups
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Filter by brand, fuel type, body shape, or budget to discover active district tenders.
                </p>
              </div>
              <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs font-semibold text-slate-300 tabular-nums w-fit">
                Showing {filteredModels.length} models
              </div>
            </div>

            {/* Filter Controls Bar */}
            <div className="bg-[#0b1018]/90 backdrop-blur-xl p-5 rounded-2xl border border-white/[0.09] shadow-[0_12px_36px_rgba(0,0,0,0.45)] mb-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Search query */}
                <Input
                  label="Search Model or Brand"
                  placeholder="e.g. Nexon, Creta, Mahindra..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-4 h-4" />}
                />

                {/* Brand Filter */}
                <Select
                  label="Brand"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  options={brandOptions.map((b) => ({ value: b, label: b }))}
                />

                {/* Body Type Filter */}
                <Select
                  label="Body Type"
                  value={selectedBodyType}
                  onChange={(e) => setSelectedBodyType(e.target.value)}
                  options={BODY_TYPES.map((bt) => ({ value: bt, label: bt }))}
                />

                {/* Fuel Filter */}
                <Select
                  label="Fuel Type"
                  value={selectedFuel}
                  onChange={(e) => setSelectedFuel(e.target.value)}
                  options={FUEL_TYPES.map((f) => ({ value: f, label: f }))}
                />
              </div>

              {/* Budget Range Slider */}
              <div className="mt-4 pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                    Max Starting Price:
                  </span>
                  <input
                    type="range"
                    min="500000"
                    max={catalogMaxBudget}
                    step="50000"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-white tabular-nums whitespace-nowrap">
                    {budgetMax >= catalogMaxBudget ? `${formatINR(catalogMaxBudget)}+` : formatINR(budgetMax)}
                  </span>
                </div>
                {(searchQuery || selectedBrand !== 'All' || selectedBodyType !== 'All' || selectedFuel !== 'All' || budgetMax < catalogMaxBudget) && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedBrand('All');
                      setSelectedBodyType('All');
                      setSelectedFuel('All');
                      setBudgetMax(catalogMaxBudget);
                    }}
                    className="text-xs font-semibold text-sky-400 hover:text-white transition-colors underline underline-offset-4"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {/* Models Grid */}
            {isLoading ? (
              <div className="text-center py-20 bg-[#0b1018]/90 rounded-2xl border border-white/[0.08] p-8">
                <Loader2 className="w-8 h-8 text-sky-400 animate-spin mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-slate-200">Loading live car models...</h3>
              </div>
            ) : loadError ? (
              <div className="text-center py-16 bg-rose-950/30 rounded-2xl border border-rose-500/30 p-8">
                <h3 className="text-base font-bold text-rose-200">Error loading car catalog</h3>
                <p className="text-xs text-rose-300 mt-1">{loadError}</p>
              </div>
            ) : filteredModels.length === 0 ? (
              <div className="text-center py-16 bg-[#0b1018]/90 rounded-2xl border border-white/[0.08] p-8">
                <Search className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <h3 className="text-base font-bold text-white">No matching models found</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Try adjusting your filter criteria or search keyword.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredModels.map((model) => (
                  <Card key={model.id} hoverable className="flex flex-col group p-5">
                    <div className="relative">
                      <CarIllustration
                        bodyType={model.body_type}
                        imageUrl={model.image_url}
                        modelName={model.name}
                        alt={model.name}
                      />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        <Badge
                          variant="default"
                          size="sm"
                          className="bg-slate-950/75 text-slate-100 border-white/15 backdrop-blur-md"
                        >
                          {model.manufacturer?.name}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex-1 pt-4 pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                            {model.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <Fuel className="w-3.5 h-3.5 text-slate-500" />
                              {model.fuel_types.join(', ')}
                            </span>
                            <span className="text-slate-600">•</span>
                            <span className="tabular-nums">{model.variants.length} Variants</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                            Indicative Starting Price
                          </div>
                          <div className="text-base font-bold text-white tabular-nums mt-0.5">
                            Starting from {formatINR(model.starting_price)}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            (indicative ex-showroom)
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-white/[0.07] mt-auto">
                      <Link to={`/cars/${model.id}`} className="block w-full">
                        <Button
                          variant="secondary"
                          size="md"
                          rightIcon={<ArrowUpRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />}
                          className="w-full justify-between px-4 font-semibold group-hover:border-white/25"
                        >
                          View Variants &amp; Groups
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* TRUST & SAFETY SECTION */}
        <section className="py-16 bg-[#070b11] border-t border-white/[0.07]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
              <div className="flex flex-col items-center md:items-start p-6 rounded-2xl bg-[#0b1018] border border-white/[0.08]">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-400/20 flex items-center justify-center mb-3.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <h4 className="text-base font-bold text-white">Locked Price Snapshots</h4>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  Upon booking, a legally binding price snapshot is stored. The dealership must honor the locked on-road price until delivery.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-start p-6 rounded-2xl bg-[#0b1018] border border-white/[0.08]">
                <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center mb-3.5">
                  <Users className="w-5 h-5 text-sky-400" />
                </div>
                <h4 className="text-base font-bold text-white">Privacy & Redacted Contacts</h4>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  Members appear as first name + initial only. Dealers never see your phone or email until you specifically choose to connect or book.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-start p-6 rounded-2xl bg-[#0b1018] border border-white/[0.08]">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center mb-3.5">
                  <FileCheck className="w-5 h-5 text-amber-400" />
                </div>
                <h4 className="text-base font-bold text-white">Fair Cancellation Terms</h4>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                  Transparent 5% retention on buyer cancellation. Full 100% refund of booking amount + platform fee if dealer cancels or fails to honor price.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
