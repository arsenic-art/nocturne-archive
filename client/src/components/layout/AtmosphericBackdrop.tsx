import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface AmbientBackdropProps {
  activeImageUrl?: string;
  isHero?: boolean;
}

/**
 * Smooth atmospheric backdrop with no repeating tile/stripe artifacts.
 * Slowly drifts and cross-fades an enlarged blurred aura of the active poem's image.
 */
export const AtmosphericBackdrop: React.FC<AmbientBackdropProps> = ({
  activeImageUrl,
  isHero = true,
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07070b]"
    >
      {/* Base midnight gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 50% 25%, rgba(24, 30, 56, 0.55) 0%, rgba(10, 12, 20, 0.9) 55%, #06060a 100%)',
        }}
      />

      {/* Cross-fading blurred poem aura with slow drift */}
      <AnimatePresence mode="sync">
        {activeImageUrl && !isHero && (
          <motion.div
            key={activeImageUrl}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.36 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.75, ease: 'easeOut' }}
            className="animate-ambient-drift absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${activeImageUrl})`,
              filter: 'blur(54px) saturate(1.18)',
              willChange: 'transform, opacity',
            }}
          />
        )}
      </AnimatePresence>

      {/* Deep obsidian vignette so foreground poetry & UI maintain crisp contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(7, 7, 11, 0.22) 0%, rgba(5, 5, 9, 0.72) 68%, rgba(4, 4, 7, 0.92) 100%)',
        }}
      />
    </div>
  );
};
