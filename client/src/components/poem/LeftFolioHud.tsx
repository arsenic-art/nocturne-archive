import React from 'react';
import { BookOpen, Feather, Gamepad2, Layers, MessageSquare, Sparkles } from 'lucide-react';
import { resolveStoryNotes, type Poem, type PoemComment } from '@shared/types';
import { FRAME_LABELS } from '@/components/frames/FrameOverlay';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

interface LeftFolioHudProps {
  poem: Poem;
  poemIndex: number;
  totalPoems: number;
  latestComment?: PoemComment;
  flipped: boolean;
  hiddenForDrawer: boolean;
  onFlipCard: () => void;
  onOpenComments: () => void;
  onSummonFlock: () => void;
  onJumpShelf: () => void;
}

/**
 * Editorial + RPG Codex-inspired left-margin folio HUD on wide desktop (>= 1280px).
 */
export const LeftFolioHud: React.FC<LeftFolioHudProps> = ({
  poem,
  poemIndex,
  totalPoems,
  latestComment,
  flipped,
  hiddenForDrawer,
  onFlipCard,
  onOpenComments,
  onSummonFlock,
  onJumpShelf,
}) => {
  const firstTone = poem.slides[0]?.tone ?? 'dark';
  const progressPct = Math.round(((poemIndex + 1) / Math.max(1, totalPoems)) * 100);
  const storyNotes = resolveStoryNotes(poem.story);
  const storySubtitle =
    storyNotes.aboutPoem && storyNotes.aboutImage
      ? 'About the poem & image'
      : storyNotes.aboutImage
        ? 'About the image'
        : 'About the poem';

  return (
    <aside
      aria-label="Active poem folio context"
      className={`pointer-events-none fixed top-1/2 left-16 z-20 hidden w-[270px] -translate-y-1/2 flex-col gap-4 transition-all duration-300 xl:flex 2xl:left-24 2xl:w-[305px] ${
        hiddenForDrawer ? '-translate-x-5 opacity-0' : 'translate-x-0 opacity-100'
      }`}
    >
      {/* Codex Chapter & RPG-style Progress Bar */}
      <div className="pointer-events-auto">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif-poem text-5xl font-light text-[#c8a46b]/90 tabular-nums">
              {String(poemIndex + 1).padStart(2, '0')}
            </span>
            <span className="font-mono text-[11px] tracking-[0.18em] text-[#dcd5c9] uppercase">
              / {String(totalPoems).padStart(2, '0')} ·{' '}
              {firstTone === 'light' ? 'Pale Dawn' : 'Nocturne'}
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-widest text-cyan-200 uppercase">
            CH.{poemIndex + 1}
          </span>
        </div>

        {/* Sleek Chapter Progress Gauge */}
        <div
          aria-hidden="true"
          className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/10"
        >
          <div
            className="h-full bg-gradient-to-r from-[#c8a46b] to-cyan-300 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h2 className="mt-3 font-serif-poem text-3xl leading-tight font-light text-[#f6f1e8]">
          {poem.title}
        </h2>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="rounded border border-[#c8a46b]/35 bg-[#0d1019]/85 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.16em] text-[#e6c890] uppercase">
            {FRAME_LABELS[poem.frameVariant]}
          </span>
          {poem.slides.length > 1 && (
            <span className="inline-flex items-center gap-1 rounded border border-cyan-300/30 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] tracking-wider text-cyan-200 uppercase">
              <Layers className="h-3 w-3" />
              {poem.slides.length} Plates
            </span>
          )}
        </div>
      </div>

      {/* Story / Codex Lore trigger */}
      {storyNotes.hasAny && (
        <CyberHudFrame active={flipped} className="pointer-events-auto w-full">
          <button
            type="button"
            onClick={onFlipCard}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 bg-[#0b0d16]/82 px-3.5 py-2.5 text-left backdrop-blur-md transition hover:bg-[#c8a46b]/14"
          >
            <span className="flex items-center gap-2.5">
              <BookOpen className="h-4 w-4 shrink-0 text-[#c8a46b]" />
              <span>
                <span className="block font-display-cinzel text-[10px] tracking-[0.18em] text-[#f3e3c3] uppercase">
                  {flipped ? 'Return to Verse' : 'Open Lore / Story'}
                </span>
                <span className="block font-mono text-[10px] text-[#c7c0b4]">
                  {storySubtitle}
                </span>
              </span>
            </span>
            <Sparkles className="h-3.5 w-3.5 text-[#c8a46b]/80 transition group-hover:text-[#c8a46b]" />
          </button>
        </CyberHudFrame>
      )}

      {/* Latest Margin Echo preview */}
      {latestComment && (
        <button
          type="button"
          onClick={onOpenComments}
          className="pointer-events-auto group cursor-pointer rounded-xl border border-white/12 bg-[#090b12]/78 p-3.5 text-left backdrop-blur-md transition hover:border-[#c8a46b]/55"
        >
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-cyan-200 uppercase">
              <MessageSquare className="h-3 w-3" />
              Latest Echo
            </span>
            <span className="font-mono text-[10px] text-[#e0c084] group-hover:underline">
              Open →
            </span>
          </div>
          <p className="line-clamp-3 font-serif-poem text-base leading-snug text-[#e2dbd0] italic">
            “{latestComment.text}”
          </p>
          <p className="mt-1.5 font-mono text-[10px] text-[#c2bbb0]">
            — {latestComment.author.username ?? 'Anonymous'}
          </p>
        </button>
      )}

      {/* Cyber-framed utility triggers: Stir Flock + Jump to Books & Games */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
        <CyberHudFrame>
          <button
            type="button"
            onClick={onSummonFlock}
            className="inline-flex cursor-pointer items-center gap-1.5 bg-[#0a0d15]/85 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-[#ded7cb] uppercase transition hover:text-[#f4e4c4]"
          >
            <Feather className="h-3 w-3 text-[#c8a46b]" />
            Stir Flock
          </button>
        </CyberHudFrame>

        <CyberHudFrame>
          <button
            type="button"
            onClick={onJumpShelf}
            className="inline-flex cursor-pointer items-center gap-1.5 bg-[#0a0d15]/85 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-cyan-200 uppercase transition hover:text-white"
          >
            <Gamepad2 className="h-3 w-3" />
            Shelf
          </button>
        </CyberHudFrame>
      </div>
    </aside>
  );
};
