import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ShieldAlert, Sparkles, X } from 'lucide-react';
import type { UsernameCheckResult, VisitorIdentity } from '@shared/types';
import { poemApi } from '@/services/poemApi';
import { AVATAR_LABELS, VisitorAvatar } from './VisitorAvatar';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface IdentityModalProps {
  open: boolean;
  initialIdentity: VisitorIdentity;
  onClose: () => void;
  onSaved: (identity: VisitorIdentity) => void;
}

export const IdentityModal: React.FC<IdentityModalProps> = ({
  open,
  initialIdentity,
  onClose,
  onSaved,
}) => {
  const [username, setUsername] = useState(initialIdentity.username ?? '');
  const [avatarId, setAvatarId] = useState(initialIdentity.avatarId || 1);
  const [checkResult, setCheckResult] = useState<UsernameCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (open) {
      setUsername(initialIdentity.username ?? '');
      setAvatarId(initialIdentity.avatarId || 1);
      setCheckResult(null);
      setSubmitError(null);
    }
  }, [open, initialIdentity]);

  // Debounced live availability check
  useEffect(() => {
    if (!open) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setCheckResult(null);
      setChecking(false);
      return;
    }

    setChecking(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await poemApi.checkUsernameAvailability(trimmed);
        setCheckResult(res);
      } finally {
        setChecking(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [username, open]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const trimmed = username.trim();

    if (trimmed && (!checkResult || !checkResult.available)) {
      setSubmitError(checkResult?.message ?? 'Please choose a valid, available name.');
      return;
    }

    setSaving(true);
    try {
      const saved = await poemApi.saveVisitorIdentity({
        username: trimmed || null,
        avatarId: trimmed ? avatarId : 0,
      });
      onSaved(saved);
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save identity.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAnonymous = async () => {
    setSaving(true);
    try {
      const saved = await poemApi.saveVisitorIdentity({
        username: null,
        avatarId: 0,
      });
      onSaved(saved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="identity-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.24 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#c8a46b]/35 bg-[#0c0f18] p-5 shadow-[0_30px_90px_rgba(0,0,0,0.85)] sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200/75 uppercase">
                  Device Signature // No Password
                </p>
                <h3
                  id="identity-modal-title"
                  className="mt-1 font-serif-poem text-2xl text-[#f4efe6]"
                >
                  Claim a Pen Name
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close identity modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#98938b] transition hover:border-[#c8a46b]/40 hover:text-[#eae5dc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 rounded-lg border border-[#c8a46b]/20 bg-[#c8a46b]/8 px-3 py-2 text-xs leading-relaxed text-[#d9cfbf]">
              There are no accounts or passwords—<strong>this name belongs to this device</strong> and stays bound to your browser token.
            </p>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label
                  htmlFor="visitor-username-input"
                  className="mb-1.5 block font-mono text-[11px] tracking-wider text-[#b5afa5] uppercase"
                >
                  Pen Name (3–20 chars, A–Z, 0–9, _)
                </label>
                <input
                  id="visitor-username-input"
                  type="text"
                  maxLength={20}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. midnight_scribe"
                  autoComplete="off"
                  className="w-full rounded-lg border border-[#c8a46b]/30 bg-[#07090f] px-3.5 py-2.5 text-sm text-[#f4efe6] placeholder-[#68645d] focus:border-[#c8a46b] focus:outline-none"
                />

                <div className="mt-2 min-h-[20px] text-xs">
                  {checking && (
                    <span className="font-mono text-[11px] text-[#98938b]">
                      Checking availability...
                    </span>
                  )}
                  {!checking && checkResult && (
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        checkResult.available ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {checkResult.available ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      {checkResult.message}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-2 block font-mono text-[11px] tracking-wider text-[#b5afa5] uppercase">
                  Choose a Sigil Avatar (10)
                </span>
                <div
                  className="grid grid-cols-5 gap-2.5"
                  role="radiogroup"
                  aria-label="Choose an avatar"
                >
                  {Array.from({ length: 10 }, (_, idx) => idx + 1).map((id) => {
                    const selected = avatarId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={AVATAR_LABELS[id]}
                        onClick={() => setAvatarId(id)}
                        className={`flex flex-col items-center justify-center rounded-xl border p-2 transition ${
                          selected
                            ? 'border-[#c8a46b] bg-[#c8a46b]/18 shadow-[0_0_15px_rgba(200,164,107,0.22)]'
                            : 'border-white/10 bg-[#080a11] hover:border-[#c8a46b]/45'
                        }`}
                      >
                        <VisitorAvatar avatarId={id} size={36} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-rose-300">
                  {submitError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {initialIdentity.username ? (
                  <button
                    type="button"
                    onClick={handleResetAnonymous}
                    disabled={saving}
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#a59f96] transition hover:border-white/30 hover:text-white"
                  >
                    Stay Anonymous
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg px-3.5 py-2 text-xs text-[#a59f96] transition hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || checking}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#c8a46b]/60 bg-[#c8a46b]/20 px-4 py-2 font-display-cinzel text-xs tracking-[0.16em] text-[#f5e7ca] uppercase transition hover:bg-[#c8a46b]/30 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {saving ? 'Binding...' : 'Save Identity'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
