import React, { useMemo } from 'react';
import { useDeviceTier } from '@/hooks/useDeviceTier';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface ParticleSpec {
  id: number;
  leftPct: number;
  topPct: number;
  size: number;
  duration: number;
  delay: number;
  gold: boolean;
}

/**
 * Gentle floating dust & ember motes animating only transform & opacity.
 */
export const FloatingParticles: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const { isMobile, isLowEnd } = useDeviceTier();

  const count = isMobile || isLowEnd ? 7 : 14;

  const particles = useMemo<ParticleSpec[]>(() => {
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      leftPct: ((idx * 37 + 11) % 92) + 4,
      topPct: ((idx * 53 + 19) % 86) + 7,
      size: 2 + (idx % 3) * 1.1,
      duration: 9 + (idx % 5) * 3,
      delay: -(idx * 1.7),
      gold: idx % 3 !== 0,
    }));
  }, [count]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[4] overflow-hidden"
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="animate-ember-float absolute rounded-full"
          style={{
            left: `${p.leftPct}%`,
            top: `${p.topPct}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.gold
              ? 'rgba(218, 182, 118, 0.65)'
              : 'rgba(164, 188, 232, 0.48)',
            boxShadow: p.gold
              ? '0 0 8px rgba(200, 164, 107, 0.45)'
              : '0 0 6px rgba(164, 188, 232, 0.3)',
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            willChange: 'transform, opacity',
          }}
        />
      ))}
    </div>
  );
};
