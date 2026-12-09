import React, { useState } from 'react';
import type { PoemSummary } from '@shared/types';
import { FRAME_LABELS } from '@/components/frames/FrameOverlay';

interface VerticalChapterRailProps {
  poems: PoemSummary[];
  activePoemIndex: number; // -1 for Hero
  activeSection?: 'hero' | 'poem' | 'shelf';
  onSelectIndex: (idx: number) => void;
  onJumpShelf?: () => void;
}

export const VerticalChapterRail: React.FC<VerticalChapterRailProps> = ({
  poems,
  activePoemIndex,
  activeSection = 'hero',
  onSelectIndex,
  onJumpShelf,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <nav
      aria-label="Folio chapter navigation"
      className="fixed top-1/2 left-4 z-30 hidden -translate-y-1/2 flex-col items-center gap-2.5 lg:flex"
    >
      {/* Hero dot */}
      <div className="relative flex items-center">
        <button
          type="button"
          onClick={() => onSelectIndex(-1)}
          onMouseEnter={() => setHoveredIdx(-1)}
          onMouseLeave={() => setHoveredIdx(null)}
          aria-label="Scroll to Hero"
          aria-current={activePoemIndex === -1 ? 'true' : undefined}
          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full"
        >
          <span
            className={`block rounded-full transition-all duration-300 ${
              activePoemIndex === -1
                ? 'h-2.5 w-2.5 bg-[#c8a46b] shadow-[0_0_12px_rgba(200,164,107,0.75)]'
                : 'h-1.5 w-1.5 bg-[#c8a46b]/45 hover:scale-125 hover:bg-[#c8a46b]'
            }`}
          />
        </button>

        {hoveredIdx === -1 && (
          <div className="pointer-events-none absolute left-9 rounded-lg border border-[#c8a46b]/35 bg-[#090b13]/95 px-3 py-1.5 whitespace-nowrap shadow-xl backdrop-blur-md">
            <p className="font-mono text-[10px] tracking-[0.18em] text-[#c8a46b] uppercase">
              00 // Prelude
            </p>
            <p className="font-serif-poem text-sm text-[#f4efe6]">Gallery Entrance</p>
          </div>
        )}
      </div>

      <span aria-hidden="true" className="h-4 w-px bg-[#c8a46b]/25" />

      {/* Poem nodes */}
      {poems.map((poem, idx) => {
        const isActive = idx === activePoemIndex;
        const isHovered = hoveredIdx === idx;
        return (
          <div key={poem.id} className="relative flex items-center">
            <button
              type="button"
              onClick={() => onSelectIndex(idx)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              aria-label={`Jump to poem ${idx + 1}: ${poem.title}`}
              aria-current={isActive ? 'true' : undefined}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-5 w-1.5 bg-[#c8a46b] shadow-[0_0_12px_rgba(200,164,107,0.75)]'
                    : 'h-1.5 w-1.5 bg-[#c8a46b]/40 hover:scale-125 hover:bg-[#c8a46b]/90'
                }`}
              />
            </button>

            {isHovered && (
              <div className="pointer-events-none absolute left-9 z-40 flex items-center gap-3 rounded-xl border border-[#c8a46b]/40 bg-[#090b13]/95 p-2 pr-4 shadow-[0_16px_40px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                <img
                  src={poem.coverThumbUrl}
                  alt=""
                  className="h-14 w-8 rounded object-cover"
                />
                <div className="whitespace-nowrap">
                  <p className="font-mono text-[10px] tracking-[0.16em] text-[#e0c084] uppercase">
                    {String(idx + 1).padStart(2, '0')} · {FRAME_LABELS[poem.frameVariant]}
                  </p>
                  <p className="font-serif-poem text-base text-[#f6f1e8]">
                    {poem.title}
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {onJumpShelf && (
        <>
          <span aria-hidden="true" className="h-4 w-px bg-cyan-300/30" />
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={onJumpShelf}
              onMouseEnter={() => setHoveredIdx(999)}
              onMouseLeave={() => setHoveredIdx(null)}
              aria-label="Jump to Books Read & Games Enjoyed"
              aria-current={activeSection === 'shelf' ? 'true' : undefined}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full"
            >
              <span
                className={`block rotate-45 transition-all duration-300 ${
                  activeSection === 'shelf'
                    ? 'h-3 w-3 bg-cyan-300 shadow-[0_0_12px_rgba(111,224,245,0.8)]'
                    : 'h-2 w-2 bg-cyan-300/55 hover:scale-125 hover:bg-cyan-300'
                }`}
              />
            </button>

            {hoveredIdx === 999 && (
              <div className="pointer-events-none absolute left-9 rounded-lg border border-cyan-300/40 bg-[#090b13]/95 px-3 py-1.5 whitespace-nowrap shadow-xl backdrop-blur-md">
                <p className="font-mono text-[10px] tracking-[0.18em] text-cyan-200 uppercase">
                  Codex // Tomes &amp; Realms
                </p>
                <p className="font-serif-poem text-sm text-[#f4efe6]">
                  Books &amp; Games
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </nav>
  );
};
