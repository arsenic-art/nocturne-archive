import React, { useMemo } from 'react';
import type { Slide } from '@shared/types';
import { buildSlideSrcdoc } from '@/utils/slideSrcdoc';

interface ScaledSlideIframeProps {
  slide: Slide;
  poemTitle: string;
  slideIndex: number;
  totalSlides: number;
  stageWidth: number;
  stageHeight: number;
  hiddenFromScreenReaders?: boolean;
}

const NATIVE_WIDTH = 400;
const NATIVE_HEIGHT = 711;

/**
 * Renders a fixed 400x711 slide inside `<iframe sandbox="" srcdoc="...">`
 * and scales it to fill the exact stageWidth x stageHeight container edge-to-edge
 * with zero gaps, scrollbars, or postMessage logic.
 */
export const ScaledSlideIframe: React.FC<ScaledSlideIframeProps> = ({
  slide,
  poemTitle,
  slideIndex,
  totalSlides,
  stageWidth,
  stageHeight,
  hiddenFromScreenReaders = false,
}) => {
  const srcDoc = useMemo(() => buildSlideSrcdoc(slide), [slide]);
  const scaleX = stageWidth / NATIVE_WIDTH;
  const scaleY = stageHeight / NATIVE_HEIGHT;

  const descriptiveTitle =
    totalSlides > 1
      ? `${poemTitle} — slide ${slideIndex + 1} of ${totalSlides}`
      : `${poemTitle} — poem slide`;

  return (
    <div
      data-testid="scaled-slide-container"
      data-scale={scaleX.toFixed(4)}
      aria-hidden={hiddenFromScreenReaders || undefined}
      className="relative overflow-hidden bg-transparent"
      style={{
        width: `${stageWidth}px`,
        height: `${stageHeight}px`,
      }}
    >
      <div
        className="pointer-events-none absolute top-0 left-0"
        style={{
          width: `${NATIVE_WIDTH}px`,
          height: `${NATIVE_HEIGHT}px`,
          transform: `scale(${scaleX}, ${scaleY})`,
          transformOrigin: 'top left',
        }}
      >
        <iframe
          title={descriptiveTitle}
          srcDoc={srcDoc}
          sandbox=""
          scrolling="no"
          loading="eager"
          className="pointer-events-none block h-[711px] w-[400px] border-0 bg-transparent"
          tabIndex={-1}
        />
      </div>

      {/* Visually hidden plain text for accessibility and SEO */}
      <article className="sr-only" aria-label={descriptiveTitle}>
        <h3>{slide.tag || poemTitle}</h3>
        <p className="whitespace-pre-line">{slide.poemText}</p>
      </article>
    </div>
  );
};
