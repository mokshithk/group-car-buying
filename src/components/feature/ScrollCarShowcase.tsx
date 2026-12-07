import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

const TOTAL_FRAMES = 120;
const FRAME_PATH = (index: number) =>
  `/hero-frames/frame-${String(index + 1).padStart(3, '0')}.webp`;

interface ProcessStep {
  number: number;
  title: string;
  description: string;
  accentClass: string;
}

const PROCESS_STEPS: ProcessStep[] = [
  {
    number: 1,
    title: 'Form or Join Group',
    description:
      'Choose your exact vehicle variant and district. Join an existing group or start a new group with a single click.',
    accentClass: 'text-[#F06E00] bg-white/10 border-white/25',
  },
  {
    number: 2,
    title: 'Dealers Compete',
    description:
      'When a group has 3+ members (or 2 members after 20 days), authorized local dealerships view the tender and submit itemized quotations.',
    accentClass: 'text-[#F06E00] bg-white/10 border-white/25',
  },
  {
    number: 3,
    title: 'Compare Quotes',
    description:
      'Compare complete on-road breakdowns (ex-showroom, insurance, RTO, discounts). Expired or incomplete quotes are excluded.',
    accentClass: 'text-[#F06E00] bg-white/10 border-white/25',
  },
  {
    number: 4,
    title: 'Lock Price & Book',
    description:
      'Express interest or lock your price with a ₹5,000 booking amount + ₹100 platform fee. Price is strictly locked until delivery.',
    accentClass: 'text-[#F06E00] bg-white/10 border-white/25',
  },
];

interface ScrollCarShowcaseProps {
  onHeroVisibilityChange?: (isOverHero: boolean) => void;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function remap(value: number, start: number, end: number): number {
  return clamp01((value - start) / (end - start));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Draws an image onto a canvas using object-fit: cover semantics while
 * gently favoring the vertical center of the car silhouette.
 */
function drawCoverFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  const drawWidth = canvasRatio > imgRatio ? canvasWidth : canvasHeight * imgRatio;
  const drawHeight = canvasRatio > imgRatio ? canvasWidth / imgRatio : canvasHeight;

  const dx = (canvasWidth - drawWidth) / 2;
  const isPortrait = canvasRatio < 1;
  const dy = (canvasHeight - drawHeight) * (isPortrait ? 0.44 : 0.48);

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, dx, dy, drawWidth, drawHeight);
}

function HeroIntroContent({
  onScrollTo,
  className,
}: {
  onScrollTo: (id: string) => void;
  className?: string;
}) {
  return (
    <div className={cn('text-center max-w-3xl mx-auto space-y-5 sm:space-y-6', className)}>
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-none bg-[#05070b]/75 border border-white/20 text-slate-200 text-[11px] uppercase tracking-[0.08em] font-medium backdrop-blur-md">
        <Sparkles className="w-3 h-3 text-[#F06E00] shrink-0" aria-hidden="true" />
        <span>Transparent District-Level Group Car Buying</span>
      </div>

      <h1 className="text-3xl sm:text-5xl md:text-6xl font-normal tracking-[-0.03em] text-white leading-[1.08] drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
        Group Buying Power for Your Next Car.
      </h1>

      <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl mx-auto font-normal">
        Join or form a buying group with verified buyers in your district who want the exact same car variant. Authorized local dealerships compete with their best on-road quotations.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-1">
        <a
          href="#cars"
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('cars');
          }}
        >
          <Button
            variant="primary"
            size="lg"
            rightIcon={<ArrowRight className="w-4 h-4 text-[#F06E00]" />}
            className="text-sm whitespace-nowrap bg-white text-[#101820] border-white hover:bg-[#ECECE7] hover:text-[#101820]"
          >
            Browse Eligible Cars &amp; Groups
          </Button>
        </a>
        <a
          href="#how-it-works"
          onClick={(e) => {
            e.preventDefault();
            onScrollTo('how-it-works');
          }}
        >
          <Button
            variant="secondary"
            size="lg"
            className="text-sm bg-[#05070b]/60 text-white border-white/35 backdrop-blur-md hover:bg-white/15 hover:border-white hover:text-white"
          >
            How Group Buying Works
          </Button>
        </a>
      </div>

      <div className="pt-2">
        <p className="text-xs text-slate-200 bg-[#05070b]/80 backdrop-blur-md py-2 px-4 rounded-none border border-white/20 inline-block">
          🔒 <strong className="text-white font-medium">Consumer Notice:</strong> Platform does not sell cars or guarantee discounts. Verified dealers provide direct binding quotations.
        </p>
      </div>
    </div>
  );
}

export function ScrollCarShowcase({ onHeroVisibilityChange }: ScrollCarShowcaseProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroOverlayRef = useRef<HTMLDivElement>(null);
  const stepsHeaderRef = useRef<HTMLDivElement>(null);
  const stepsGridRef = useRef<HTMLDivElement>(null);
  const stepCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const exitBridgeRef = useRef<HTMLDivElement>(null);

  const framesRef = useRef<(HTMLImageElement | null)[]>(
    Array.from({ length: TOTAL_FRAMES }, () => null)
  );
  const lastDrawnFrameRef = useRef<number>(-1);
  const targetProgressRef = useRef<number>(0);
  const smoothProgressRef = useRef<number>(0);
  const onHeroChangeRef = useRef(onHeroVisibilityChange);
  onHeroChangeRef.current = onHeroVisibilityChange;

  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [showScrollArrow, setShowScrollArrow] = useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const scrollToTarget = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  // Preload first frame + evenly spaced keyframes immediately, then fill remaining frames in small batches.
  useEffect(() => {
    if (prefersReducedMotion) return;

    let cancelled = false;

    const loadFrame = (idx: number): Promise<void> =>
      new Promise((resolve) => {
        if (cancelled || framesRef.current[idx]) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.src = FRAME_PATH(idx);

        const commit = () => {
          if (cancelled) return;
          framesRef.current[idx] = img;
          // Ensure frame 0 paints onto canvas immediately upon ready
          if (idx === 0 && lastDrawnFrameRef.current === -1) {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext('2d');
            if (canvas && ctx) {
              drawCoverFrame(ctx, img, canvas.width, canvas.height);
              lastDrawnFrameRef.current = 0;
            }
          }
          resolve();
        };

        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(commit).catch(commit);
          } else {
            commit();
          }
        };
        img.onerror = () => resolve();
      });

    const loadAll = async () => {
      // Priority 1: first frame + 11 evenly spaced anchor frames for immediate responsive scrubbing
      const prioritySet = new Set<number>([0, TOTAL_FRAMES - 1]);
      for (let i = 0; i < TOTAL_FRAMES; i += 10) {
        prioritySet.add(i);
      }
      await Promise.all(Array.from(prioritySet).map(loadFrame));

      // Priority 2: remaining frames in batches of 6 so decoding stays smooth
      const remaining: number[] = [];
      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (!prioritySet.has(i)) remaining.push(i);
      }

      const batchSize = 6;
      for (let i = 0; i < remaining.length; i += batchSize) {
        if (cancelled) break;
        await Promise.all(remaining.slice(i, i + batchSize).map(loadFrame));
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [prefersReducedMotion]);

  // Main scroll-scrub & GPU-composited choreography loop
  useEffect(() => {
    if (prefersReducedMotion) {
      onHeroChangeRef.current?.(false);
      return;
    }

    const canvas = canvasRef.current;
    const track = trackRef.current;
    if (!canvas || !track) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
        lastDrawnFrameRef.current = -1;
      }
    };

    resizeCanvas();

    const findNearestLoadedFrame = (targetIdx: number): HTMLImageElement | null => {
      const exact = framesRef.current[targetIdx];
      if (exact) return exact;
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        if (targetIdx - offset >= 0 && framesRef.current[targetIdx - offset]) {
          return framesRef.current[targetIdx - offset];
        }
        if (targetIdx + offset < TOTAL_FRAMES && framesRef.current[targetIdx + offset]) {
          return framesRef.current[targetIdx + offset];
        }
      }
      return null;
    };

    const computeScrollProgress = (): { progress: number; inHeroRegion: boolean } => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const scrolled = -rect.top;
      const progress = clamp01(scrolled / scrollable);
      // Navbar stays dark while sticky stage occupies the top of the viewport
      const inHeroRegion = rect.bottom > 76;
      return { progress, inHeroRegion };
    };

    let lastHeroRegion: boolean | null = null;
    let lastArrowVisible = true;
    let lastStep = 0;

    const applyVisualState = (p: number, inHeroRegion: boolean) => {
      if (lastHeroRegion !== inHeroRegion) {
        lastHeroRegion = inHeroRegion;
        onHeroChangeRef.current?.(inHeroRegion);
      }

      const arrowVisible = p < 0.88 && inHeroRegion;
      if (lastArrowVisible !== arrowVisible) {
        lastArrowVisible = arrowVisible;
        setShowScrollArrow(arrowVisible);
      }

      // 1. Draw scrubbed frame onto canvas
      const frameIdx = Math.min(TOTAL_FRAMES - 1, Math.round(p * (TOTAL_FRAMES - 1)));
      if (frameIdx !== lastDrawnFrameRef.current) {
        const frameImg = findNearestLoadedFrame(frameIdx);
        if (frameImg) {
          drawCoverFrame(ctx, frameImg, canvas.width, canvas.height);
          lastDrawnFrameRef.current = frameIdx;
        }
      }

      // 2. Progress hairline
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleX(${Math.max(0.02, p)})`;
      }

      // 3. Hero chapter: visible immediately at p = 0, glides out between 0.14 and 0.27
      if (heroOverlayRef.current) {
        const heroOut = easeOutCubic(remap(p, 0.14, 0.27));
        const opacity = Math.max(0, 1 - heroOut);
        const y = -32 * heroOut;
        const scale = 1 - 0.03 * heroOut;
        heroOverlayRef.current.style.opacity = String(opacity);
        heroOverlayRef.current.style.transform = `translate3d(0, ${y}px, 0) scale(${scale})`;
        heroOverlayRef.current.style.pointerEvents = opacity > 0.15 ? 'auto' : 'none';
      }

      // 4. "How AutoGroup Works" header: enters 0.25..0.34, gently fades on exit 0.88..0.97
      if (stepsHeaderRef.current) {
        const enter = easeOutCubic(remap(p, 0.25, 0.34));
        const exit = remap(p, 0.89, 0.98);
        const opacity = Math.max(0, enter * (1 - exit));
        const y = (1 - enter) * 22 - exit * 16;
        stepsHeaderRef.current.style.opacity = String(opacity);
        stepsHeaderRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }

      // 5. 4-step cards progression across p = 0.29..0.88
      const stepThresholds = [
        [0.29, 0.35],
        [0.42, 0.48],
        [0.55, 0.61],
        [0.68, 0.74],
      ] as const;

      const computedStep = p >= 0.70 ? 3 : p >= 0.57 ? 2 : p >= 0.44 ? 1 : 0;

      if (computedStep !== lastStep) {
        lastStep = computedStep;
        setActiveStepIndex(computedStep);
      }

      const gridExit = remap(p, 0.89, 0.98);
      if (stepsGridRef.current) {
        const gridVisibility = p >= 0.29 ? 1 - gridExit : 0;
        stepsGridRef.current.style.pointerEvents = gridVisibility > 0.15 ? 'auto' : 'none';
      }

      stepCardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const [start, end] = stepThresholds[idx];
        const enter = easeOutCubic(remap(p, start, end));
        const opacity = Math.max(0, enter * (1 - gridExit));
        const y = (1 - enter) * 26 - gridExit * 14;
        cardEl.style.opacity = String(opacity);
        cardEl.style.transform = `translate3d(0, ${y}px, 0)`;
      });

      // 6. Atmospheric transition bridge into light Browse Vehicles catalog
      if (exitBridgeRef.current) {
        const bridge = remap(p, 0.88, 1.0);
        exitBridgeRef.current.style.opacity = String(bridge);
      }
    };

    const syncFromScroll = () => {
      const { progress } = computeScrollProgress();
      targetProgressRef.current = progress;
    };

    let rafId = 0;
    const tick = () => {
      const { inHeroRegion } = computeScrollProgress();
      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;
      const diff = target - current;

      if (Math.abs(diff) < 0.0005) {
        smoothProgressRef.current = target;
      } else {
        smoothProgressRef.current = current + diff * 0.16;
      }

      applyVisualState(smoothProgressRef.current, inHeroRegion);
      rafId = requestAnimationFrame(tick);
    };

    // Initial synchronous setup
    const initial = computeScrollProgress();
    targetProgressRef.current = initial.progress;
    smoothProgressRef.current = initial.progress;
    applyVisualState(initial.progress, initial.inHeroRegion);

    window.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', resizeCanvas, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('scroll', syncFromScroll);
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  // Accessible & smooth static layout for users with reduced motion preference
  if (prefersReducedMotion) {
    return (
      <section className="relative bg-[#05070b] text-white pt-24 pb-20 border-b border-[#D9D9D6] overflow-hidden">
        <img
          src={FRAME_PATH(TOTAL_FRAMES - 1)}
          alt="Studio SUV showcase"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#05070b]/85 via-[#05070b]/70 to-[#05070b]" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <HeroIntroContent onScrollTo={scrollToTarget} />

          <div id="how-it-works" className="scroll-mt-20">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="inline-flex items-center px-3 py-1 rounded-none text-[11px] uppercase tracking-[0.06em] font-medium bg-white/10 text-[#F06E00] border border-white/20 mb-3">
                Simple 4-Step Process
              </span>
              <h2 className="text-3xl font-normal tracking-[-0.03em] text-white">
                How AutoGroup Works
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Fair, transparent, and completely free to explore without obligation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border border-white/20">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="flex flex-col items-start text-left p-6 rounded-none bg-[#0a0f17]/80 border-b lg:border-b-0 lg:border-r last:border-r-0 border-white/20 backdrop-blur-xl"
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-none border font-medium flex items-center justify-center text-sm mb-4',
                      step.accentClass
                    )}
                  >
                    {step.number}
                  </div>
                  <h3 className="text-base font-medium text-white mb-2 tracking-[-0.01em]">{step.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={trackRef}
      aria-label="AutoGroup vehicle reveal and process showcase"
      className="relative h-[430vh] bg-[#05070b]"
    >
      {/* Anchor marker aligned with the complete 4-step reveal (p ≈ 0.81) */}
      <div
        id="how-it-works"
        className="absolute top-[62%] left-0 w-px h-px pointer-events-none"
        aria-hidden="true"
      />

      {/* Sticky 100dvh Cinema Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#05070b]">
        {/* Instant first-paint backdrop image before canvas hydrates */}
        <img
          src={FRAME_PATH(0)}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />

        {/* 60fps Canvas Frame Buffer */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Atmospheric vignette gradients for crisp legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#05070b]/85 via-transparent to-[#05070b]/95"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[44vh] pointer-events-none bg-gradient-to-t from-[#05070b]/95 via-[#05070b]/60 to-transparent"
        />

        {/* Chapter 1: Hero Introduction (Visible immediately at scroll = 0) */}
        <div
          ref={heroOverlayRef}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 pt-16 pb-20 will-change-transform"
        >
          <HeroIntroContent
            onScrollTo={scrollToTarget}
            className="px-2 py-6 sm:p-8 bg-[radial-gradient(ellipse_at_center,rgba(5,7,11,0.72)_0%,rgba(5,7,11,0.32)_70%,transparent_100%)]"
          />
        </div>

        {/* Chapter 2: How AutoGroup Works Header (Upper studio area) */}
        <div
          ref={stepsHeaderRef}
          style={{ opacity: 0 }}
          className="absolute top-[74px] lg:top-24 inset-x-0 z-20 px-4 sm:px-6 lg:px-8 pointer-events-none will-change-transform"
        >
          <div className="max-w-3xl mx-auto text-center">
            <span className="inline-flex items-center px-3 py-1 rounded-none text-[11px] uppercase tracking-[0.08em] font-medium bg-[#05070b]/75 text-[#F06E00] border border-white/20 backdrop-blur-md mb-2.5">
              Simple 4-Step Process
            </span>
            <h2 className="text-2xl sm:text-4xl font-normal tracking-[-0.03em] text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]">
              How AutoGroup Works
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-200/90 max-w-xl mx-auto">
              Fair, transparent, and completely free to explore without obligation.
            </p>

            {/* Mobile Step Indicator Strip */}
            <div className="mt-3 flex md:hidden items-center justify-center gap-2">
              {PROCESS_STEPS.map((step, idx) => (
                <div
                  key={step.number}
                  className={cn(
                    'h-1 rounded-none transition-all duration-300',
                    idx === activeStepIndex
                      ? 'w-7 bg-[#F06E00]'
                      : idx < activeStepIndex
                      ? 'w-3 bg-white/70'
                      : 'w-2.5 bg-white/25'
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Chapter 2 Cards: 4-Step Architectural Dock along studio floor */}
        <div
          ref={stepsGridRef}
          className="absolute bottom-[74px] lg:bottom-20 inset-x-0 z-20 px-4 sm:px-6 lg:px-8 pointer-events-none"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4">
            {PROCESS_STEPS.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              return (
                <div
                  key={step.number}
                  ref={(el) => {
                    stepCardRefs.current[idx] = el;
                  }}
                  style={{ opacity: 0 }}
                  data-active={isActive ? 'true' : 'false'}
                  className={cn(
                    'hidden md:flex data-[active=true]:flex flex-col text-left p-4 sm:p-5 rounded-none backdrop-blur-xl border transition-colors duration-300 will-change-transform',
                    isActive
                      ? 'bg-[#0a0f17]/90 border-[#F06E00] shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
                      : 'bg-[#0a0f17]/75 border-white/20 shadow-[0_8px_28px_rgba(0,0,0,0.45)]'
                  )}
                >
                  <div className="flex items-center gap-3 mb-2.5">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-none border font-medium flex items-center justify-center text-xs shrink-0',
                        step.accentClass
                      )}
                    >
                      {step.number}
                    </div>
                    <h3 className="text-sm sm:text-base font-medium tracking-[-0.01em] text-white leading-snug">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom-Center Light-Theme Scroll Arrow (AI-chatbot style jump to vehicles) */}
        <button
          type="button"
          onClick={() => scrollToTarget('cars')}
          aria-label="Scroll to Browse Vehicles and Form Groups"
          className={cn(
            'absolute bottom-5 left-1/2 -translate-x-1/2 z-30 w-11 h-11 rounded-full bg-white text-[#101820] border border-[#D9D9D6] shadow-[0_10px_30px_rgba(0,0,0,0.45),0_0_0_4px_rgba(255,255,255,0.2)] flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-110 hover:bg-[#F2F1F1] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F06E00]',
            showScrollArrow
              ? 'opacity-100 pointer-events-auto scale-100'
              : 'opacity-0 pointer-events-none scale-90'
          )}
        >
          <ArrowDown className="w-5 h-5 stroke-[2.25] animate-float-arrow" aria-hidden="true" />
        </button>

        {/* Subtle Bottom Scrub Progress Bar */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15 z-30 pointer-events-none"
        >
          <div
            ref={progressFillRef}
            style={{ transform: 'scaleX(0.02)' }}
            className="h-full w-full origin-left bg-[#F06E00] will-change-transform"
          />
        </div>

        {/* Clean architectural transition bridge into white Browse Vehicles gallery */}
        <div
          ref={exitBridgeRef}
          style={{ opacity: 0 }}
          aria-hidden="true"
          className="absolute inset-0 z-[25] pointer-events-none bg-gradient-to-b from-white/70 via-white/95 to-white"
        />
      </div>
    </section>
  );
}
