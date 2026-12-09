import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

export interface RavenDirectiveEvent {
  id: number;
  type: 'scatter' | 'like' | 'scroll-cross';
  originX: number;
  originY: number;
  direction?: 1 | -1;
}

interface RavenContextValue {
  directiveEvent: RavenDirectiveEvent | null;
  avoidCenterColumn: boolean;
  setAvoidCenterColumn: (avoid: boolean) => void;
  triggerScatter: (originX?: number, originY?: number) => void;
  triggerLikeFlourish: (originX?: number, originY?: number) => void;
  triggerScrollCross: (direction: 1 | -1) => void;
}

const RavenContext = createContext<RavenContextValue | null>(null);

export const RavenProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [directiveEvent, setDirectiveEvent] =
    useState<RavenDirectiveEvent | null>(null);
  const [avoidCenterColumn, setAvoidCenterColumn] = useState(false);
  const counterRef = useRef(0);

  const emit = useCallback(
    (
      type: RavenDirectiveEvent['type'],
      originX?: number,
      originY?: number,
      direction?: 1 | -1,
    ) => {
      counterRef.current += 1;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
      setDirectiveEvent({
        id: counterRef.current,
        type,
        originX: originX ?? vw * 0.5,
        originY: originY ?? vh * 0.45,
        direction,
      });
    },
    [],
  );

  const triggerScatter = useCallback(
    (originX?: number, originY?: number) => emit('scatter', originX, originY),
    [emit],
  );

  const triggerLikeFlourish = useCallback(
    (originX?: number, originY?: number) => emit('like', originX, originY),
    [emit],
  );

  const triggerScrollCross = useCallback(
    (direction: 1 | -1) => emit('scroll-cross', undefined, undefined, direction),
    [emit],
  );

  return (
    <RavenContext.Provider
      value={{
        directiveEvent,
        avoidCenterColumn,
        setAvoidCenterColumn,
        triggerScatter,
        triggerLikeFlourish,
        triggerScrollCross,
      }}
    >
      {children}
    </RavenContext.Provider>
  );
};

export function useRavens() {
  const ctx = useContext(RavenContext);
  if (!ctx) {
    throw new Error('useRavens must be used inside RavenProvider');
  }
  return ctx;
}
