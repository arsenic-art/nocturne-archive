import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  GripVertical,
  RotateCcw,
  Save,
} from 'lucide-react';

/** Moves an element inside an array from `fromIndex` to `toIndex`. */
export function arrayMove<T>(arr: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= arr.length ||
    toIndex >= arr.length
  ) {
    return arr;
  }
  const next = [...arr];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Replaces the slots occupied by `visibleIds` inside `allItems` with
 * `nextVisibleIds`, so reordering inside a filtered subset (e.g. Books only)
 * leaves hidden items anchored in place.
 */
export function reorderSubsetById<T extends { id: string }>(
  allItems: T[],
  nextVisibleIds: string[],
): T[] {
  const byId = new Map(allItems.map((item) => [item.id, item]));
  const visibleSet = new Set(nextVisibleIds);
  let cursor = 0;

  return allItems.map((item) => {
    if (!visibleSet.has(item.id)) return item;
    const replacementId = nextVisibleIds[cursor++];
    return byId.get(replacementId) ?? item;
  });
}

export function countOrderChanges<T extends { id: string }>(
  original: T[],
  draft: T[],
): number {
  let moved = 0;
  for (let i = 0; i < draft.length; i++) {
    if (original[i]?.id !== draft[i]?.id) moved += 1;
  }
  return moved;
}

interface SaveOrderBarProps {
  changedCount: number;
  saving: boolean;
  label: string;
  onSave: () => void;
  onReset: () => void;
}

export const SaveOrderBar: React.FC<SaveOrderBarProps> = ({
  changedCount,
  saving,
  label,
  onSave,
  onReset,
}) => {
  if (changedCount === 0) return null;

  return (
    <div
      role="status"
      className="sticky top-[68px] z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c8a46b]/60 bg-[#12100b]/95 px-4 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-md"
    >
      <div className="flex items-center gap-2.5 text-sm text-[#f6e8c8]">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#c8a46b]" />
        <span className="font-mono text-xs tracking-wide uppercase">
          Unsaved {label} order · {changedCount} slot{changedCount === 1 ? '' : 's'} shifted
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onReset}
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-[#0b0d15] px-3 py-1.5 font-mono text-[11px] text-[#d4cdc2] uppercase transition hover:border-white/35 hover:text-white disabled:opacity-45"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#c8a46b] bg-[#c8a46b]/28 px-4 py-1.5 font-display-cinzel text-[11px] tracking-[0.14em] text-[#fff3d6] uppercase transition hover:bg-[#c8a46b]/42 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving Order...' : 'Save Order'}
        </button>
      </div>
    </div>
  );
};

interface PositionJumpInputProps {
  index: number;
  total: number;
  disabled?: boolean;
  onJump: (targetIndex: number) => void;
}

export const PositionJumpInput: React.FC<PositionJumpInputProps> = ({
  index,
  total,
  disabled = false,
  onJump,
}) => {
  const [raw, setRaw] = useState(String(index + 1));

  useEffect(() => {
    setRaw(String(index + 1));
  }, [index]);

  const commit = () => {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setRaw(String(index + 1));
      return;
    }
    const clamped = Math.max(1, Math.min(total, parsed));
    setRaw(String(clamped));
    if (clamped - 1 !== index) {
      onJump(clamped - 1);
    }
  };

  return (
    <label className="inline-flex items-center gap-0.5 rounded border border-white/15 bg-[#07090f] px-1.5 py-0.5 font-mono text-[10px] text-[#c8a46b]">
      <span className="opacity-70">#</span>
      <input
        type="number"
        min={1}
        max={total}
        disabled={disabled}
        aria-label={`Position (1 to ${total})`}
        title="Type a slot number and press Enter to jump"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (e.currentTarget as HTMLInputElement).blur();
          } else if (e.key === 'Escape') {
            setRaw(String(index + 1));
            (e.currentTarget as HTMLInputElement).blur();
          }
        }}
        className="w-8 bg-transparent text-center text-[#f4e2bc] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
    </label>
  );
};

interface QuickMoveButtonsProps {
  index: number;
  total: number;
  disabled?: boolean;
  onMove: (targetIndex: number) => void;
}

export const QuickMoveButtons: React.FC<QuickMoveButtonsProps> = ({
  index,
  total,
  disabled = false,
  onMove,
}) => (
  <div className="inline-flex items-center gap-1">
    <button
      type="button"
      onClick={() => onMove(0)}
      disabled={disabled || index === 0}
      aria-label="Move to top"
      title="Move to top"
      className="cursor-pointer rounded border border-white/10 p-1 text-[#d4cdc2] transition hover:border-[#c8a46b]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
    >
      <ChevronsUp className="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onMove(index - 1)}
      disabled={disabled || index === 0}
      aria-label="Move up"
      title="Move up"
      className="cursor-pointer rounded border border-white/10 p-1 text-[#d4cdc2] transition hover:border-[#c8a46b]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
    >
      <ArrowUp className="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onMove(index + 1)}
      disabled={disabled || index === total - 1}
      aria-label="Move down"
      title="Move down"
      className="cursor-pointer rounded border border-white/10 p-1 text-[#d4cdc2] transition hover:border-[#c8a46b]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
    >
      <ArrowDown className="h-3.5 w-3.5" />
    </button>
    <button
      type="button"
      onClick={() => onMove(total - 1)}
      disabled={disabled || index === total - 1}
      aria-label="Move to bottom"
      title="Move to bottom"
      className="cursor-pointer rounded border border-white/10 p-1 text-[#d4cdc2] transition hover:border-[#c8a46b]/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
    >
      <ChevronsDown className="h-3.5 w-3.5" />
    </button>
  </div>
);

export const DragHandleBadge: React.FC<{ disabled?: boolean }> = ({ disabled = false }) => (
  <span
    aria-hidden="true"
    title={disabled ? 'Clear search to drag items' : 'Drag to reorder'}
    className={`inline-flex h-7 w-5 shrink-0 items-center justify-center rounded ${
      disabled
        ? 'cursor-not-allowed text-white/20'
        : 'cursor-grab text-[#c8a46b]/75 hover:bg-[#c8a46b]/15 hover:text-[#f7e2b5] active:cursor-grabbing'
    }`}
  >
    <GripVertical className="h-4 w-4" />
  </span>
);
