import React from 'react';
import { BookOpen, Feather, Flame, Gamepad2, LayoutGrid, Volume2, VolumeX } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

interface NavbarProps {
  activeSection: 'hero' | 'poem' | 'shelf';
  activePoemIndex: number; // -1 when not on a poem
  totalPoems: number;
  audioEnabled: boolean;
  spotlightEnabled: boolean;
  onToggleAudio: () => void;
  onToggleSpotlight: () => void;
  onJumpHero: () => void;
  onJumpShelf: () => void;
  onOpenIndex: () => void;
}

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
    <header className="fixed top-0 right-0 left-0 z-40 border-b border-[#c8a46b]/20 bg-[#07070b]/82 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onJumpHero}
          className="group inline-flex cursor-pointer items-center gap-2.5 text-left text-[#eae5dc] transition hover:text-[#e6c893]"
        >
          <CyberHudFrame>
            <span className="flex h-8 w-8 items-center justify-center bg-[#0e111b] text-[#c8a46b] transition group-hover:bg-[#c8a46b]/12">
              <Feather className="h-4 w-4" />
            </span>
          </CyberHudFrame>
          <span className="font-display-cinzel text-xs tracking-[0.18em] uppercase sm:text-sm">
            {SITE_CONFIG.galleryName}
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {showProgress && (
            <span
              aria-live="polite"
              className="rounded border border-[#c8a46b]/35 bg-[#0d1019]/90 px-2.5 py-1 font-mono text-[11px] tracking-[0.16em] text-[#efe4d0] tabular-nums"
            >
              {String(activePoemIndex + 1).padStart(2, '0')}/
              {String(totalPoems).padStart(2, '0')}
            </span>
          )}

          {/* Books & Games Shelf jump button */}
          <CyberHudFrame active={activeSection === 'shelf'}>
            <button
              type="button"
              onClick={onJumpShelf}
              aria-label="Books Read and Games Enjoyed"
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 font-mono text-[10px] tracking-[0.14em] uppercase transition sm:px-3 ${
                activeSection === 'shelf'
                  ? 'bg-[#c8a46b]/22 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/88 text-[#e2dbd0] hover:bg-[#c8a46b]/14'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[#c8a46b]" />
              <Gamepad2 className="hidden h-3.5 w-3.5 text-cyan-200 sm:inline" />
              <span className="hidden md:inline">Codex &amp; Games</span>
              <span className="md:hidden">Shelf</span>
            </button>
          </CyberHudFrame>

          {/* Desktop Lantern Spotlight toggle */}
          <CyberHudFrame active={spotlightEnabled} className="hidden lg:inline-flex">
            <button
              type="button"
              onClick={onToggleSpotlight}
              aria-pressed={spotlightEnabled}
              aria-label={spotlightEnabled ? 'Disable lantern spotlight' : 'Enable lantern spotlight'}
              title="Lantern Spotlight"
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 font-mono text-[10px] tracking-[0.14em] uppercase transition ${
                spotlightEnabled
                  ? 'bg-[#c8a46b]/22 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/88 text-[#dcd5c9] hover:bg-[#c8a46b]/14'
              }`}
            >
              <Flame className={`h-3.5 w-3.5 ${spotlightEnabled ? 'text-[#c8a46b]' : ''}`} />
              <span>Lantern</span>
            </button>
          </CyberHudFrame>

          {/* Background Music toggle */}
          <CyberHudFrame active={audioEnabled}>
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute background music' : 'Play background music'}
              title={audioEnabled ? 'Mute Music' : 'Play Soothing Ambient Music'}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-2.5 font-mono text-[10px] tracking-[0.14em] uppercase transition sm:px-3 ${
                audioEnabled
                  ? 'bg-[#c8a46b]/22 text-[#f7ebd2]'
                  : 'bg-[#0d1019]/88 text-[#dcd5c9] hover:bg-[#c8a46b]/14'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#c8a46b]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{audioEnabled ? 'Music On' : 'Music'}</span>
            </button>
          </CyberHudFrame>

          {/* Index overlay button */}
          <CyberHudFrame>
            <button
              type="button"
              onClick={onOpenIndex}
              aria-label="Open poem index"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 bg-[#0d1019]/92 px-2.5 font-display-cinzel text-[11px] tracking-[0.16em] text-[#f5e8cf] uppercase transition hover:bg-[#c8a46b]/18 sm:px-3"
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
