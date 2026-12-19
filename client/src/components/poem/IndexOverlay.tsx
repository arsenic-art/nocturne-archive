import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Feather, Heart, Layers, MessageSquare, X } from 'lucide-react';
import type { PoemSummary } from '@shared/types';
import { FRAME_LABELS } from '@/components/frames/FrameOverlay';
import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface IndexOverlayProps {
  open: boolean;
  poems: PoemSummary[];
  activeSlug: string | null;
  onSelectPoem: (slug: string) => void;
  onClose: () => void;
}

export const IndexOverlay: React.FC<IndexOverlayProps> = ({
  open,
  poems,
  activeSlug,
  onSelectPoem,
  onClose,
}) => {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#06070b]/94 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-label="Gallery Poem Index"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: reducedMotion ? 0 : 0.24 }}
            className="mx-auto flex h-full w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8"
          >
            <div className="mb-5 flex shrink-0 items-center justify-between border-b border-[#c8a46b]/22 pb-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.2em] text-cyan-200 uppercase">
                  Archive Index // {String(poems.length).padStart(2, '0')}{' '}
                  {poems.length === 1 ? 'Plate' : 'Plates'}
                </p>
                <h2 className="mt-1 font-serif-poem text-3xl text-[#f5efe6]">
                  Jump to a Poem
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close poem index"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#c8a46b]/40 bg-[#0e111b] text-[#f2eadc] transition hover:border-[#c8a46b]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {poems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                <Feather className="h-8 w-8 text-[#c8a46b]/70" />
                <p className="font-serif-poem text-2xl text-[#e8e1d5] italic">
                  The nocturnal folio is empty for now.
                </p>
              </div>
            ) : (
              <div className="grid min-h-0 flex-1 grid-cols-2 content-start items-start gap-4 overflow-y-auto pr-1 pb-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {poems.map((poem, idx) => {
                  const isActive = poem.slug === activeSlug;
                  return (
                    <button
                      key={poem.id}
                      type="button"
                      onClick={() => {
                        onSelectPoem(poem.slug);
                        onClose();
                      }}
                      className={`group relative block w-full self-start cursor-pointer overflow-hidden rounded-lg border text-left transition ${
                        isActive
                          ? 'border-[#c8a46b] ring-2 ring-[#c8a46b]/55'
                          : 'border-[#c8a46b]/25 bg-[#0b0d15] hover:-translate-y-0.5 hover:border-[#c8a46b]/70'
                      }`}
                    >
                      <div
                        className="relative w-full overflow-hidden"
                        style={{ aspectRatio: '9 / 16' }}
                      >
                        <ImageWithSkeleton
                          src={poem.coverThumbUrl}
                          alt={poem.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#06070b] via-[#06070b]/30 to-transparent" />

                        <div className="absolute top-2 right-2 left-2 flex items-center justify-between">
                          <span className="rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-widest text-[#e6c98e]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {poem.slideCount > 1 && (
                            <span className="inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-[#f0e9dd]">
                              <Layers className="h-3 w-3 text-[#c8a46b]" />
                              {poem.slideCount}
                            </span>
                          )}
                        </div>

                        <div className="absolute inset-x-0 bottom-0 p-2.5">
                          <p className="font-mono text-[9px] tracking-wider text-[#e0c188] uppercase">
                            {FRAME_LABELS[poem.frameVariant]}
                          </p>
                          <h3 className="mt-0.5 line-clamp-2 font-serif-poem text-base leading-tight text-[#f6f1e8]">
                            {poem.title}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] text-[#ddd6ca]">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3 w-3 text-[#c8a46b]" />
                              {poem.likesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="h-3 w-3 text-cyan-200" />
                              {poem.commentsCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
