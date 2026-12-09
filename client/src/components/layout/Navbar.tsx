import React from 'react';
import { BookOpen, Feather, Flame, Gamepad2, LayoutGrid, Volume2, VolumeX } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

interface NavbarProps {
  activeSection: 'hero' | 'poem' | 'shelf';
  activePoemIndex: number;
  totalPoems: number;
  audioEnabled: boolean;
  spotlightEnabled: boolean;
  onToggleAudio: () => void;
  onToggleSpotlight: () => void;
  onJumpHero: () => void;
  onJumpShelf: () => void;
  onOpenIndex: () => void;
}

/**
 * Translucent overlaying header — hovers subtly over the top stage edge
 * without reserving space away from the full-height poem card.
 */
export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  activePoemIndex,
  totalPoems,
  audioEnabled,
  spotlightEnabled,
  onToggleAudio,
  onToggleSpotlight,
  onJumpHero,
  onJumpShelf,
  onOpenIndex,
}) => {
  const showProgress =
    activeSection === 'poem' && activePoemIndex >= 0 && totalPoems > 0;

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-40 bg-gradient-to-b from-[#07070b]/72 via-[#07070b]/35 to-transparent backdrop-blur-[3px]">
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-2 px-2.5 sm:h-14 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onJumpHero}
          className="pointer-events-auto group inline-flex min-w-0 cursor-pointer items-center gap-2 text-left text-[#eae5dc] transition hover:text-[#e6c893]"
        >
          <CyberHudFrame>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-[#0e111b]/85 text-[#c8a46b] transition group-hover:bg-[#c8a46b]/14 sm:h-8 sm:w-8">
              <Feather className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </CyberHudFrame>
          <span className="hidden truncate font-display-cinzel text-xs tracking-[0.18em] uppercase sm:inline sm:text-sm">
            {SITE_CONFIG.galleryName}
          </span>
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5">
          {showProgress && (
            <span
              aria-live="polite"
              className="rounded border border-[#c8a46b]/35 bg-[#0d1019]/82 px-2 py-1 font-mono text-[10px] tracking-[0.14em] text-[#efe4d0] tabular-nums sm:px-2.5 sm:text-[11px]"
            >
              {String(activePoemIndex + 1).padStart(2, '0')}/
              {String(totalPoems).padStart(2, '0')}
            </span>
          )}

          <CyberHudFrame active={activeSection === 'shelf'}>
            <button
              type="button"
              onClick={onJumpShelf}
              aria-label="Books Read and Games Enjoyed"
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 font-mono text-[10px] tracking-[0.12em] uppercase transition sm:h-8 sm:px-3 ${
                activeSection === 'shelf'
                  ? 'bg-[#c8a46b]/25 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/82 text-[#e2dbd0] hover:bg-[#c8a46b]/14'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[#c8a46b]" />
              <Gamepad2 className="hidden h-3.5 w-3.5 text-cyan-200 sm:inline" />
              <span className="hidden lg:inline">Codex &amp; Games</span>
              <span className="hidden sm:inline lg:hidden">Shelf</span>
            </button>
          </CyberHudFrame>

          <CyberHudFrame active={spotlightEnabled} className="hidden lg:inline-flex">
            <button
              type="button"
              onClick={onToggleSpotlight}
              aria-pressed={spotlightEnabled}
              aria-label={spotlightEnabled ? 'Disable lantern spotlight' : 'Enable lantern spotlight'}
              title="Lantern Spotlight"
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 font-mono text-[10px] tracking-[0.14em] uppercase transition ${
                spotlightEnabled
                  ? 'bg-[#c8a46b]/25 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/82 text-[#dcd5c9] hover:bg-[#c8a46b]/14'
              }`}
            >
              <Flame className={`h-3.5 w-3.5 ${spotlightEnabled ? 'text-[#c8a46b]' : ''}`} />
              <span>Lantern</span>
            </button>
          </CyberHudFrame>

          <CyberHudFrame active={audioEnabled}>
            <button
              type="button"
              data-audio-toggle="true"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute background music' : 'Play background music'}
              title={audioEnabled ? 'Mute Music' : 'Play Soothing Ambient Music'}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2 font-mono text-[10px] tracking-[0.12em] uppercase transition sm:h-8 sm:px-3 ${
                audioEnabled
                  ? 'bg-[#c8a46b]/25 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/82 text-[#dcd5c9] hover:bg-[#c8a46b]/14'
              }`}
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#c8a46b]" />
                  <span className="hidden h-3 items-end gap-[2px] sm:flex" aria-hidden="true">
                    <span className="w-[2px] animate-pulse bg-[#c8a46b]" style={{ height: '65%' }} />
                    <span className="w-[2px] animate-pulse bg-cyan-300" style={{ height: '100%', animationDelay: '150ms' }} />
                    <span className="w-[2px] animate-pulse bg-[#c8a46b]" style={{ height: '45%', animationDelay: '300ms' }} />
                  </span>
                </>
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">{audioEnabled ? 'Music On' : 'Music'}</span>
            </button>
          </CyberHudFrame>

          <CyberHudFrame>
            <button
              type="button"
              onClick={onOpenIndex}
              aria-label="Open poem index"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 bg-[#0d1019]/85 px-2 font-display-cinzel text-[10px] tracking-[0.14em] text-[#f5e8cf] uppercase transition hover:bg-[#c8a46b]/18 sm:h-8 sm:px-3 sm:text-[11px]"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#c8a46b]" />
              <span>Index</span>
            </button>
          </CyberHudFrame>
        </div>
      </div>
    </header>
  );
};
