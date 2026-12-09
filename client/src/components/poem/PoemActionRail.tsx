import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Heart,
  Info,
  Link2,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

interface PoemActionRailProps {
  variant: 'desktop' | 'mobile';
  compact?: boolean;
  liked: boolean;
  likesCount: number;
  commentsCount: number;
  flipped: boolean;
  readerOpen: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  poemSlug: string;
  poemTitle: string;
  onToggleLike: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onOpenComments: () => void;
  onToggleFlip: () => void;
  onOpenReader: () => void;
  onPrevPoem: () => void;
  onNextPoem: () => void;
}

const AaIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`font-serif-poem text-[17px] leading-none font-semibold tracking-tight ${className}`}>
    Aa
  </span>
);

export const PoemActionRail: React.FC<PoemActionRailProps> = ({
  variant,
  compact = false,
  liked,
  likesCount,
  commentsCount,
  flipped,
  readerOpen,
  hasPrev,
  hasNext,
  poemSlug,
  poemTitle,
  onToggleLike,
  onOpenComments,
  onToggleFlip,
  onOpenReader,
  onPrevPoem,
  onNextPoem,
}) => {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/poem/${poemSlug}`
      : `/poem/${poemSlug}`;

  const handleCopyOrShare = async () => {
    try {
      if (variant === 'mobile' && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: poemTitle, url: shareUrl });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // User cancelled native share or clipboard denied
    }
  };

  if (variant === 'mobile') {
    const iconBox = compact ? 'h-8 w-8' : 'h-10 w-10';
    const gapCls = compact ? 'gap-1.5 bottom-5 right-2' : 'gap-2.5 bottom-9 right-2.5';

    return (
      <div
        data-action-rail="true"
        className={`pointer-events-auto absolute z-30 flex flex-col items-center ${gapCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          aria-label={liked ? `Unlike (${likesCount})` : `Like (${likesCount})`}
          className="flex flex-col items-center gap-0.5"
        >
          <CyberHudFrame shape="oct" active={liked}>
            <span
              className={`flex ${iconBox} items-center justify-center rounded-full backdrop-blur-md transition ${
                liked ? 'bg-[#c8a46b]/28 text-[#f7e8ca]' : 'bg-black/62 text-[#f4efe6]'
              }`}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-[#c8a46b] text-[#c8a46b]' : ''}`} />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[10px] font-medium text-[#f4efe6] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] tabular-nums">
            {likesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          aria-label={`Open comments (${commentsCount})`}
          className="flex flex-col items-center gap-0.5"
        >
          <CyberHudFrame shape="oct">
            <span className={`flex ${iconBox} items-center justify-center rounded-full bg-black/62 text-[#f4efe6] backdrop-blur-md`}>
              <MessageSquare className="h-4 w-4" />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[10px] font-medium text-[#f4efe6] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] tabular-nums">
            {commentsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenReader}
          aria-pressed={readerOpen}
          aria-label="Open Reader Mode"
          className="flex flex-col items-center gap-0.5"
        >
          <CyberHudFrame shape="oct" active={readerOpen}>
            <span
              className={`flex ${iconBox} items-center justify-center rounded-full backdrop-blur-md transition ${
                readerOpen ? 'bg-[#c8a46b]/28 text-[#f7e8ca]' : 'bg-black/62 text-[#f4efe6]'
              }`}
            >
              <AaIcon />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[10px] tracking-wider text-[#f0eae0] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            Read
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleFlip}
          aria-pressed={flipped}
          aria-label={flipped ? 'Show poem' : 'Show poem details'}
          className="flex flex-col items-center gap-0.5"
        >
          <CyberHudFrame shape="oct" active={flipped}>
            <span
              className={`flex ${iconBox} items-center justify-center rounded-full backdrop-blur-md transition ${
                flipped ? 'bg-[#c8a46b]/28 text-[#f7e8ca]' : 'bg-black/62 text-[#f4efe6]'
              }`}
            >
              <Info className="h-4 w-4" />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[10px] tracking-wider text-[#f0eae0] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            {flipped ? 'Verse' : 'Info'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopyOrShare}
          aria-label="Share poem link"
          className="flex flex-col items-center gap-0.5"
        >
          <CyberHudFrame shape="oct" active={copied}>
            <span className={`flex ${iconBox} items-center justify-center rounded-full bg-black/62 text-[#f4efe6] backdrop-blur-md`}>
              {copied ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[10px] tracking-wider text-[#f0eae0] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
            {copied ? 'Copied' : 'Share'}
          </span>
        </button>
      </div>
    );
  }

  /* Desktop vertical cyberpunk-framed action rail */
  return (
    <div
      data-action-rail="true"
      className="relative z-30 flex flex-col items-center gap-3.5"
    >
      <span
        data-raven-perch="action-rail"
        data-raven-perch-id="action-rail-top"
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 left-1/2 h-2 w-4 -translate-x-1/2"
      />

      <MagneticButton>
        <CyberHudFrame>
          <button
            type="button"
            onClick={onPrevPoem}
            disabled={!hasPrev}
            aria-label="Previous poem"
            className="flex h-9 w-9 cursor-pointer items-center justify-center bg-[#0c0f18]/88 text-[#eae3d6] backdrop-blur-md transition hover:bg-[#c8a46b]/15 hover:text-[#f7ebd2] disabled:cursor-not-allowed disabled:opacity-25"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </CyberHudFrame>
      </MagneticButton>

      <MagneticButton>
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          aria-label={liked ? `Unlike poem (${likesCount})` : `Like poem (${likesCount})`}
          className="group flex cursor-pointer flex-col items-center gap-1"
        >
          <CyberHudFrame shape="oct" active={liked}>
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition ${
                liked
                  ? 'bg-[#c8a46b]/24 text-[#f7e8ca] shadow-[0_0_20px_rgba(200,164,107,0.3)]'
                  : 'bg-[#0c0f18]/88 text-[#ebe4d8] group-hover:bg-[#c8a46b]/14'
              }`}
            >
              <Heart className={`h-5 w-5 ${liked ? 'fill-[#c8a46b] text-[#c8a46b]' : ''}`} />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[11px] font-medium text-[#ddd6ca] tabular-nums">
            {likesCount}
          </span>
        </button>
      </MagneticButton>

      <MagneticButton>
        <button
          type="button"
          onClick={onOpenComments}
          aria-label={`Open comments (${commentsCount})`}
          className="group flex cursor-pointer flex-col items-center gap-1"
        >
          <CyberHudFrame shape="oct">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0c0f18]/88 text-[#ebe4d8] backdrop-blur-md transition group-hover:bg-[#c8a46b]/14">
              <MessageSquare className="h-5 w-5" />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[11px] font-medium text-[#ddd6ca] tabular-nums">
            {commentsCount}
          </span>
        </button>
      </MagneticButton>

      <MagneticButton>
        <button
          type="button"
          onClick={onOpenReader}
          aria-pressed={readerOpen}
          aria-label="Open Reader Mode (Shortcut R)"
          title="Reader Mode (R)"
          className="group flex cursor-pointer flex-col items-center gap-1"
        >
          <CyberHudFrame shape="oct" active={readerOpen}>
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition ${
                readerOpen
                  ? 'bg-[#c8a46b]/24 text-[#f7e8ca]'
                  : 'bg-[#0c0f18]/88 text-[#ebe4d8] group-hover:bg-[#c8a46b]/14'
              }`}
            >
              <AaIcon />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[11px] tracking-wider text-[#cfc8bc] uppercase">
            Read
          </span>
        </button>
      </MagneticButton>

      <MagneticButton>
        <button
          type="button"
          onClick={onToggleFlip}
          aria-pressed={flipped}
          aria-label={flipped ? 'Flip back to verse' : 'Flip card for poem details'}
          className="group flex cursor-pointer flex-col items-center gap-1"
        >
          <CyberHudFrame shape="oct" active={flipped}>
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition ${
                flipped
                  ? 'bg-[#c8a46b]/24 text-[#f7e8ca]'
                  : 'bg-[#0c0f18]/88 text-[#ebe4d8] group-hover:bg-[#c8a46b]/14'
              }`}
            >
              <Info className="h-5 w-5" />
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[11px] tracking-wider text-[#cfc8bc] uppercase">
            {flipped ? 'Verse' : 'Info'}
          </span>
        </button>
      </MagneticButton>

      <MagneticButton>
        <button
          type="button"
          onClick={handleCopyOrShare}
          aria-label="Copy direct link to poem"
          className="group flex cursor-pointer flex-col items-center gap-1"
        >
          <CyberHudFrame shape="oct" active={copied}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0c0f18]/88 text-[#ebe4d8] backdrop-blur-md transition group-hover:bg-[#c8a46b]/14">
              {copied ? (
                <Check className="h-5 w-5 text-emerald-300" />
              ) : (
                <Link2 className="h-5 w-5" />
              )}
            </span>
          </CyberHudFrame>
          <span className="font-mono text-[11px] tracking-wider text-[#cfc8bc] uppercase">
            {copied ? 'Copied' : 'Link'}
          </span>
        </button>
      </MagneticButton>

      <MagneticButton>
        <CyberHudFrame>
          <button
            type="button"
            onClick={onNextPoem}
            disabled={!hasNext}
            aria-label="Next poem"
            className="flex h-9 w-9 cursor-pointer items-center justify-center bg-[#0c0f18]/88 text-[#eae3d6] backdrop-blur-md transition hover:bg-[#c8a46b]/15 hover:text-[#f7ebd2] disabled:cursor-not-allowed disabled:opacity-25"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </CyberHudFrame>
      </MagneticButton>
    </div>
  );
};
