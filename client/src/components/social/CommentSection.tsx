import React, { useState } from 'react';
import { Send, UserPen } from 'lucide-react';
import type { PoemComment, VisitorIdentity } from '@shared/types';
import { VisitorAvatar } from './VisitorAvatar';
import { IdentityModal } from './IdentityModal';

interface CommentSectionProps {
  comments: PoemComment[];
  identity: VisitorIdentity;
  onIdentityChange: (identity: VisitorIdentity) => void;
  onAddComment: (text: string) => Promise<void>;
}

const MAX_COMMENT_LENGTH = 500;

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  comments,
  identity,
  onIdentityChange,
  onAddComment,
}) => {
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      await onAddComment(trimmed);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="comments-heading"
      className="w-full rounded-2xl border border-[#c8a46b]/20 bg-[#0b0d15]/80 p-5 backdrop-blur-md sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.18em] text-cyan-200 uppercase">
            Reader Notes // {String(comments.length).padStart(2, '0')}
          </p>
          <h2 id="comments-heading" className="font-serif-poem text-2xl text-[#f4efe6]">
            Echoes in the Margin
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#c8a46b]/35 bg-[#111522] px-3.5 py-1.5 text-xs text-[#f0e8da] transition hover:border-[#c8a46b]/70 hover:bg-[#c8a46b]/14"
        >
          <VisitorAvatar avatarId={identity.avatarId} size={22} />
          <span>{identity.username ?? 'Anonymous'}</span>
          <UserPen className="h-3.5 w-3.5 text-[#c8a46b]" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mb-6 space-y-3">
        <label htmlFor="poem-comment-box" className="sr-only">
          Leave a comment on this poem
        </label>
        <textarea
          id="poem-comment-box"
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            identity.username
              ? `Leave a note as ${identity.username}...`
              : 'Leave an anonymous note in the margin...'
          }
          className="w-full resize-none rounded-xl border border-[#c8a46b]/28 bg-[#07080d] p-3.5 text-sm leading-relaxed text-[#f2ece2] placeholder-[#8f897f] focus:border-[#c8a46b] focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[11px] text-[#c7c0b5]">
            <span className="font-mono tabular-nums">
              {draft.length}/{MAX_COMMENT_LENGTH}
            </span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="cursor-pointer underline decoration-[#c8a46b]/55 underline-offset-4 transition hover:text-[#e6c893]"
            >
              {identity.username ? 'Change pen name' : 'Claim a pen name (no login)'}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || draft.trim().length === 0}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-[#c8a46b]/60 bg-[#c8a46b]/20 px-5 py-2 font-display-cinzel text-[11px] tracking-[0.18em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/32 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Sending...' : 'Inscribe'}
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs text-rose-300">
            {error}
          </p>
        )}
      </form>

      {comments.length === 0 ? (
        <div className="rounded-xl border border-white/8 bg-[#090b12]/60 px-4 py-8 text-center">
          <p className="font-serif-poem text-xl text-[#d0c9bd] italic">
            Silence fills this margin.
          </p>
          <p className="mt-1 font-mono text-[11px] tracking-wider text-[#aba499]">
            Be the first to leave a quiet note below.
          </p>
        </div>
      ) : (
        <ul className="space-y-3.5">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="rounded-xl border border-white/10 bg-[#090b12]/78 p-4"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <VisitorAvatar avatarId={comment.author.avatarId} size={30} />
                  <span className="text-xs font-medium text-[#f2ece2]">
                    {comment.author.username ?? 'Anonymous'}
                  </span>
                </div>
                <time
                  dateTime={comment.createdAt}
                  className="font-mono text-[11px] tracking-wider text-[#b5aea3]"
                >
                  {formatRelativeDate(comment.createdAt)}
                </time>
              </div>
              <p className="pl-10 text-sm leading-relaxed text-[#ded7cb]">
                {comment.text}
              </p>
            </li>
          ))}
        </ul>
      )}

      <IdentityModal
        open={modalOpen}
        initialIdentity={identity}
        onClose={() => setModalOpen(false)}
        onSaved={onIdentityChange}
      />
    </section>
  );
};
