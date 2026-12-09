import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface CursorGlowProps {
  spotlight?: boolean;
}

/**
 * Soft desktop-only radial cursor glow (or warm Lantern Spotlight when toggled)
 * following the pointer strictly via transform.
 */
export const CursorGlow: React.FC<CursorGlowProps> = ({ spotlight = false }) => {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const elRef = useRef<HTMLDivElement>(null);

  const radius = spotlight ? 260 : 180;

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return;

    let raf = 0;
    let targetX = -500;
    let targetY = -500;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (elRef.current) {
          elRef.current.style.transform = `translate3d(${targetX - radius}px, ${
            targetY - radius
          }px, 0)`;
        }
      });
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reducedMotion, radius]);

  if (reducedMotion) return null;

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[4] hidden rounded-full transition-opacity duration-300 lg:block"
      style={{
        width: `${radius * 2}px`,
        height: `${radius * 2}px`,
        opacity: visible ? 1 : 0,
        background: spotlight
          ? 'radial-gradient(circle, rgba(226, 188, 120, 0.22) 0%, rgba(168, 126, 72, 0.08) 42%, transparent 72%)'
          : 'radial-gradient(circle, rgba(200, 164, 107, 0.1) 0%, rgba(120, 148, 210, 0.04) 42%, transparent 72%)',
        willChange: 'transform, opacity',
      }}
    />
  );
};
