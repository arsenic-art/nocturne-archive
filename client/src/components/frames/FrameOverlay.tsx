import React from 'react';
import type { FrameVariant, SlideTone } from '@shared/types';

interface FrameOverlayProps {
  variant: FrameVariant;
  tone?: SlideTone;
  children: React.ReactNode;
  enablePerchAnchors?: boolean;
  compact?: boolean;
  className?: string;
}

export const FRAME_LABELS: Record<FrameVariant, string> = {
  'obsidian-geo': 'Obsidian Geometry',
  'ink-bloom': 'Ink & Nebula',
  'gilded-deco': 'Gilded Art Deco',
  'thorn-briar': 'Briar & Thorn',
  'eclipse-celestial': 'Celestial Eclipse',
};

/**
 * Pure decorative abstract-art frame hugging the 9:16 poem slide edge-to-edge.
 * No phone/tablet bezel or notch — ornamental corners, hairline gold borders,
 * and subtle glow only.
 */
export const FrameOverlay: React.FC<FrameOverlayProps> = ({
  variant,
  tone = 'dark',
  children,
  enablePerchAnchors = false,
  compact = false,
  className = '',
}) => {
  const isLight = tone === 'light';
  const primary = isLight ? '#d8b77c' : '#c8a46b';
  const secondary = isLight ? '#8ea8d8' : '#6377ab';
  const glowColor = isLight
    ? 'rgba(182, 210, 246, 0.20)'
    : 'rgba(200, 164, 107, 0.16)';

  const cornerScale = compact ? 0.78 : 1;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        boxShadow: `0 22px 64px rgba(0, 0, 0, 0.76), 0 0 34px ${glowColor}`,
      }}
    >
      {/* Top-corner perch anchors for the raven layer */}
      {enablePerchAnchors && (
        <>
          <span
            data-raven-perch="frame-corner"
            data-raven-perch-id="frame-right"
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 right-5 z-30 h-2 w-4"
          />
          <span
            data-raven-perch="frame-corner"
            data-raven-perch-id="frame-left"
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 left-5 z-30 h-2 w-4"
          />
        </>
      )}

      {/* Inner 9:16 slide fills edge-to-edge with zero gap */}
      <div className="relative z-10 h-full w-full overflow-hidden rounded-[2px]">
        {children}
      </div>

      {/* Hairline gold perimeter hugging the slide edge-to-edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[2px]"
        style={{
          border: `1px solid ${isLight ? 'rgba(216, 183, 124, 0.55)' : 'rgba(200, 164, 107, 0.42)'}`,
          boxShadow: `inset 0 0 18px ${isLight ? 'rgba(255,255,255,0.08)' : 'rgba(200,164,107,0.08)'}`,
        }}
      />

      {/* Abstract-art SVG ornament layer hugging the perimeter */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 711"
        preserveAspectRatio="none"
        className="animate-frame-shimmer pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={`frame-grad-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.95" />
            <stop offset="50%" stopColor={secondary} stopOpacity="0.6" />
            <stop offset="100%" stopColor={primary} stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {variant === 'obsidian-geo' && (
          <g
            fill="none"
            stroke={`url(#frame-grad-${variant})`}
            strokeLinecap="square"
            transform={`translate(${200 * (1 - cornerScale)}, ${355.5 * (1 - cornerScale)}) scale(${cornerScale})`}
          >
            {/* Outer floating mitered corner chevrons */}
            <path d="M-5 34 V-5 H34 M366 -5 H405 V34 M-5 677 V716 H34 M366 716 H405 V677" strokeWidth="1.8" />
            {/* Inner geometric hairlines */}
            <path d="M6 26 V6 H26 M374 6 H394 V26 M6 685 V705 H26 M374 705 H394 V685" strokeWidth="0.9" opacity="0.7" />
            {/* Subtle corner diamond accents */}
            <polygon points="0,-9 5,-4 0,1 -5,-4" fill={primary} fillOpacity="0.85" stroke="none" />
            <polygon points="400,-9 405,-4 400,1 395,-4" fill={primary} fillOpacity="0.85" stroke="none" />
            <polygon points="0,710 5,715 0,720 -5,715" fill={primary} fillOpacity="0.85" stroke="none" />
            <polygon points="400,710 405,715 400,720 395,715" fill={primary} fillOpacity="0.85" stroke="none" />
          </g>
        )}

        {variant === 'ink-bloom' && (
          <g fill="none" stroke={`url(#frame-grad-${variant})`} strokeLinecap="round">
            {/* Calligraphic sweeping corner strokes */}
            <path d="M-4 42 C-6 10, 10 -6, 48 -3" strokeWidth="2.1" />
            <path d="M352 -3 C390 -6, 406 10, 404 42" strokeWidth="2.1" />
            <path d="M-4 669 C-6 701, 10 717, 48 714" strokeWidth="2.1" />
            <path d="M352 714 C390 717, 406 701, 404 669" strokeWidth="2.1" />
            {/* Delicate side ink wisps */}
            <path d="M-2 170 Q4 260 -1 355" strokeWidth="0.9" opacity="0.55" />
            <path d="M402 355 Q396 450 402 545" strokeWidth="0.9" opacity="0.55" />
            <circle cx="14" cy="10" r="2.2" fill={primary} fillOpacity="0.7" stroke="none" />
            <circle cx="386" cy="701" r="2.2" fill={primary} fillOpacity="0.7" stroke="none" />
            <circle cx="392" cy="8" r="1.4" fill={secondary} fillOpacity="0.7" stroke="none" />
            <circle cx="8" cy="703" r="1.4" fill={secondary} fillOpacity="0.7" stroke="none" />
          </g>
        )}

        {variant === 'gilded-deco' && (
          <g fill="none" stroke={`url(#frame-grad-${variant})`}>
            {/* Stepped Art Deco corner filigree */}
            <path d="M-5 44 V-5 H44" strokeWidth="1.6" />
            <path d="M-5 24 H18 V18 H24 V-5" strokeWidth="1.1" opacity="0.85" />
            <path d="M356 -5 H405 V44" strokeWidth="1.6" />
            <path d="M376 -5 V18 H382 V24 H405" strokeWidth="1.1" opacity="0.85" />
            <path d="M-5 667 V716 H44" strokeWidth="1.6" />
            <path d="M-5 687 H18 V693 H24 V716" strokeWidth="1.1" opacity="0.85" />
            <path d="M356 716 H405 V667" strokeWidth="1.6" />
            <path d="M376 716 V693 H382 V687 H405" strokeWidth="1.1" opacity="0.85" />
            {/* Thin side center ticks */}
            <line x1="-5" y1="355.5" x2="6" y2="355.5" strokeWidth="1.2" opacity="0.65" />
            <line x1="394" y1="355.5" x2="405" y2="355.5" strokeWidth="1.2" opacity="0.65" />
          </g>
        )}

        {variant === 'thorn-briar' && (
          <g fill="none" stroke={`url(#frame-grad-${variant})`} strokeLinecap="round">
            <path d="M-4 68 Q-9 22 10 -2 Q32 -9 74 -3" strokeWidth="1.8" />
            <path d="M326 -3 Q368 -9 390 -2 Q409 22 404 68" strokeWidth="1.8" />
            <path d="M-4 643 Q-9 689 10 713 Q32 720 74 714" strokeWidth="1.8" />
            <path d="M326 714 Q368 720 390 713 Q409 689 404 643" strokeWidth="1.8" />
            {/* Fine thorns */}
            <path d="M-3 36 L-12 28 M34 -4 L41 -12 M366 -4 L359 -12 M403 36 L412 28" strokeWidth="1.2" />
            <path d="M-3 675 L-12 683 M34 715 L41 723 M366 715 L359 723 M403 675 L412 683" strokeWidth="1.2" />
          </g>
        )}

        {variant === 'eclipse-celestial' && (
          <g fill="none" stroke={`url(#frame-grad-${variant})`}>
            {/* Corner orbital arcs — no center circle notch */}
            <path d="M-4 46 A 50 50 0 0 0 46 -4" strokeWidth="1.4" />
            <path d="M354 -4 A 50 50 0 0 0 404 46" strokeWidth="1.4" />
            <path d="M-4 665 A 50 50 0 0 1 46 715" strokeWidth="1.4" />
            <path d="M354 715 A 50 50 0 0 1 404 665" strokeWidth="1.4" />
            {/* Fine corner star crosshairs */}
            <path d="M-6 -6 H8 M-6 -6 V8" strokeWidth="1.6" />
            <path d="M406 -6 H392 M406 -6 V8" strokeWidth="1.6" />
            <path d="M-6 717 H8 M-6 717 V703" strokeWidth="1.6" />
            <path d="M406 717 H392 M406 717 V703" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="1.6" fill={primary} stroke="none" />
            <circle cx="386" cy="14" r="1.6" fill={primary} stroke="none" />
            <circle cx="14" cy="697" r="1.6" fill={primary} stroke="none" />
            <circle cx="386" cy="697" r="1.6" fill={primary} stroke="none" />
          </g>
        )}
      </svg>
    </div>
  );
};
