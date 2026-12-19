import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Gamepad2,
  LayoutGrid,
  List,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import type { ShelfItem, ShelfKind, ShelfMotif } from '@shared/types';
import { adminApi, type SaveShelfPayload } from '@/services/adminApi';
import {
  arrayMove,
  countOrderChanges,
  DragHandleBadge,
  PositionJumpInput,
  QuickMoveButtons,
  reorderSubsetById,
  SaveOrderBar,
} from '@/components/admin/ReorderControls';

interface AdminShelfTabProps {
  items: ShelfItem[];
  onChange: (next: ShelfItem[]) => void;
  onNotice: (notice: { type: 'ok' | 'err'; text: string }) => void;
}

const MOTIF_OPTIONS: { id: ShelfMotif; label: string }[] = [
  { id: 'cathedral', label: 'Cathedral' },
  { id: 'labyrinth', label: 'Labyrinth' },
  { id: 'mirror', label: 'Mirror' },
  { id: 'hollow', label: 'Hollow Mask' },
  { id: 'neon', label: 'Neon Hex' },
  { id: 'blade', label: 'Blade' },
];

const ACCENT_PRESETS = ['#c8a46b', '#8ab4e8', '#6fe0f5', '#c2906e', '#d49a6a', '#93b6e6'];

function makeEmptyForm(nextOrder: number): SaveShelfPayload {
  return {
    kind: 'book',
    title: '',
    creator: '',
    year: String(new Date().getFullYear()),
    genreTag: '',
    statusLabel: 'READ // CHERISHED',
    rating: 5,
    accentHex: '#c8a46b',
    quote: '',
    reflection: '',
    motif: 'cathedral',
    order: nextOrder,
    published: true,
  };
}

function parseYearNum(year: string): number {
  const match = year.match(/\d{3,4}/);
  if (!match) return 0;
  const num = Number.parseInt(match[0], 10);
  return /bce|bc/i.test(year) ? -num : num;
}

export const AdminShelfTab: React.FC<AdminShelfTabProps> = ({
  items,
  onChange,
  onNotice,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(() => items.length === 0);
  const [form, setForm] = useState<SaveShelfPayload>(() => makeEmptyForm(items.length));
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Reorder & filter state
  const [draft, setDraft] = useState<ShelfItem[]>(items);
  const [filterKind, setFilterKind] = useState<'all' | ShelfKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'detailed'>('grid');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  useEffect(() => {
    setDraft(items);
  }, [items]);

  const changedCount = countOrderChanges(items, draft);
  const booksCount = draft.filter((i) => i.kind === 'book').length;
  const gamesCount = draft.filter((i) => i.kind === 'game').length;
  const isSearching = searchQuery.trim().length > 0;

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return draft.filter((item) => {
      if (filterKind !== 'all' && item.kind !== filterKind) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.genreTag.toLowerCase().includes(q)
      );
    });
  }, [draft, filterKind, searchQuery]);

  const resetForm = (nextOrder = items.length) => {
    setEditingId(null);
    setForm(makeEmptyForm(nextOrder));
  };

  const startEdit = (item: ShelfItem) => {
    setEditingId(item.id);
    setFormOpen(true);
    setForm({
      kind: item.kind,
      title: item.title,
      creator: item.creator,
      year: item.year,
      genreTag: item.genreTag,
      statusLabel: item.statusLabel,
      rating: item.rating,
      accentHex: item.accentHex,
      quote: item.quote,
      reflection: item.reflection,
      motif: item.motif,
      order: item.order,
      published: item.published,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.creator.trim()) return;

    setSaving(true);
    try {
      if (editingId) {
        const updated = await adminApi.updateShelfItem(editingId, form);
        const next = items
          .map((i) => (i.id === updated.id ? updated : i))
          .sort((a, b) => a.order - b.order);
        onChange(next);
        onNotice({ type: 'ok', text: `Updated "${updated.title}".` });
      } else {
        const created = await adminApi.createShelfItem({
          ...form,
          order: form.order ?? items.length,
        });
        const next = [...items, created].sort((a, b) => a.order - b.order);
        onChange(next);
        onNotice({ type: 'ok', text: `Added "${created.title}" to shelf.` });
      }
      resetForm(items.length + (editingId ? 0 : 1));
      setFormOpen(false);
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save shelf item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteShelfItem(id);
      onChange(items.filter((i) => i.id !== id));
      setConfirmDeleteId(null);
      if (editingId === id) {
        resetForm(items.length - 1);
        setFormOpen(false);
      }
      onNotice({ type: 'ok', text: 'Shelf entry deleted.' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete shelf entry.',
      });
    }
  };

  const moveVisibleItem = (fromVisibleIdx: number, toVisibleIdx: number) => {
    if (isSearching) return;
    const movedVisible = arrayMove(visibleItems, fromVisibleIdx, toVisibleIdx);
    const nextIds = movedVisible.map((i) => i.id);
    setDraft((curr) => reorderSubsetById(curr, nextIds));
  };

  const handleDropOn = (targetId: string) => {
    if (isSearching || !dragId || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = visibleItems.findIndex((i) => i.id === dragId);
    const toIdx = visibleItems.findIndex((i) => i.id === targetId);
    if (fromIdx !== -1 && toIdx !== -1) {
      moveVisibleItem(fromIdx, toIdx);
    }
    setDragId(null);
    setDragOverId(null);
  };

  const handleQuickSort = (preset: string) => {
    if (!preset) return;
    setDraft((curr) => {
      const next = [...curr];
      if (preset === 'az') {
        next.sort((a, b) => a.title.localeCompare(b.title));
      } else if (preset === 'rating') {
        next.sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title));
      } else if (preset === 'newest') {
        next.sort((a, b) => parseYearNum(b.year) - parseYearNum(a.year));
      } else if (preset === 'oldest') {
        next.sort((a, b) => parseYearNum(a.year) - parseYearNum(b.year));
      } else if (preset === 'books-first') {
        next.sort((a, b) =>
          a.kind === b.kind ? a.order - b.order : a.kind === 'book' ? -1 : 1,
        );
      } else if (preset === 'games-first') {
        next.sort((a, b) =>
          a.kind === b.kind ? a.order - b.order : a.kind === 'game' ? -1 : 1,
        );
      }
      return next;
    });
  };

  const handleSaveOrder = async () => {
    if (changedCount === 0) return;
    setSavingOrder(true);
    try {
      const updated = await adminApi.reorderShelfItems(draft.map((i) => i.id));
      onChange(updated);
      setDraft(updated);
      onNotice({ type: 'ok', text: 'Books & games tile order saved.' });
    } catch (err) {
      onNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save tile order.',
      });
    } finally {
      setSavingOrder(false);
    }
  };

  const setKind = (kind: ShelfKind) => {
    setForm((prev) => ({
      ...prev,
      kind,
      statusLabel:
        editingId || prev.statusLabel
          ? prev.statusLabel
          : kind === 'book'
            ? 'READ // CHERISHED'
            : 'COMPLETED // FAVORITE',
      accentHex: kind === 'book' ? '#c8a46b' : '#6fe0f5',
      motif: kind === 'book' ? 'cathedral' : 'neon',
    }));
  };

  return (
    <div className="space-y-6">
      {/* Collapsible Add / Edit Form */}
      <section className="rounded-2xl border border-[#c8a46b]/28 bg-[#0b0d15]/90">
        <button
          type="button"
          onClick={() => setFormOpen((o) => !o)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
        >
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200 uppercase">
              Codex &amp; Arcade
            </p>
            <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
              {editingId ? 'Edit Book / Game Entry' : 'Add a Book or Game'}
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#c8a46b]/45 bg-[#c8a46b]/15 px-3 py-1.5 font-mono text-[11px] text-[#f7ebd2] uppercase">
            {formOpen ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Hide Form
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add Entry
              </>
            )}
          </span>
        </button>

        {formOpen && (
          <form onSubmit={handleSubmit} className="border-t border-white/10 p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              {(['book', 'game'] as const).map((k) => {
                const active = form.kind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 font-mono text-xs uppercase transition ${
                      active
                        ? k === 'book'
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-cyan-300 bg-cyan-400/18 text-cyan-100'
                        : 'border-white/15 bg-[#07090f] text-[#b8b1a5]'
                    }`}
                  >
                    {k === 'book' ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Gamepad2 className="h-3.5 w-3.5" />
                    )}
                    {k === 'book' ? 'Book' : 'Game'}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={form.kind === 'book' ? 'e.g. White Nights' : 'e.g. Sekiro'}
                  className="w-full rounded-lg border border-[#c8a46b]/28 bg-[#07090f] px-3 py-2 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  {form.kind === 'book' ? 'Author *' : 'Studio *'}
                </label>
                <input
                  type="text"
                  required
                  value={form.creator}
                  onChange={(e) => setForm({ ...form, creator: e.target.value })}
                  placeholder={form.kind === 'book' ? 'Fyodor Dostoevsky' : 'FromSoftware'}
                  className="w-full rounded-lg border border-[#c8a46b]/28 bg-[#07090f] px-3 py-2 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Year
                </label>
                <input
                  type="text"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  placeholder="2020"
                  className="w-full rounded-lg border border-[#c8a46b]/28 bg-[#07090f] px-3 py-2 font-mono text-sm text-[#e2dbd0] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Genre Tag
                </label>
                <input
                  type="text"
                  value={form.genreTag}
                  onChange={(e) => setForm({ ...form, genreTag: e.target.value })}
                  placeholder={form.kind === 'book' ? 'Russian Classic' : 'Action Soulslike'}
                  className="w-full rounded-lg border border-[#c8a46b]/28 bg-[#07090f] px-3 py-2 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Status Badge
                </label>
                <input
                  type="text"
                  value={form.statusLabel}
                  onChange={(e) => setForm({ ...form, statusLabel: e.target.value })}
                  placeholder={form.kind === 'book' ? 'READ' : 'COMPLETED'}
                  className="w-full rounded-lg border border-[#c8a46b]/28 bg-[#07090f] px-3 py-2 font-mono text-xs text-[#e2dbd0] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                    Rating ({form.rating}/5)
                  </label>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setForm({ ...form, rating: n })}
                        aria-label={`${n} stars`}
                        className={`cursor-pointer rounded px-2 py-1 text-base transition ${
                          n <= form.rating ? 'text-[#e2c691]' : 'text-white/20'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 pb-1.5 font-mono text-[11px] text-[#d4cdc2]">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    className="accent-[#c8a46b]"
                  />
                  Live
                </label>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Emblem Motif
                </label>
                <div className="flex flex-wrap gap-2">
                  {MOTIF_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setForm({ ...form, motif: m.id })}
                      className={`cursor-pointer rounded-lg border px-3 py-1 font-mono text-[11px] ${
                        form.motif === m.id
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-white/15 bg-[#07090f] text-[#cfc8bc]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Accent Colour
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setForm({ ...form, accentHex: hex })}
                      aria-label={`Select accent ${hex}`}
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 transition ${
                        form.accentHex.toLowerCase() === hex ? 'scale-110 border-white' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="text"
                    value={form.accentHex}
                    onChange={(e) => setForm({ ...form, accentHex: e.target.value })}
                    className="w-24 rounded-lg border border-white/15 bg-[#07090f] px-2.5 py-1 font-mono text-xs text-[#e2dbd0]"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Favorite Quote
                </label>
                <textarea
                  rows={2}
                  value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })}
                  placeholder="A line that stayed with you..."
                  className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#07090f] p-2.5 text-sm text-[#ece6dc] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Personal Reflection (Back of Card)
                </label>
                <textarea
                  rows={2}
                  value={form.reflection}
                  onChange={(e) => setForm({ ...form, reflection: e.target.value })}
                  placeholder="Why it stayed with you..."
                  className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#07090f] p-2.5 text-sm text-[#ece6dc] focus:border-[#c8a46b] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm(items.length);
                    setFormOpen(false);
                  }}
                  className="cursor-pointer rounded-lg border border-white/15 px-4 py-2 font-mono text-xs text-[#cfc8bc] hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={saving || !form.title.trim() || !form.creator.trim()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#c8a46b]/65 bg-[#c8a46b]/22 px-5 py-2.5 font-display-cinzel text-xs tracking-[0.18em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/34 disabled:opacity-45"
              >
                {editingId ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Entry'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Rearrange & Filter Toolbar */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-[#0b0d15]/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${draft.length})` },
                { id: 'book', label: `Books (${booksCount})` },
                { id: 'game', label: `Games (${gamesCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterKind(tab.id)}
                className={`cursor-pointer rounded-lg border px-3 py-1 font-mono text-[10px] uppercase transition ${
                  filterKind === tab.id
                    ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                    : 'border-white/12 bg-[#07090f] text-[#c7c0b4] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <label className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8c867c]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter titles..."
                className="w-40 rounded-lg border border-white/12 bg-[#07090f] py-1.5 pr-2.5 pl-8 font-mono text-[11px] text-[#e6e0d5] placeholder-[#6f6a61] focus:border-[#c8a46b] focus:outline-none sm:w-48"
              />
            </label>

            {/* Quick Sort */}
            <label className="relative inline-flex items-center">
              <ArrowDownUp className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#c8a46b]" />
              <select
                aria-label="Quick sort tiles"
                defaultValue=""
                onChange={(e) => {
                  handleQuickSort(e.target.value);
                  e.target.value = '';
                }}
                className="cursor-pointer appearance-none rounded-lg border border-white/12 bg-[#07090f] py-1.5 pr-7 pl-8 font-mono text-[10px] text-[#e6e0d5] uppercase focus:border-[#c8a46b] focus:outline-none"
              >
                <option value="" disabled>
                  Quick Sort...
                </option>
                <option value="books-first">Books First</option>
                <option value="games-first">Games First</option>
                <option value="rating">Rating (High → Low)</option>
                <option value="az">Title (A → Z)</option>
                <option value="newest">Year (Newest)</option>
                <option value="oldest">Year (Oldest)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-[#9e988e]" />
            </label>

            {/* View Toggle */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                title="Compact tile grid for fast dragging"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase ${
                  viewMode === 'grid'
                    ? 'border-[#c8a46b] bg-[#c8a46b]/20 text-[#f7ebd2]'
                    : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Tiles
              </button>
              <button
                type="button"
                onClick={() => setViewMode('detailed')}
                aria-pressed={viewMode === 'detailed'}
                title="Detailed cards view"
                className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase ${
                  viewMode === 'detailed'
                    ? 'border-[#c8a46b] bg-[#c8a46b]/20 text-[#f7ebd2]'
                    : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Details
              </button>
            </div>
          </div>
        </div>

        <p className="font-mono text-[10px] text-[#a59f96]">
          {isSearching
            ? 'Clear search box to drag tiles or type slot numbers.'
            : filterKind === 'all'
              ? 'Drag tiles across the board, type a slot # and press Enter, or use Quick Sort — then click Save Order.'
              : `Dragging inside ${filterKind === 'book' ? 'Books' : 'Games'} keeps the other category anchored in place.`}
        </p>
      </div>

      <SaveOrderBar
        changedCount={changedCount}
        saving={savingOrder}
        label="shelf"
        onSave={() => void handleSaveOrder()}
        onReset={() => setDraft(items)}
      />

      {/* Tile Board / Detailed Cards */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0b0d15] p-10 text-center">
          <p className="font-serif-poem text-2xl text-[#d4cdc2] italic">
            No matching books or games.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleItems.map((item, visIdx) => {
            const isDragging = dragId === item.id;
            const isOver = dragOverId === item.id && dragId !== item.id;
            return (
              <div
                key={item.id}
                draggable={!isSearching}
                onDragStart={() => !isSearching && setDragId(item.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  if (isSearching) return;
                  e.preventDefault();
                  if (dragOverId !== item.id) setDragOverId(item.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === item.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  if (isSearching) return;
                  e.preventDefault();
                  handleDropOn(item.id);
                }}
                className={`flex flex-col justify-between gap-2.5 rounded-xl border bg-[#0b0d15]/92 p-3 transition ${
                  isOver
                    ? 'border-cyan-300 bg-cyan-400/12 ring-2 ring-cyan-300/50'
                    : item.kind === 'book'
                      ? 'border-[#c8a46b]/25 hover:border-[#c8a46b]/55'
                      : 'border-cyan-300/22 hover:border-cyan-300/55'
                } ${isDragging ? 'opacity-40' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <DragHandleBadge disabled={isSearching} />
                    <PositionJumpInput
                      index={visIdx}
                      total={visibleItems.length}
                      disabled={isSearching}
                      onJump={(target) => moveVisibleItem(visIdx, target)}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                        item.kind === 'book'
                          ? 'bg-[#c8a46b]/15 text-[#e6c98e]'
                          : 'bg-cyan-400/15 text-cyan-200'
                      }`}
                    >
                      {item.kind === 'book' ? (
                        <BookOpen className="h-2.5 w-2.5" />
                      ) : (
                        <Gamepad2 className="h-2.5 w-2.5" />
                      )}
                      {item.kind}
                    </span>
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: item.accentHex }}
                    />
                  </div>
                </div>

                <div className="min-w-0 px-0.5">
                  <h3 className="line-clamp-2 font-serif-poem text-xl leading-snug text-[#f6f1e8]">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-[#b8b1a5]">
                    {item.creator} {item.year ? `· ${item.year}` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-1 border-t border-white/8 pt-2">
                  <QuickMoveButtons
                    index={visIdx}
                    total={visibleItems.length}
                    disabled={isSearching}
                    onMove={(target) => moveVisibleItem(visIdx, target)}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="cursor-pointer rounded border border-[#c8a46b]/35 bg-[#111522] p-1 text-[#f3e4c5] hover:border-[#c8a46b]"
                    >
                      <Edit3 className="h-3 w-3" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="cursor-pointer rounded border border-rose-400 bg-rose-500/25 px-1.5 py-0.5 font-mono text-[9px] text-rose-100 uppercase"
                      >
                        Yes
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="cursor-pointer rounded border border-rose-400/25 p-1 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleItems.map((item, visIdx) => {
            const isDragging = dragId === item.id;
            const isOver = dragOverId === item.id && dragId !== item.id;
            return (
              <div
                key={item.id}
                draggable={!isSearching}
                onDragStart={() => !isSearching && setDragId(item.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragOver={(e) => {
                  if (isSearching) return;
                  e.preventDefault();
                  if (dragOverId !== item.id) setDragOverId(item.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === item.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  if (isSearching) return;
                  e.preventDefault();
                  handleDropOn(item.id);
                }}
                className={`flex flex-col justify-between gap-3 rounded-xl border bg-[#0b0d15]/90 p-4 transition ${
                  isOver
                    ? 'border-cyan-300 bg-cyan-400/10 ring-1 ring-cyan-300/50'
                    : 'border-white/10 hover:border-[#c8a46b]/45'
                } ${isDragging ? 'opacity-45' : ''}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="flex flex-col items-center gap-1.5 pt-0.5">
                      <DragHandleBadge disabled={isSearching} />
                      <PositionJumpInput
                        index={visIdx}
                        total={visibleItems.length}
                        disabled={isSearching}
                        onJump={(target) => moveVisibleItem(visIdx, target)}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                            item.kind === 'book'
                              ? 'bg-[#c8a46b]/15 text-[#e6c98e]'
                              : 'bg-cyan-400/15 text-cyan-200'
                          }`}
                        >
                          {item.kind === 'book' ? (
                            <BookOpen className="h-3 w-3" />
                          ) : (
                            <Gamepad2 className="h-3 w-3" />
                          )}
                          {item.kind}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                            item.published
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {item.published ? (
                            <Eye className="h-2.5 w-2.5" />
                          ) : (
                            <EyeOff className="h-2.5 w-2.5" />
                          )}
                          {item.published ? 'Live' : 'Draft'}
                        </span>
                        <span className="font-mono text-[10px] text-[#e2c691]">
                          {'★'.repeat(item.rating)}
                        </span>
                      </div>

                      <h3 className="mt-1.5 truncate font-serif-poem text-2xl text-[#f6f1e8]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#c7c0b4]">
                        {item.creator} {item.year ? `· ${item.year}` : ''}
                      </p>
                    </div>
                  </div>

                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                    style={{ backgroundColor: item.accentHex }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <span className="font-mono text-[10px] text-[#a59f96] uppercase">
                    {item.statusLabel || item.genreTag}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <QuickMoveButtons
                      index={visIdx}
                      total={visibleItems.length}
                      disabled={isSearching}
                      onMove={(target) => moveVisibleItem(visIdx, target)}
                    />
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#c8a46b]/35 bg-[#111522] px-2.5 py-1 font-mono text-[10px] text-[#f3e4c5] uppercase hover:border-[#c8a46b]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>

                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        className="cursor-pointer rounded border border-rose-400 bg-rose-500/25 px-2.5 py-1 font-mono text-[10px] text-rose-100 uppercase"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="cursor-pointer rounded border border-rose-400/25 p-1.5 text-rose-300 hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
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
