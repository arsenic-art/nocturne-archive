import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { PoemComment, VisitorIdentity } from '@shared/types';
import { CommentSection } from '@/components/social/CommentSection';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface CommentsDrawerProps {
  open: boolean;
  isDesktop: boolean;
  poemTitle: string;
  comments: PoemComment[];
  identity: VisitorIdentity;
  onIdentityChange: (identity: VisitorIdentity) => void;
  onAddComment: (text: string) => Promise<void>;
  onClose: () => void;
}

export const CommentsDrawer: React.FC<CommentsDrawerProps> = ({
  open,
  isDesktop,
  poemTitle,
  comments,
  identity,
  onIdentityChange,
  onAddComment,
  onClose,
}) => {
  const reducedMotion = useReducedMotion();
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setDragOffsetY(0);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDragStart = (e: React.TouchEvent) => {
    dragStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleDragMove = (e: React.TouchEvent) => {
    if (dragStartYRef.current === null) return;
    const dy = (e.touches[0]?.clientY ?? dragStartYRef.current) - dragStartYRef.current;
    if (dy > 0) {
      setDragOffsetY(dy);
    }
  };

  const handleDragEnd = () => {
    if (dragOffsetY > 72) {
      onClose();
    }
    dragStartYRef.current = null;
    setDragOffsetY(0);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Mobile backdrop scrim (desktop keeps poem visible & interactive beside drawer) */}
          {!isDesktop && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs"
              aria-hidden="true"
            />
          )}

          {isDesktop ? (
            /* Desktop >= 1024px: Right slide-in panel */
            <motion.aside
              aria-label={`Comments for ${poemTitle}`}
              initial={reducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.5 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { x: '100%', opacity: 0.5 }}
              transition={{ duration: reducedMotion ? 0 : 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-14 right-0 bottom-0 z-40 flex w-[390px] flex-col border-l border-[#c8a46b]/22 bg-[#080a11]/92 shadow-[-20px_0_60px_rgba(0,0,0,0.75)] backdrop-blur-xl xl:w-[420px]"
            >
              <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-[0.2em] text-[#c8a46b] uppercase">
                    Margin Notes
                  </p>
                  <p className="truncate font-serif-poem text-xl text-[#f4efe6]">
                    {poemTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close comments panel"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 text-[#b8b1a6] transition hover:border-[#c8a46b]/55 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <CommentSection
                  comments={comments}
                  identity={identity}
                  onIdentityChange={onIdentityChange}
                  onAddComment={onAddComment}
                />
              </div>
            </motion.aside>
          ) : (
            /* Mobile < 1024px: 70% height Bottom Sheet with drag handle & swipe down to close */
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label={`Comments for ${poemTitle}`}
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={{ y: dragOffsetY }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={{
                duration: dragStartYRef.current !== null ? 0 : reducedMotion ? 0 : 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="fixed inset-x-0 bottom-0 z-50 flex h-[70dvh] flex-col rounded-t-2xl border-t border-[#c8a46b]/30 bg-[#090b12]/96 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
            >
              {/* Drag handle area */}
              <div
                onTouchStart={handleDragStart}
                onTouchMove={handleDragMove}
                onTouchEnd={handleDragEnd}
                className="flex cursor-grab flex-col items-center border-b border-white/8 px-4 pt-3 pb-3 select-none"
              >
                <span className="mb-2.5 h-1.5 w-12 rounded-full bg-[#c8a46b]/45" />
                <div className="flex w-full items-center justify-between gap-2">
                  <p className="truncate font-serif-poem text-lg text-[#f4efe6]">
                    {poemTitle}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close comments sheet"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#b8b1a6]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 pb-8">
                <CommentSection
                  comments={comments}
                  identity={identity}
                  onIdentityChange={onIdentityChange}
                  onAddComment={onAddComment}
                />
              </div>
            </motion.aside>
          )}
        </>
      )}
    </AnimatePresence>
  );
};
