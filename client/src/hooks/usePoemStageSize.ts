import { useEffect, useState } from 'react';

export interface StageSize {
  stageWidth: number;
  stageHeight: number;
  isDesktop: boolean;
  isCompactPhone: boolean;
}

const ASPECT = 400 / 711;

function computeStageSize(commentsOpen: boolean): StageSize {
  if (typeof window === 'undefined') {
    return {
      stageWidth: 400,
      stageHeight: 711,
      isDesktop: true,
      isCompactPhone: false,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDesktop = vw >= 1024;
  const isCompactPhone = vw < 640;

  if (isDesktop) {
    // Leave 56px header + ~56px headroom above frame so ravens can perch cleanly on top
    const headerAndPerchRoom = 136;
    const maxH = Math.max(400, vh - headerAndPerchRoom);
    const railReserve = 144;
    const drawerReserve = commentsOpen ? Math.min(430, vw * 0.36) : 0;
    const maxW = Math.max(280, vw - railReserve - drawerReserve - 48);

    let stageHeight = Math.floor(maxH);
    let stageWidth = Math.round(stageHeight * ASPECT);

    if (stageWidth > maxW) {
      stageWidth = Math.floor(maxW);
      stageHeight = Math.round(stageWidth / ASPECT);
    }

    return { stageWidth, stageHeight, isDesktop: true, isCompactPhone: false };
  }

  // Mobile & Tablet (< 1024px)
  const horizontalPad = isCompactPhone ? 12 : 48;
  const verticalReserve = isCompactPhone ? 104 : 132;

  const maxW = Math.max(260, vw - horizontalPad);
  const maxH = Math.max(400, vh - verticalReserve);

  let stageWidth = Math.floor(maxW);
  let stageHeight = Math.round(stageWidth / ASPECT);

  if (stageHeight > maxH) {
    stageHeight = Math.floor(maxH);
    stageWidth = Math.round(stageHeight * ASPECT);
  }

  return { stageWidth, stageHeight, isDesktop: false, isCompactPhone };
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
