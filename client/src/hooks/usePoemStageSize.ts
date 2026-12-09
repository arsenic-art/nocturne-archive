import { useEffect, useState } from 'react';

export interface StageSize {
  stageWidth: number;
  stageHeight: number;
  isDesktop: boolean;
  isCompactPhone: boolean;
  isShortViewport: boolean;
}

const ASPECT = 400 / 711;

function computeStageSize(commentsOpen: boolean): StageSize {
  if (typeof window === 'undefined') {
    return {
      stageWidth: 400,
      stageHeight: 711,
      isDesktop: true,
      isCompactPhone: false,
      isShortViewport: false,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDesktop = vw >= 1024;
  const isCompactPhone = vw < 520;
  const isShortViewport = vh < 560;

  if (isDesktop) {
    // Card uses ~100dvh minus small margin; header is translucent & overlays stage
    const verticalMargin = 20;
    const maxH = Math.max(360, vh - verticalMargin);
    const railReserve = 128;
    const drawerReserve = commentsOpen ? Math.min(430, vw * 0.36) : 0;
    const maxW = Math.max(240, vw - railReserve - drawerReserve - 36);

    let stageHeight = Math.floor(maxH);
    let stageWidth = Math.round(stageHeight * ASPECT);

    if (stageWidth > maxW) {
      stageWidth = Math.floor(maxW);
      stageHeight = Math.round(stageWidth / ASPECT);
    }

    return {
      stageWidth,
      stageHeight,
      isDesktop: true,
      isCompactPhone: false,
      isShortViewport,
    };
  }

  // Mobile (<520px edge-to-edge with thin frame) & Tablet/200%-zoomed desktop (<1024px)
  const horizontalPad = isCompactPhone ? 4 : 32;
  const verticalMargin = isCompactPhone ? 14 : 20;

  const maxW = Math.max(220, vw - horizontalPad);
  const maxH = Math.max(340, vh - verticalMargin);

  let stageWidth = Math.floor(maxW);
  let stageHeight = Math.round(stageWidth / ASPECT);

  if (stageHeight > maxH) {
    stageHeight = Math.floor(maxH);
    stageWidth = Math.round(stageHeight * ASPECT);
  }

  return {
    stageWidth,
    stageHeight,
    isDesktop: false,
    isCompactPhone,
    isShortViewport,
  };
}

export function usePoemStageSize(commentsOpen: boolean): StageSize {
  const [size, setSize] = useState<StageSize>(() => computeStageSize(commentsOpen));

  useEffect(() => {
    const update = () => setSize(computeStageSize(commentsOpen));
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, [commentsOpen]);

  return size;
}
