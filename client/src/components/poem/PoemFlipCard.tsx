import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  MessageSquare,
  RotateCw,
} from 'lucide-react';
import { resolveStoryNotes, type Poem } from '@shared/types';
import { FRAME_LABELS, FrameOverlay } from '@/components/frames/FrameOverlay';
import { ScaledSlideIframe } from '@/components/poem/ScaledSlideIframe';
import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface PoemFlipCardProps {
  poem: Poem;
  stageWidth: number;
  stageHeight: number;
  compactFrame: boolean;
  isDesktop: boolean;
  isActive: boolean;
  shouldRenderIframe: boolean;
  flipped: boolean;
  onToggleFlip: () => void;
  onDoubleTapLike: () => void;
}

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

export const PoemFlipCard: React.FC<PoemFlipCardProps> = ({
  poem,
  stageWidth,
  stageHeight,
  compactFrame,
  isDesktop,
  isActive,
  shouldRenderIframe,
  flipped,
  onToggleFlip,
  onDoubleTapLike,
}) => {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [bursts, setBursts] = useState<HeartBurst[]>([]);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  const reducedMotion = useReducedMotion();

  const lastTapTimeRef = useRef(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const burstCounterRef = useRef(0);

  const slides = poem.slides;
  const totalSlides = slides.length;
  const isMulti = totalSlides > 1;
  const activeSlide = slides[activeSlideIdx] ?? slides[0];

  useEffect(() => {
    setActiveSlideIdx(0);
  }, [poem.id]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const goSlide = useCallback(
    (delta: number) => {
      if (!isMulti) return;
      setActiveSlideIdx((prev) => (prev + delta + totalSlides) % totalSlides);
    },
    [isMulti, totalSlides],
  );

  const spawnBurst = useCallback((clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const x = clientX ? clientX - rect.left : rect.width / 2;
    const y = clientY ? clientY - rect.top : rect.height / 2;
    burstCounterRef.current += 1;
    const id = burstCounterRef.current;
    setBursts((prev) => [...prev, { id, x, y }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 750);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktop || flipped || reducedMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width; // 0..1
    const ny = (e.clientY - rect.top) / rect.height; // 0..1
    setTilt({
      rx: (0.5 - ny) * 5.2,
      ry: (nx - 0.5) * 6.0,
      gx: nx * 100,
      gy: ny * 100,
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    if (!tilt.hovering) return;
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;

    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (isMulti && Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      e.preventDefault();
      goSlide(dx < 0 ? 1 : -1);
      return;
    }

    if (Math.abs(dy) > 16 || Math.abs(dx) > 16) return;

    if (!isDesktop) {
      e.preventDefault();
      const now = Date.now();
      if (now - lastTapTimeRef.current < 260) {
        if (singleTapTimerRef.current !== null) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastTapTimeRef.current = 0;
        spawnBurst(t.clientX, t.clientY, e.currentTarget);
        onDoubleTapLike();
      } else {
        lastTapTimeRef.current = now;
        singleTapTimerRef.current = window.setTimeout(() => {
          singleTapTimerRef.current = null;
          onToggleFlip();
        }, 260);
      }
    }
  };

  const publishedDate = new Date(poem.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const storyNotes = resolveStoryNotes(poem.story);

  if (!activeSlide) return null;

  const frontVisual = (
    <div className="relative h-full w-full">
      {shouldRenderIframe ? (
        <ScaledSlideIframe
          slide={activeSlide}
          poemTitle={poem.title}
          slideIndex={activeSlideIdx}
          totalSlides={totalSlides}
          stageWidth={stageWidth}
          stageHeight={stageHeight}
          hiddenFromScreenReaders={flipped}
        />
      ) : (
        <ImageWithSkeleton
          src={activeSlide.thumbUrl}
          alt={`${poem.title} artwork`}
          className="block h-full w-full object-cover"
          style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
        />
      )}

      {/* Subtle cursor specular light glare on desktop */}
      {isDesktop && !flipped && !reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            opacity: tilt.hovering ? 0.24 : 0,
            background: `radial-gradient(circle 240px at ${tilt.gx.toFixed(1)}% ${tilt.gy.toFixed(1)}%, rgba(255, 240, 210, 0.36), transparent 72%)`,
          }}
        />
      )}

      {/* Primary accessible interaction layer */}
      <button
        type="button"
        aria-pressed={flipped}
        aria-label={
          flipped
            ? `Show front of ${poem.title}`
            : `Flip ${poem.title} to read poem details and story`
        }
        onClick={onToggleFlip}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="absolute inset-0 z-20 cursor-pointer touch-pan-y bg-transparent focus-visible:outline-offset-[-4px]"
      />

      {/* Multi-slide navigation controls */}
      {isMulti && !flipped && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goSlide(-1);
            }}
            aria-label="Previous slide"
            className="absolute top-1/2 left-2 z-30 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#c8a46b]/40 bg-black/55 text-[#f4ecdc] backdrop-blur-md transition hover:border-[#c8a46b] hover:bg-black/80 lg:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goSlide(1);
            }}
            aria-label="Next slide"
            className="absolute top-1/2 right-2 z-30 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#c8a46b]/40 bg-black/55 text-[#f4ecdc] backdrop-blur-md transition hover:border-[#c8a46b] hover:bg-black/80 lg:inline-flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div
            className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#c8a46b]/30 bg-black/60 px-2.5 py-1 backdrop-blur-md"
            onClick={(e) => e.stopPropagation()}
          >
            {slides.map((s, idx) => {
              const active = idx === activeSlideIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1} of ${totalSlides}`}
                  aria-current={active ? 'true' : undefined}
                  className="flex h-5 w-5 items-center justify-center rounded-full"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      active
                        ? 'h-1.5 w-4 bg-[#c8a46b]'
                        : 'h-1.5 w-1.5 bg-white/45 hover:bg-white/80'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Double-tap heart burst animations (mobile) */}
      <AnimatePresence>
        {bursts.map((burst) => (
          <motion.div
            key={burst.id}
            initial={{ opacity: 0.95, scale: 0.4, y: 0 }}
            animate={{ opacity: 0, scale: 1.55, y: -36 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            style={{ left: burst.x, top: burst.y }}
          >
            <Heart className="h-16 w-16 fill-[#c8a46b] text-[#f7e8ca] drop-shadow-[0_0_24px_rgba(200,164,107,0.8)]" />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  const backFace = (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 scale-110 bg-cover bg-center"
        style={{
          backgroundImage: `url(${activeSlide.imageUrl})`,
          filter: 'blur(22px) brightness(0.4)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#07080e]/78 via-[#080a12]/84 to-[#05060b]/94"
      />

      <button
        type="button"
        aria-pressed={flipped}
        aria-label={`Flip back to poem ${poem.title}`}
        onClick={onToggleFlip}
        className="relative z-10 flex h-full w-full cursor-pointer flex-col justify-between p-6 text-left sm:p-8"
      >
        <div>
          <div className="flex items-center justify-between gap-2 border-b border-[#c8a46b]/25 pb-3">
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#e0c084] uppercase">
              {FRAME_LABELS[poem.frameVariant]}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-[#d4cdc2]">
              <Calendar className="h-3.5 w-3.5 text-[#c8a46b]" />
              {publishedDate}
            </span>
          </div>

          <h2 className="mt-5 font-serif-poem text-3xl leading-tight font-normal text-[#f6f1e8] sm:text-4xl">
            {poem.title}
          </h2>

          <div className="mt-3 h-px w-8 bg-[#c8a46b]/65" />
        </div>

        <div className="my-auto max-h-[58%] overflow-y-auto py-4 pr-1">
          {storyNotes.hasAny ? (
            <div className="space-y-5">
              {storyNotes.aboutPoem && (
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#c8a46b]/35 bg-[#c8a46b]/12 px-3 py-1">
                    <BookOpen className="h-3.5 w-3.5 text-[#c8a46b]" />
                    <span className="font-display-cinzel text-[10px] tracking-[0.18em] text-[#f0dec0] uppercase">
                      About the poem
                    </span>
                  </div>
                  <p className="font-serif-poem text-lg leading-relaxed whitespace-pre-line text-[#ece5d8] italic sm:text-xl">
                    {storyNotes.aboutPoem}
                  </p>
                </div>
              )}

              {storyNotes.aboutImage && (
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-400/10 px-3 py-1">
                    <ImageIcon className="h-3.5 w-3.5 text-cyan-200" />
                    <span className="font-display-cinzel text-[10px] tracking-[0.18em] text-cyan-100 uppercase">
                      About the image
                    </span>
                  </div>
                  <p className="font-serif-poem text-lg leading-relaxed whitespace-pre-line text-[#e1e8f2] italic sm:text-xl">
                    {storyNotes.aboutImage}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="font-serif-poem text-lg text-[#c7c0b4] italic">
              No companion note accompanies this plate — the verse stands alone in stillness.
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#c8a46b]/25 pt-3.5 text-xs text-[#dbd4c8]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Heart
                className={`h-3.5 w-3.5 ${
                  poem.viewerHasLiked ? 'fill-[#c8a46b] text-[#c8a46b]' : 'text-[#c8a46b]'
                }`}
              />
              <span className="font-mono tabular-nums">{poem.likesCount}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-cyan-200" />
              <span className="font-mono tabular-nums">{poem.commentsCount}</span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 font-display-cinzel text-[10px] tracking-[0.18em] text-[#e0c084] uppercase">
            <RotateCw className="h-3.5 w-3.5" />
            Return
          </span>
        </div>
      </button>
    </div>
  );

  return (
    <motion.div
      initial={false}
      animate={
        reducedMotion
          ? { opacity: 1 }
          : {
              opacity: isActive ? 1 : 0.72,
              scale: isActive ? 1 : 0.96,
            }
      }
      transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="perspective-stage relative"
      style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
    >
      <div
        className="h-full w-full transition-transform duration-200 ease-out"
        style={{
          transform:
            !flipped && isDesktop && !reducedMotion
              ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
              : 'none',
        }}
      >
        <FrameOverlay
          variant={poem.frameVariant}
          tone={activeSlide.tone}
          enablePerchAnchors={isActive}
          compact={compactFrame}
          className="h-full w-full"
        >
          {reducedMotion ? (
            <div className="relative h-full w-full">
              <div
                className={`absolute inset-0 transition-opacity duration-200 ${
                  flipped ? 'pointer-events-none opacity-0' : 'opacity-100'
                }`}
                aria-hidden={flipped}
              >
                {frontVisual}
              </div>
              <div
                className={`absolute inset-0 transition-opacity duration-200 ${
                  flipped ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
                aria-hidden={!flipped}
              >
                {backFace}
              </div>
            </div>
          ) : (
            <motion.div
              className="preserve-3d relative h-full w-full"
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                className="backface-hidden absolute inset-0 h-full w-full"
                style={{ pointerEvents: flipped ? 'none' : 'auto' }}
                aria-hidden={flipped}
              >
                {frontVisual}
              </div>

              <div
                className="backface-hidden absolute inset-0 h-full w-full"
                style={{
                  transform: 'rotateY(180deg)',
                  pointerEvents: flipped ? 'auto' : 'none',
                }}
                aria-hidden={!flipped}
              >
                {backFace}
              </div>
            </motion.div>
          )}
        </FrameOverlay>
      </div>
    </motion.div>
  );
};
