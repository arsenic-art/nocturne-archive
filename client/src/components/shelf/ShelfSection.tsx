import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, ArrowUp, BookOpen, Gamepad2, RefreshCw, RotateCw, Sparkles } from 'lucide-react';
import type { ShelfItem, ShelfKind } from '@shared/types';
import { shelfApi } from '@/services/shelfApi';
import { CyberHudFrame } from '@/components/ui/CyberFrame';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface ShelfSectionProps {
  onBackToTop: () => void;
}

const MotifGlyph: React.FC<{ motif: ShelfItem['motif']; color: string }> = ({
  motif,
  color,
}) => (
  <svg
    width="44"
    height="44"
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <circle cx="24" cy="24" r="21" stroke={color} strokeOpacity="0.28" strokeWidth="1" />
    {motif === 'labyrinth' && (
      <path
        d="M14 14h20v20H16V18h14v12H20v-8h6v4"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    )}
    {motif === 'hollow' && (
      <g stroke={color} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M16 14c-1 8 1 16 8 20 7-4 9-12 8-20-3 3-6 4-8 4s-5-1-8-4z" />
        <circle cx="20.5" cy="24" r="1.7" fill={color} />
        <circle cx="27.5" cy="24" r="1.7" fill={color} />
      </g>
    )}
    {motif === 'cathedral' && (
      <path
        d="M14 34V22l10-10 10 10v12M20 34v-8a4 4 0 0 1 8 0v8"
        stroke={color}
        strokeWidth="1.5"
      />
    )}
    {motif === 'neon' && (
      <g stroke={color} strokeWidth="1.5">
        <polygon points="24,11 36,18 36,30 24,37 12,30 12,18" />
        <path d="M18 22h12M18 27h8" />
      </g>
    )}
    {motif === 'mirror' && (
      <g stroke={color} strokeWidth="1.5">
        <ellipse cx="24" cy="24" rx="8" ry="12" />
        <path d="M20 19l8 10" strokeOpacity="0.7" />
      </g>
    )}
    {motif === 'blade' && (
      <g stroke={color} strokeWidth="1.5" strokeLinecap="round">
        <path d="M24 10v24M18 28h12M21 34h6" />
        <path d="M24 10l4 7-4 2-4-2 4-7z" fill={color} fillOpacity="0.2" />
      </g>
    )}
  </svg>
);

const ShelfCard: React.FC<{ item: ShelfItem; index: number }> = ({
  item,
  index,
}) => {
  const [flipped, setFlipped] = useState(false);
  const reducedMotion = useReducedMotion();
  const isBook = item.kind === 'book';

  return (
    <div className="perspective-stage h-[250px] w-full">
      <button
        type="button"
        aria-pressed={flipped}
        onClick={() => setFlipped((f) => !f)}
        className="preserve-3d relative h-full w-full cursor-pointer text-left transition-transform duration-500"
        style={{
          transform:
            !reducedMotion && flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front Face: Gilded Grimoire (Book) or Cyber Cartridge (Game) */}
        <div
          className={`backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden border p-4 transition hover:-translate-y-0.5 ${
            isBook
              ? 'rounded-r-xl rounded-l-[4px] border-[#c8a46b]/35 bg-gradient-to-br from-[#0e111b] via-[#0a0c14] to-[#08090f]'
              : 'rounded-xl border-cyan-300/30 bg-gradient-to-br from-[#0b101b] via-[#090c16] to-[#06080f]'
          }`}
          style={{
            boxShadow: `0 14px 36px rgba(0,0,0,0.55), inset 0 0 24px ${item.accentHex}12`,
          }}
        >
          {/* Book spine binding ridge vs Game cartridge corner chamfer */}
          {isBook ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 left-0 w-2 border-r border-[#c8a46b]/30 bg-[#c8a46b]/12"
            />
          ) : (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 h-5 w-5 border-b border-l border-cyan-300/45 bg-cyan-300/10"
            />
          )}

          {/* Top Telemetry Bar */}
          <div className={`flex items-center justify-between gap-2 ${isBook ? 'pl-2' : ''}`}>
            <span
              className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] tracking-[0.16em] uppercase ${
                isBook
                  ? 'border border-[#c8a46b]/30 bg-[#c8a46b]/10 text-[#e8d1a7]'
                  : 'border border-cyan-300/30 bg-cyan-400/10 text-cyan-200'
              }`}
            >
              {isBook ? (
                <BookOpen className="h-3 w-3" />
              ) : (
                <Gamepad2 className="h-3 w-3" />
              )}
              {isBook
                ? `Tome // ${String(index + 1).padStart(2, '0')}`
                : `Cartridge // ${String(index + 1).padStart(2, '0')}`}
            </span>

            <span className="font-mono text-[10px] tracking-wider text-[#cfc8bc]">
              {item.year}
            </span>
          </div>

          {/* Center Emblem & Title */}
          <div className={`my-auto flex items-center gap-3.5 ${isBook ? 'pl-2' : ''}`}>
            <MotifGlyph motif={item.motif} color={item.accentHex} />
            <div className="min-w-0">
              <p className="truncate font-mono text-[10px] tracking-wider text-[#bdb6aa] uppercase">
                {item.genreTag}
              </p>
              <h3 className="mt-0.5 line-clamp-2 font-serif-poem text-2xl leading-tight text-[#f6f1e8]">
                {item.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#cfc8bc]">{item.creator}</p>
            </div>
          </div>

          {/* Bottom Quote & Status */}
          <div
            className={`flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 ${
              isBook ? 'pl-2' : ''
            }`}
          >
            <span className="truncate font-mono text-[10px] tracking-wider text-[#e2c691] uppercase">
              {item.statusLabel}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-cyan-200/90 uppercase">
              <Sparkles className="h-3 w-3" />
              Note
            </span>
          </div>
        </div>

        {/* Back Face: Personal Reflection & Favorite Line */}
        <div
          className={`backface-hidden absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl border p-4 ${
            isBook ? 'border-[#c8a46b]/55' : 'border-cyan-300/50'
          } bg-[#090b12]/95`}
          style={{
            transform: reducedMotion ? undefined : 'rotateY(180deg)',
            opacity: reducedMotion ? (flipped ? 1 : 0) : 1,
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <span className="truncate font-serif-poem text-lg text-[#f6f1e8]">
              {item.title}
            </span>
            <span className="font-mono text-[10px] tracking-widest text-[#e2c691]">
              {'★'.repeat(item.rating)}
            </span>
          </div>

          <div className="my-auto space-y-2 py-2">
            <p className="font-serif-poem text-sm leading-snug text-[#e2c691] italic">
              {item.quote}
            </p>
            <p className="text-xs leading-relaxed text-[#dbd4c8]">
              {item.reflection}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[10px] text-[#bdb6aa] uppercase">
            <span>{item.creator}</span>
            <span className="inline-flex items-center gap-1 text-[#e2c691]">
              <RotateCw className="h-3 w-3" />
              Flip
            </span>
          </div>
        </div>
      </button>
    </div>
  );
};

export const ShelfSection: React.FC<ShelfSectionProps> = ({ onBackToTop }) => {
  const [filter, setFilter] = useState<'all' | ShelfKind>('all');
  const [allItems, setAllItems] = useState<ShelfItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShelf = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await shelfApi.listShelfItems();
      setAllItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shelf items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShelf();
  }, [loadShelf]);

  const items =
    filter === 'all'
      ? allItems
      : allItems.filter((i) => i.kind === filter);

  return (
    <section
      data-section-type="shelf"
      aria-labelledby="shelf-heading"
      className="relative flex h-[100dvh] w-full shrink-0 snap-start snap-always flex-col overflow-hidden px-4 pt-18 pb-6 sm:px-6 lg:px-14"
    >
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col">
        {/* Header + Filter Controls */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[#c8a46b]/20 pb-4">
          <div>
            <p className="font-mono text-[11px] tracking-[0.2em] text-cyan-200 uppercase">
              Curiosities Codex // Tomes &amp; Realms
            </p>
            <h2
              id="shelf-heading"
              className="mt-1 font-serif-poem text-3xl font-light text-[#f6f1e8] sm:text-4xl"
            >
              Books Read &amp; Games Enjoyed
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'book', label: 'Books Read' },
                { id: 'game', label: 'Games Enjoyed' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <CyberHudFrame key={tab.id} active={active}>
                  <button
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    aria-pressed={active}
                    className={`cursor-pointer px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase transition ${
                      active
                        ? 'bg-[#c8a46b]/22 text-[#f7ebd2]'
                        : 'bg-[#0b0e17]/85 text-[#d4cdc2] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                </CyberHudFrame>
              );
            })}

            <CyberHudFrame>
              <button
                type="button"
                onClick={onBackToTop}
                className="inline-flex cursor-pointer items-center gap-1.5 bg-[#0b0e17]/85 px-3 py-1.5 font-mono text-[11px] tracking-[0.14em] text-[#e2c691] uppercase transition hover:bg-[#c8a46b]/15"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Top
              </button>
            </CyberHudFrame>
          </div>
        </div>

        {/* Scrollable inner card grid inside the snap section */}
        {loading ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="h-[250px] animate-pulse rounded-xl border border-white/10 bg-[#0c0f18]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-rose-400/30 bg-[#0b0d15]/85 p-8 text-center">
            <AlertTriangle className="h-7 w-7 text-rose-300" />
            <p className="mt-2 font-serif-poem text-2xl text-[#f6f1e8]">
              Could not load shelf
            </p>
            <p className="mt-1 text-xs text-[#cfc8bc]">{error}</p>
            <button
              type="button"
              onClick={() => void loadShelf()}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#c8a46b]/55 bg-[#c8a46b]/18 px-4 py-1.5 font-mono text-xs text-[#f7ebd2] uppercase hover:bg-[#c8a46b]/28"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#c8a46b]/20 bg-[#0b0d15]/75 p-8 text-center">
            <p className="font-serif-poem text-2xl text-[#e8e1d5] italic">
              No {filter === 'all' ? 'books or games' : filter === 'book' ? 'books' : 'games'} catalogued yet.
            </p>
            <Link
              to="/admin"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#c8a46b]/50 bg-[#c8a46b]/16 px-4 py-1.5 font-mono text-xs text-[#f7ebd2] uppercase hover:bg-[#c8a46b]/28"
            >
              Add in Admin
            </Link>
          </div>
        ) : (
          <motion.div
            layout
            className="grid min-h-0 flex-1 grid-cols-1 content-start items-start gap-4 overflow-y-auto pr-1 pb-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {items.map((item, idx) => (
              <ShelfCard key={item.id} item={item} index={idx} />
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
};
