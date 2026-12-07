import { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input, Select } from '@/components/ui';
import { CarIllustration } from '@/components/feature/CarIllustration';
import { ScrollCarShowcase } from '@/components/feature/ScrollCarShowcase';
import { fetchModels } from '@/lib/catalogService';
import { Model, Variant } from '@/types';
import { formatINR } from '@/lib/formatters';
import { Users, FileCheck, ShieldCheck, Search, Loader2, ArrowRight } from 'lucide-react';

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
  const [isOverHero, setIsOverHero] = useState(true);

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
      const matchesSearch =
        !searchQuery ||
        model.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.manufacturer?.name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesBrand =
        selectedBrand === 'All' || model.manufacturer?.name === selectedBrand;

      const matchesBody =
        selectedBodyType === 'All' || model.body_type === selectedBodyType;

      const matchesFuel =
        selectedFuel === 'All' ||
        (model.variants.length > 0
          ? model.variants.some((v) => v.fuel_type === selectedFuel)
          : model.fuel_types.includes(selectedFuel));

      const matchesBudget = model.starting_price <= budgetMax;

      return matchesSearch && matchesBrand && matchesBody && matchesFuel && matchesBudget;
    });
  }, [models, searchQuery, selectedBrand, selectedBodyType, selectedFuel, budgetMax]);

  const hasActiveFilters =
    searchQuery ||
    selectedBrand !== 'All' ||
    selectedBodyType !== 'All' ||
    selectedFuel !== 'All' ||
    budgetMax < catalogMaxBudget;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101820]">
      <Navbar theme={isOverHero ? 'dark-glass' : 'light'} overlay />

      <main className="flex-1">
        {/* SCROLL-SCRUBBED STUDIO SHOWCASE + HOW AUTOGROUP WORKS */}
        <ScrollCarShowcase onHeroVisibilityChange={setIsOverHero} />

        {/* CAR CATALOG WITH WORKING FILTERS */}
        <section id="cars" className="scroll-mt-16 pt-20 pb-24 bg-white relative z-10 border-t border-[#D9D9D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-[#53565A] mb-3">
                  <span className="w-1.5 h-1.5 bg-[#F06E00] inline-block" aria-hidden="true" />
                  <span>Available Models</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-normal tracking-[-0.03em] text-[#101820]">
                  Browse Vehicles &amp; Form Groups
                </h2>
                <p className="mt-2 text-sm text-[#53565A]">
                  Filter by brand, fuel type, body shape, or budget to discover active district tenders.
                </p>
              </div>
              <div className="inline-flex items-center px-3.5 py-2 bg-[#F2F1F1] border border-[#D9D9D6] text-xs font-medium text-[#101820] tabular-nums w-fit">
                Showing {filteredModels.length} models
              </div>
            </div>

            {/* Filter Controls Bar */}
            <div className="bg-[#F2F1F1] p-5 sm:p-6 border border-[#D9D9D6] mb-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Input
                  label="Search Model or Brand"
                  placeholder="e.g. Nexon, Creta, Mahindra..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-4 h-4" />}
                />

                <Select
                  label="Brand"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  options={brandOptions.map((b) => ({ value: b, label: b }))}
                />

                <Select
                  label="Body Type"
                  value={selectedBodyType}
                  onChange={(e) => setSelectedBodyType(e.target.value)}
                  options={BODY_TYPES.map((bt) => ({ value: bt, label: bt }))}
                />

                <Select
                  label="Fuel Type"
                  value={selectedFuel}
                  onChange={(e) => setSelectedFuel(e.target.value)}
                  options={FUEL_TYPES.map((f) => ({ value: f, label: f }))}
                />
              </div>

              {/* Budget Range Slider */}
              <div className="mt-5 pt-4 border-t border-[#D9D9D6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#53565A] whitespace-nowrap">
                    Max Starting Price:
                  </span>
                  <input
                    type="range"
                    min="500000"
                    max={catalogMaxBudget}
                    step="50000"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    className="w-full accent-[#101820] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-[#101820] tabular-nums whitespace-nowrap">
                    {budgetMax >= catalogMaxBudget ? `${formatINR(catalogMaxBudget)}+` : formatINR(budgetMax)}
                  </span>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedBrand('All');
                      setSelectedBodyType('All');
                      setSelectedFuel('All');
                      setBudgetMax(catalogMaxBudget);
                    }}
                    className="text-xs font-medium text-[#101820] hover:text-[#F06E00] transition-colors underline underline-offset-4"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {/* Models Architectural Grid */}
            {isLoading ? (
              <div className="text-center py-20 bg-[#F2F1F1] border border-[#D9D9D6] p-8">
                <Loader2 className="w-7 h-7 text-[#101820] animate-spin mx-auto mb-3" />
                <h3 className="text-sm font-normal text-[#53565A]">Loading live car models...</h3>
              </div>
            ) : loadError ? (
              <div className="text-center py-16 bg-[#FEF2F2] border border-[#FECACA] p-8">
                <h3 className="text-base font-medium text-[#991B1B]">Error loading car catalog</h3>
                <p className="text-xs text-[#B91C1C] mt-1">{loadError}</p>
              </div>
            ) : filteredModels.length === 0 ? (
              <div className="text-center py-16 bg-[#F2F1F1] border border-[#D9D9D6] p-8">
                <Search className="w-8 h-8 text-[#75787B] mx-auto mb-3" />
                <h3 className="text-base font-normal text-[#101820]">No matching models found</h3>
                <p className="text-xs text-[#53565A] mt-1">
                  Try adjusting your filter criteria or search keyword.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#D9D9D6]">
                {filteredModels.map((model) => (
                  <article
                    key={model.id}
                    className="border-r border-b border-[#D9D9D6] bg-white p-6 sm:p-10 flex flex-col justify-between group transition-colors hover:bg-[#FAFAFA]"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B]">
                          {model.manufacturer?.name} · {model.body_type}
                        </span>
                        <span className="text-[11px] text-[#75787B] tabular-nums">
                          {model.variants.length} Variants
                        </span>
                      </div>

                      <div>
                        <h3 className="text-2xl sm:text-3xl font-normal tracking-[-0.025em] text-[#101820]">
                          {model.name}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#53565A] mt-1.5">
                          Starting from{' '}
                          <span className="text-[#101820] font-medium tabular-nums">
                            {formatINR(model.starting_price)}
                          </span>{' '}
                          <span className="text-[#75787B]">
                            (indicative ex-showroom · {model.fuel_types.join(', ')})
                          </span>
                        </p>
                      </div>

                      <div className="pt-1 flex items-center gap-6">
                        <Link
                          to={`/cars/${model.id}`}
                          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#101820] hover:text-[#F06E00] transition-colors"
                        >
                          <span>View Variants &amp; Groups</span>
                          <ArrowRight className="w-4 h-4 text-[#F06E00] transition-transform group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>

                    <Link to={`/cars/${model.id}`} className="block mt-7" tabIndex={-1} aria-hidden="true">
                      <CarIllustration
                        bodyType={model.body_type}
                        imageUrl={model.image_url}
                        modelName={model.name}
                        alt={model.name}
                        className="h-56 sm:h-64"
                      />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* TRUST & SAFETY SECTION */}
        <section className="py-16 sm:py-20 bg-[#F2F1F1] border-t border-[#D9D9D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#D9D9D6] bg-white divide-y md:divide-y-0 md:divide-x divide-[#D9D9D6]">
              <div className="flex flex-col items-start p-7 sm:p-8">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B] mb-4">
                  <ShieldCheck className="w-4 h-4 text-[#F06E00]" />
                  <span>01 · Price Lock</span>
                </div>
                <h4 className="text-lg font-normal tracking-[-0.01em] text-[#101820]">
                  Locked Price Snapshots
                </h4>
                <p className="mt-2 text-xs text-[#53565A] leading-relaxed">
                  Upon booking, a legally binding price snapshot is stored. The dealership must honor the locked on-road price until delivery.
                </p>
              </div>

              <div className="flex flex-col items-start p-7 sm:p-8">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B] mb-4">
                  <Users className="w-4 h-4 text-[#F06E00]" />
                  <span>02 · Buyer Privacy</span>
                </div>
                <h4 className="text-lg font-normal tracking-[-0.01em] text-[#101820]">
                  Privacy &amp; Redacted Contacts
                </h4>
                <p className="mt-2 text-xs text-[#53565A] leading-relaxed">
                  Members appear as first name + initial only. Dealers never see your phone or email until you specifically choose to connect or book.
                </p>
              </div>

              <div className="flex flex-col items-start p-7 sm:p-8">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#75787B] mb-4">
                  <FileCheck className="w-4 h-4 text-[#F06E00]" />
                  <span>03 · Safeguards</span>
                </div>
                <h4 className="text-lg font-normal tracking-[-0.01em] text-[#101820]">
                  Fair Cancellation Terms
                </h4>
                <p className="mt-2 text-xs text-[#53565A] leading-relaxed">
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
