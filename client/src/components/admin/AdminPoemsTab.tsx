import React, { useEffect, useState } from 'react';
import {
  Edit3,
  Heart,
  Layers,
  LayoutGrid,
  List,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import type { Poem } from '@shared/types';
import { adminApi } from '@/services/adminApi';
import { FRAME_LABELS } from '@/components/frames/FrameOverlay';
import {
  arrayMove,
  countOrderChanges,
  DragHandleBadge,
  PositionJumpInput,
  QuickMoveButtons,
  SaveOrderBar,
} from '@/components/admin/ReorderControls';

interface AdminPoemsTabProps {
  poems: Poem[];
  loading: boolean;
  onChange: (next: Poem[]) => void;
  onEdit: (poem: Poem) => void;
  onDelete: (poemId: string) => void;
  onNotice: (notice: { type: 'ok' | 'err'; text: string }) => void;
}

export const AdminPoemsTab: React.FC<AdminPoemsTabProps> = ({
  poems,
  loading,
  onChange,
  onEdit,
  onDelete,
  onNotice,
}) => {
  const [draft, setDraft] = useState<Poem[]>(poems);
  const [viewMode, setViewMode] = useState<'cards' | 'compact'>('cards');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDraft(poems);
  }, [poems]);

  const changedCount = countOrderChanges(poems, draft);

  const movePoemTo = (fromIndex: number, toIndex: number) => {
    setDraft((curr) => arrayMove(curr, fromIndex, toIndex));
  };

  const handleDropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = draft.findIndex((p) => p.id === dragId);
    const toIdx = draft.findIndex((p) => p.id === targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      movePoemTo(fromIdx, toIdx);
    }
    setDragId(null);
    setDragOverId(null);
  };

  const handleSaveOrder = async () => {
    if (changedCount === 0) return;
    setSavingOrder(true);
    try {
      const updated = await adminApi.reorderPoems(draft.map((p) => p.id));
      onChange(updated);
      setDraft(updated);
      onNotice({ type: 'ok', text: 'Poem order saved to gallery.' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save poem order.',
      });
    } finally {
      setSavingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-xl border border-white/10 bg-[#0c0f18]"
          />
        ))}
      </div>
    );
  }

  if (poems.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0b0d15] p-10 text-center">
        <p className="font-serif-poem text-2xl text-[#d4cdc2] italic">
          No poems in MongoDB yet. Use &quot;Ingest HTML&quot; to upload your first piece.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0b0d15]/85 px-4 py-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-cyan-200 uppercase">
            Gallery Feed Sequence
          </p>
          <p className="text-xs text-[#c7c0b4]">
            Drag poems, type a slot number, or use arrows — then click <strong>Save Order</strong>.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[10px] uppercase ${
              viewMode === 'cards'
                ? 'border-[#c8a46b] bg-[#c8a46b]/20 text-[#f7ebd2]'
                : 'border-white/12 bg-[#07090f] text-[#b5afa5] hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('compact')}
            aria-pressed={viewMode === 'compact'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[10px] uppercase ${
              viewMode === 'compact'
                ? 'border-[#c8a46b] bg-[#c8a46b]/20 text-[#f7ebd2]'
                : 'border-white/12 bg-[#07090f] text-[#b5afa5] hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Compact
          </button>
        </div>
      </div>

      <SaveOrderBar
        changedCount={changedCount}
        saving={savingOrder}
        label="poem"
        onSave={() => void handleSaveOrder()}
        onReset={() => setDraft(poems)}
      />

      {viewMode === 'compact' ? (
        <div className="space-y-2">
          {draft.map((poem, idx) => {
            const isDragging = dragId === poem.id;
            const isOver = dragOverId === poem.id && dragId !== poem.id;
            return (
              <div
                key={poem.id}
                draggable
                onDragStart={() => setDragId(poem.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== poem.id) setDragOverId(poem.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === poem.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(poem.id);
                }}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-[#0b0d15]/92 px-3 py-2 transition ${
                  isOver
                    ? 'border-cyan-300 bg-cyan-400/10 ring-1 ring-cyan-300/50'
                    : 'border-[#c8a46b]/20 hover:border-[#c8a46b]/45'
                } ${isDragging ? 'opacity-45' : ''}`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <DragHandleBadge />
                  <PositionJumpInput
                    index={idx}
                    total={draft.length}
                    onJump={(target) => movePoemTo(idx, target)}
                  />
                  <img
                    src={poem.slides[0]?.thumbUrl}
                    alt={poem.title}
                    draggable={false}
                    className="h-11 w-6 shrink-0 rounded object-cover ring-1 ring-white/10"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-serif-poem text-lg leading-tight text-[#f6f1e8]">
                      {poem.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[#a59f96]">
                      /poem/{poem.slug} · {poem.published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <QuickMoveButtons
                    index={idx}
                    total={draft.length}
                    onMove={(target) => movePoemTo(idx, target)}
                  />
                  <button
                    type="button"
                    onClick={() => onEdit(poem)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#c8a46b]/35 bg-[#111522] px-2.5 py-1 font-mono text-[10px] text-[#f3e4c5] uppercase hover:border-[#c8a46b]"
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {draft.map((poem, idx) => {
            const isDragging = dragId === poem.id;
            const isOver = dragOverId === poem.id && dragId !== poem.id;
            return (
              <div
                key={poem.id}
                draggable
                onDragStart={() => setDragId(poem.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== poem.id) setDragOverId(poem.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === poem.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOn(poem.id);
                }}
                className={`flex gap-3.5 rounded-xl border bg-[#0b0d15]/90 p-4 transition ${
                  isOver
                    ? 'border-cyan-300 bg-cyan-400/10 ring-1 ring-cyan-300/50'
                    : 'border-[#c8a46b]/22 hover:border-[#c8a46b]/50'
                } ${isDragging ? 'opacity-45' : ''}`}
              >
                <div className="flex flex-col items-center justify-between py-0.5">
                  <DragHandleBadge />
                  <PositionJumpInput
                    index={idx}
                    total={draft.length}
                    onJump={(target) => movePoemTo(idx, target)}
                  />
                </div>

                <img
                  src={poem.slides[0]?.thumbUrl}
                  alt={poem.title}
                  draggable={false}
                  className="h-32 w-[72px] shrink-0 rounded object-cover ring-1 ring-white/10"
                />

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                          poem.published
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {poem.published ? 'Published' : 'Draft'}
                      </span>
                      <span className="font-mono text-[10px] text-[#e0c084] uppercase">
                        {FRAME_LABELS[poem.frameVariant]}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate font-serif-poem text-2xl text-[#f6f1e8]">
                      {poem.title}
                    </h3>
                    <p className="truncate font-mono text-[11px] text-[#9c968c]">
                      /poem/{poem.slug}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-2.5">
                    <div className="flex items-center gap-3 font-mono text-[11px] text-[#cfc8bc]">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3 w-3 text-[#c8a46b]" />
                        {poem.slides.length}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3 text-[#c8a46b]" />
                        {poem.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-cyan-200" />
                        {poem.commentsCount}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <QuickMoveButtons
                        index={idx}
                        total={draft.length}
                        onMove={(target) => movePoemTo(idx, target)}
                      />

                      <button
                        type="button"
                        onClick={() => onEdit(poem)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#c8a46b]/35 bg-[#111522] px-2.5 py-1 font-mono text-[10px] text-[#f3e4c5] uppercase hover:border-[#c8a46b]"
                      >
                        <Edit3 className="h-3 w-3" />
                        Edit
                      </button>

                      {confirmDeleteId === poem.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(poem.id);
                            setConfirmDeleteId(null);
                          }}
                          className="cursor-pointer rounded border border-rose-400 bg-rose-500/25 px-2.5 py-1 font-mono text-[10px] text-rose-100 uppercase"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(poem.id)}
                          aria-label={`Delete ${poem.title}`}
                          className="cursor-pointer rounded border border-rose-400/25 p-1.5 text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
