import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowUpRight, BookOpen, Feather, Gamepad2 } from 'lucide-react';
import type { PoemSummary } from '@shared/types';
import { SITE_CONFIG } from '@/config/site';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { CyberHudFrame } from '@/components/ui/CyberFrame';
import { useRavens } from '@/components/ravens/RavenContext';

interface HeroSectionProps {
  poemCount: number;
  featuredPoem?: PoemSummary;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  onEnterGallery: () => void;
  onJumpFeatured?: (slug: string) => void;
  onJumpShelf?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  poemCount,
  featuredPoem,
  scrollContainerRef,
  onEnterGallery,
  onJumpFeatured,
  onJumpShelf,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { triggerScatter } = useRavens();

  const [mouseNorm, setMouseNorm] = useState({ x: 0, y: 0 });
  const [scrollTop, setScrollTop] = useState(0);

  useEffect(() => {
    if (reducedMotion || !heroRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }, heroRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;

    let rafMouse = 0;
    const onMouseMove = (e: MouseEvent) => {
      if (window.innerWidth < 1024) return;
      if (rafMouse) return;
      rafMouse = requestAnimationFrame(() => {
        rafMouse = 0;
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        setMouseNorm({ x: nx, y: ny });
      });
    };

    const scroller = scrollContainerRef?.current;
    let rafScroll = 0;
    const onScroll = () => {
      if (!scroller || rafScroll) return;
      rafScroll = requestAnimationFrame(() => {
        rafScroll = 0;
        setScrollTop(Math.min(scroller.scrollTop, window.innerHeight));
      });
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    scroller?.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      scroller?.removeEventListener('scroll', onScroll);
      if (rafMouse) cancelAnimationFrame(rafMouse);
      if (rafScroll) cancelAnimationFrame(rafScroll);
    };
  }, [reducedMotion, scrollContainerRef]);

  const layerTransform = (mouseAmpX: number, mouseAmpY: number, scrollFactor: number) =>
    reducedMotion
      ? 'translate3d(0,0,0)'
      : `translate3d(${(mouseNorm.x * mouseAmpX).toFixed(1)}px, ${(
          mouseNorm.y * mouseAmpY -
          scrollTop * scrollFactor
        ).toFixed(1)}px, 0)`;

  return (
    <section
      ref={heroRef}
      data-section-type="hero"
      className="relative isolate flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col justify-end overflow-hidden px-4 pt-20 pb-12 sm:px-6 sm:pb-16 lg:px-14"
    >
      {/* Layer 0: Base configurable backdrop tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-30 bg-cover bg-center opacity-40"
        style={{ backgroundImage: `url(${SITE_CONFIG.heroBackgroundImage})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-30"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 74% 30%, rgba(44, 56, 98, 0.44) 0%, rgba(12, 15, 28, 0.85) 55%, #06070b 100%)',
        }}
      />

      {/* Layer 1: Distant Starfield */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          transform: layerTransform(5, 4, 0.04),
          willChange: 'transform',
        }}
      >
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <g fill="#f0e6d2">
            <circle cx="140" cy="120" r="1.3" opacity="0.55" />
            <circle cx="310" cy="210" r="0.9" opacity="0.4" />
            <circle cx="490" cy="95" r="1.4" opacity="0.65" />
            <circle cx="680" cy="180" r="1.1" opacity="0.45" />
            <circle cx="840" cy="110" r="1.5" opacity="0.6" />
            <circle cx="980" cy="250" r="1" opacity="0.4" />
            <circle cx="1110" cy="90" r="1.4" opacity="0.6" />
            <circle cx="1370" cy="140" r="1.6" opacity="0.7" />
            <circle cx="1480" cy="280" r="1.1" opacity="0.5" />
            <circle cx="1290" cy="360" r="0.9" opacity="0.35" />
            <circle cx="910" cy="340" r="1.2" opacity="0.45" />
          </g>
        </svg>
      </div>

      {/* Layer 2: Luminous Moon & Indigo Halo filling the right sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          transform: layerTransform(13, 10, 0.09),
          willChange: 'transform',
        }}
      >
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <defs>
            <radialGradient id="hero-moon-aura" cx="74%" cy="30%" r="36%">
              <stop offset="0%" stopColor="#efe0be" stopOpacity="0.46" />
              <stop offset="28%" stopColor="#8fa7d6" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#2b365e" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#07070b" stopOpacity="0" />
            </radialGradient>
            <filter id="hero-moon-blur">
              <feGaussianBlur stdDeviation="16" />
            </filter>
          </defs>
          <rect width="1600" height="900" fill="url(#hero-moon-aura)" />
          <g transform="translate(1185, 255)">
            <circle cx="0" cy="0" r="95" fill="#d9be8b" opacity="0.22" filter="url(#hero-moon-blur)" />
            <circle cx="0" cy="0" r="68" fill="#171d33" opacity="0.6" />
            <path
              d="M 16 -58 A 62 62 0 1 0 16 58 A 48 55 0 1 1 16 -58 Z"
              fill="#f1dfb8"
              opacity="0.88"
            />
          </g>
        </svg>
      </div>

      {/* Layer 3: Far Gothic Spires & Mountain Ridge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          transform: layerTransform(20, 12, 0.16),
          willChange: 'transform',
        }}
      >
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <path
            d="M0 640 L170 575 L340 620 L510 535 L690 595 L870 520 L1020 570 L1145 435 L1165 495 L1220 465 L1255 545 L1410 495 L1600 540 L1600 900 L0 900 Z"
            fill="#0c101d"
            opacity="0.92"
          />
          <path
            d="M1132 545 L1145 415 L1158 545 Z M1204 560 L1214 468 L1224 560 Z"
            fill="#0b0e19"
          />
        </svg>
      </div>

      {/* Layer 4: Drifting Mist Veil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-10%] bottom-0 -z-10 h-[52%]"
        style={{
          transform: layerTransform(24, 10, 0.22),
          willChange: 'transform',
        }}
      >
        <div
          className="h-full w-full opacity-55"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 70% 60%, rgba(120, 146, 198, 0.14), transparent 70%), linear-gradient(180deg, transparent 0%, rgba(7, 7, 11, 0.88) 85%, #07070b 100%)',
          }}
        />
      </div>

      {/* Layer 5: Foreground Bare Branches + Raven Perch Anchors */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          transform: layerTransform(30, 16, 0.28),
          willChange: 'transform',
        }}
      >
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
          <g stroke="#06070c" strokeLinecap="round" fill="none">
            <path d="M1630 610 Q1420 510 1290 420 Q1200 355 1110 330" strokeWidth="14" />
            <path d="M1395 485 Q1340 400 1280 345" strokeWidth="7" />
            <path d="M1265 405 Q1230 340 1190 295" strokeWidth="5" />
            <path d="M1500 540 Q1455 445 1445 375" strokeWidth="6" />
          </g>
          <g stroke="#06070c" strokeLinecap="round" fill="none" opacity="0.9">
            <path d="M-25 320 Q95 275 185 215 Q245 175 295 160" strokeWidth="10" />
            <path d="M120 255 Q170 205 215 170" strokeWidth="4.5" />
          </g>
        </svg>

        <span
          data-raven-perch="hero-branch"
          data-raven-perch-id="hero-branch-right"
          className="pointer-events-none absolute top-[35%] right-[16%] h-2 w-6"
        />
        <span
          data-raven-perch="hero-branch"
          data-raven-perch-id="hero-branch-left"
          className="pointer-events-none absolute top-[20%] left-[12%] hidden h-2 w-6 sm:block"
        />
      </div>

      {/* Foreground Copy + Desktop Featured Interactive Card on Right */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-end justify-between gap-8">
        <div className="max-w-2xl">
          <div className="hero-stagger mb-4 inline-flex items-center gap-2.5 rounded-full border border-[#c8a46b]/35 bg-[#0a0c14]/85 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c8a46b] shadow-[0_0_8px_#c8a46b]" />
            <span className="font-mono text-[11px] tracking-[0.2em] text-[#e6d5b8] uppercase">
              {SITE_CONFIG.heroEyebrow}
            </span>
          </div>

          <h1 className="hero-stagger font-serif-poem text-4xl leading-[1.06] font-light tracking-tight text-[#f6f1e8] sm:text-6xl lg:text-7xl">
            {SITE_CONFIG.heroTitle}
          </h1>

          <p className="hero-stagger mt-4 max-w-xl text-sm leading-relaxed text-[#cfc8bc] sm:mt-5 sm:text-base">
            {SITE_CONFIG.heroTagline}
          </p>

          <div className="hero-stagger mt-7 flex flex-wrap items-center gap-3.5">
            <MagneticButton>
              <CyberHudFrame active>
                <button
                  type="button"
                  onClick={onEnterGallery}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 bg-[#c8a46b]/18 px-6 py-2.5 font-display-cinzel text-xs tracking-[0.2em] text-[#f7ebd2] uppercase backdrop-blur-md transition hover:bg-[#c8a46b]/30"
                >
                  Enter the Gallery
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </CyberHudFrame>
            </MagneticButton>

            <CyberHudFrame>
              <button
                type="button"
                onClick={() => triggerScatter()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#0a0d16]/88 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-[#e2dbd0] uppercase backdrop-blur-md transition hover:text-[#f6e8cc]"
              >
                <Feather className="h-3.5 w-3.5 text-[#c8a46b]" />
                Stir Flock
              </button>
            </CyberHudFrame>

            {onJumpShelf && (
              <CyberHudFrame>
                <button
                  type="button"
                  onClick={onJumpShelf}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 bg-[#0a0d16]/88 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-cyan-200 uppercase backdrop-blur-md transition hover:text-white"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#c8a46b]" />
                  <Gamepad2 className="h-3.5 w-3.5 text-cyan-200" />
                  Books &amp; Games
                </button>
              </CyberHudFrame>
            )}

            <div className="flex items-center gap-2.5 rounded border border-[#c8a46b]/28 bg-[#0a0d16]/85 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-[#dcd5c9] backdrop-blur-md">
              <span className="text-cyan-200">ARCHIVE</span>
              <span className="text-[#c8a46b]">//</span>
              <span className="font-medium text-[#f5efe4]">
                {poemCount} {poemCount === 1 ? 'FRAMED WORK' : 'FRAMED WORKS'}
              </span>
            </div>
          </div>

          <p className="hero-stagger mt-7 font-mono text-[11px] tracking-[0.16em] text-[#ccc5b8] uppercase">
            Click a raven to startle · Scroll or press ↓ / J to begin
          </p>
        </div>

        {/* Desktop Featured Plate Teaser filling lower-right composition */}
        {featuredPoem && onJumpFeatured && (
          <button
            type="button"
            onClick={() => onJumpFeatured(featuredPoem.slug)}
            className="hero-stagger group hidden cursor-pointer items-center gap-4 rounded-2xl border border-[#c8a46b]/30 bg-[#090b13]/82 p-3 pr-5 text-left shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#c8a46b]/70 lg:flex"
          >
            <img
              src={featuredPoem.coverThumbUrl}
              alt={featuredPoem.title}
              className="h-24 w-14 rounded-lg object-cover ring-1 ring-[#c8a46b]/30 transition-transform duration-500 group-hover:scale-105"
            />
            <div className="max-w-[200px]">
              <p className="font-mono text-[10px] tracking-[0.18em] text-cyan-200 uppercase">
                Opening Plate // 01
              </p>
              <p className="mt-1 font-serif-poem text-xl leading-snug text-[#f6f1e8]">
                {featuredPoem.title}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 font-display-cinzel text-[10px] tracking-[0.18em] text-[#c8a46b] uppercase">
                Step Inside
                <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
};
