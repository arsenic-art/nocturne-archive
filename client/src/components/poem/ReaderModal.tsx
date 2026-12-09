import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { Poem } from '@shared/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface ReaderModalProps {
  open: boolean;
  poem: Poem | null;
  onClose: () => void;
}

const STORAGE_KEY = 'nq_reader_font_step';
const DESKTOP_SIZES = [22, 26, 31, 36] as const;
const MOBILE_SIZES = [20, 24, 29, 34] as const;

function readInitialStep(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw !== null ? Number(raw) : 0;
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 3) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return 0;
}

/**
 * Full-screen native DOM Reader Mode:
 * - Supports Ctrl +/- and pinch-zoom natively
 * - 34ch centered column, Cormorant Garamond italic 500, line-height 1.7
 * - Tone-matched >= 7:1 contrast over blurred poem background image
 * - 4-step A-/A+ font sizing saved to localStorage
 * - Renders at z-[60] above ravens while music continues beneath
 */
export const ReaderModal: React.FC<ReaderModalProps> = ({
  open,
  poem,
  onClose,
}) => {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState<number>(readInitialStep);
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(step));
    } catch {
      // Ignore storage errors
    }
  }, [step]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const fontSizePx = isNarrow ? MOBILE_SIZES[step] : DESKTOP_SIZES[step];
  const primarySlide = poem?.slides[0];
  const isLight = primarySlide?.tone === 'light';

  return (
    <AnimatePresence>
      {open && poem && primarySlide && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Reader view for ${poem.title}`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
          transition={{ duration: reducedMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[60] flex flex-col overflow-hidden"
        >
          {/* Blurred dimmed poem artwork backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 scale-110 bg-cover bg-center"
            style={{
              backgroundImage: `url(${primarySlide.imageUrl})`,
              filter: isLight
                ? 'blur(36px) brightness(0.95)'
                : 'blur(36px) brightness(0.32)',
            }}
          />

          {/* Tone-matched high-contrast veil (>= 7:1 contrast guaranteed) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isLight
                ? 'linear-gradient(180deg, rgba(226, 238, 254, 0.90) 0%, rgba(210, 227, 250, 0.94) 100%)'
                : 'linear-gradient(180deg, rgba(7, 8, 15, 0.84) 0%, rgba(5, 6, 12, 0.92) 100%)',
            }}
          />

          {/* Top sticky Reader toolbar */}
          <div
            className={`relative z-10 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md sm:px-8 ${
              isLight
                ? 'border-[#162447]/15 bg-[#dce9fb]/75 text-[#08122b]'
                : 'border-[#c8a46b]/20 bg-[#07080f]/75 text-[#f4f1ea]'
            }`}
          >
            <span className="font-mono text-[11px] tracking-[0.18em] uppercase">
              Reader Mode · {fontSizePx}px
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                aria-label="Decrease text size"
                className={`inline-flex h-9 min-w-[40px] cursor-pointer items-center justify-center rounded-lg border px-2.5 font-mono text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
                  isLight
                    ? 'border-[#162447]/30 bg-white/55 text-[#08122b] hover:bg-white/85'
                    : 'border-[#c8a46b]/35 bg-[#0f1320] text-[#f4efe6] hover:border-[#c8a46b]'
                }`}
              >
                A-
              </button>

              <button
                type="button"
                onClick={() => setStep((s) => Math.min(3, s + 1))}
                disabled={step === 3}
                aria-label="Increase text size"
                className={`inline-flex h-9 min-w-[40px] cursor-pointer items-center justify-center rounded-lg border px-2.5 font-mono text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
                  isLight
                    ? 'border-[#162447]/30 bg-white/55 text-[#08122b] hover:bg-white/85'
                    : 'border-[#c8a46b]/35 bg-[#0f1320] text-[#f4efe6] hover:border-[#c8a46b]'
                }`}
              >
                A+
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close reader mode"
                className={`ml-1 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition ${
                  isLight
                    ? 'border-[#162447]/30 bg-white/55 text-[#08122b] hover:bg-white/85'
                    : 'border-[#c8a46b]/35 bg-[#0f1320] text-[#f4efe6] hover:border-[#c8a46b]'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable native text reading canvas (zoom-friendly) */}
          <div className="relative z-10 flex-1 overflow-y-auto px-5 py-10 sm:px-8 sm:py-14">
            <article
              data-testid="reader-mode-article"
              className="mx-auto w-full"
              style={{ maxWidth: '34ch' }}
            >
              <header className="mb-8">
                <h1
                  className={`font-serif-poem text-3xl leading-tight font-medium sm:text-4xl ${
                    isLight ? 'text-[#08122b]' : 'text-[#f6f1e8]'
                  }`}
                >
                  {poem.title}
                </h1>
                <div
                  className={`mt-3 h-px w-10 ${
                    isLight ? 'bg-[#162447]/45' : 'bg-[#c8a46b]/65'
                  }`}
                />
              </header>

              <div className="space-y-8">
                {poem.slides.map((slide, idx) => (
                  <div key={slide.id}>
                    {poem.slides.length > 1 && (
                      <div className="mb-4 flex items-center gap-3">
                        <span
                          className={`font-mono text-[11px] tracking-[0.2em] uppercase ${
                            isLight ? 'text-[#1b2f5e]' : 'text-[#e0c084]'
                          }`}
                        >
                          Slide {String(idx + 1).padStart(2, '0')} /{' '}
                          {String(poem.slides.length).padStart(2, '0')}
                        </span>
                        <span
                          className={`h-px flex-1 ${
                            isLight ? 'bg-[#162447]/20' : 'bg-[#c8a46b]/25'
                          }`}
                        />
                      </div>
                    )}

                    <p
                      data-testid="reader-mode-text"
                      className={`font-serif-poem italic ${
                        isLight ? 'text-[#08122b]' : 'text-[#f4f1ea]'
                      }`}
                      style={{
                        fontSize: `${fontSizePx}px`,
                        fontWeight: 500,
                        lineHeight: 1.7,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {slide.poemText}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
