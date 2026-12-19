import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Code2,
  FileCode2,
  Image as ImageIcon,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  resolveStoryNotes,
  type FrameVariant,
  type Poem,
  type Slide,
} from '@shared/types';
import { adminApi } from '@/services/adminApi';
import { FRAME_LABELS, FrameOverlay } from '@/components/frames/FrameOverlay';
import { ScaledSlideIframe } from '@/components/poem/ScaledSlideIframe';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

const FRAME_VARIANTS: FrameVariant[] = [
  'obsidian-geo',
  'ink-bloom',
  'gilded-deco',
  'thorn-briar',
  'eclipse-celestial',
];

function slugifyClient(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface AdminPoemEditModalProps {
  poem: Poem;
  onClose: () => void;
  onSaved: (updated: Poem) => void;
  onError: (msg: string) => void;
}

export const AdminPoemEditModal: React.FC<AdminPoemEditModalProps> = ({
  poem,
  onClose,
  onSaved,
  onError,
}) => {
  const initialNotes = resolveStoryNotes(poem.story);

  const [title, setTitle] = useState(poem.title);
  const [slug, setSlug] = useState(poem.slug);
  const [frameVariant, setFrameVariant] = useState<FrameVariant>(poem.frameVariant);
  const [published, setPublished] = useState(poem.published);
  const [aboutPoemText, setAboutPoemText] = useState(initialNotes.aboutPoem);
  const [aboutImageText, setAboutImageText] = useState(initialNotes.aboutImage);
  const [slides, setSlides] = useState<Slide[]>(() =>
    [...poem.slides].sort((a, b) => a.order - b.order),
  );
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [editorMode, setEditorMode] = useState<'code' | 'reupload'>('code');
  const [codeTab, setCodeTab] = useState<'html' | 'css'>('html');

  // Re-upload / paste HTML replacement state
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [replaceHtml, setReplaceHtml] = useState('');
  const [replacing, setReplacing] = useState(false);

  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeSlide = slides[selectedSlideIdx] ?? slides[0];

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    setSlides(next.map((s, idx) => ({ ...s, order: idx })));
    setSelectedSlideIdx(target);
  };

  const removeSlide = (index: number) => {
    if (slides.length <= 1) return;
    const next = slides
      .filter((_, i) => i !== index)
      .map((s, idx) => ({ ...s, order: idx }));
    setSlides(next);
    setSelectedSlideIdx((prev) => Math.max(0, Math.min(prev, next.length - 1)));
  };

  const updateActiveSlideField = (field: 'html' | 'css', value: string) => {
    setSlides((curr) =>
      curr.map((s, idx) => (idx === selectedSlideIdx ? { ...s, [field]: value } : s)),
    );
  };

  const handleReplaceFromSource = async () => {
    setLocalError(null);
    if (!replaceFile && !replaceHtml.trim()) {
      setLocalError('Choose an .html file or paste updated HTML first.');
      return;
    }

    setReplacing(true);
    try {
      const res = replaceFile
        ? await adminApi.ingestPreviewFile(replaceFile)
        : await adminApi.ingestPreviewHtml(replaceHtml);
      setSlides(res.slides);
      setSelectedSlideIdx(0);
      setReplaceFile(null);
      setReplaceHtml('');
      setEditorMode('code');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to parse HTML.');
    } finally {
      setReplacing(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSaving(true);
    try {
      const updated = await adminApi.updatePoem(poem.id, {
        title: title.trim(),
        slug: slug.trim(),
        frameVariant,
        published,
        slides,
        story:
          aboutPoemText.trim() || aboutImageText.trim()
            ? {
                aboutPoem: aboutPoemText.trim() || undefined,
                aboutImage: aboutImageText.trim() || undefined,
              }
            : null,
      });
      onSaved(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update poem.';
      setLocalError(msg);
      onError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${poem.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 backdrop-blur-sm sm:p-5"
    >
      <form
        onSubmit={handleSave}
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#c8a46b]/35 bg-[#0b0d15] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200 uppercase">
              Edit Published Poem · Likes &amp; Comments Preserved
            </p>
            <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
              {poem.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit modal"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 text-[#cfc8bc] hover:border-[#c8a46b] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#c8a46b]/30 bg-[#07090f] px-3 py-2 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] text-[#cfc8bc] uppercase">
                URL Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugifyClient(e.target.value))}
                className="w-full rounded-lg border border-[#c8a46b]/30 bg-[#07090f] px-3 py-2 font-mono text-sm text-[#e2dbd0] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1.5 font-mono text-[10px] text-[#cfc8bc] uppercase">
                Frame Variant
              </p>
              <div className="flex flex-wrap gap-2">
                {FRAME_VARIANTS.map((fv) => (
                  <button
                    key={fv}
                    type="button"
                    onClick={() => setFrameVariant(fv)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[10px] ${
                      frameVariant === fv
                        ? 'border-[#c8a46b] bg-[#c8a46b]/24 text-[#f7ebd2]'
                        : 'border-white/15 text-[#cfc8bc]'
                    }`}
                  >
                    {FRAME_LABELS[fv]}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs text-[#e6dccb]">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="accent-[#c8a46b]"
              />
              Published in Public Gallery
            </label>
          </div>

          {/* Slide HTML / CSS Editor & Re-upload */}
          <div className="rounded-xl border border-[#c8a46b]/25 bg-[#07090f]/80 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <Code2 className="h-4 w-4 text-[#c8a46b]" />
                <span className="font-mono text-xs text-[#f3e5c8] uppercase">
                  Slide HTML &amp; CSS ({slides.length} slide{slides.length > 1 ? 's' : ''})
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorMode('code')}
                  className={`cursor-pointer rounded-lg border px-3 py-1 font-mono text-[10px] uppercase ${
                    editorMode === 'code'
                      ? 'border-[#c8a46b] bg-[#c8a46b]/20 text-[#f7ebd2]'
                      : 'border-white/15 text-[#b5afa5]'
                  }`}
                >
                  Edit HTML / CSS
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('reupload')}
                  className={`cursor-pointer rounded-lg border px-3 py-1 font-mono text-[10px] uppercase ${
                    editorMode === 'reupload'
                      ? 'border-cyan-300 bg-cyan-400/15 text-cyan-100'
                      : 'border-white/15 text-[#b5afa5]'
                  }`}
                >
                  Replace via HTML Upload
                </button>
              </div>
            </div>

            {editorMode === 'reupload' ? (
              <div className="space-y-4">
                <p className="text-xs text-[#bdb6aa]">
                  Upload or paste updated generator HTML to replace this poem&apos;s slides while keeping its likes, comments, slug, and notes. Changes only apply after you click <strong>Save Changes</strong>.
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#c8a46b]/40 bg-[#0a0d15] p-4 text-center hover:border-[#c8a46b]">
                    <Upload className="h-6 w-6 text-[#c8a46b]" />
                    <span className="mt-2 font-mono text-xs text-[#f3e5c8]">
                      {replaceFile ? replaceFile.name : 'Choose updated .HTML file'}
                    </span>
                    <input
                      type="file"
                      accept=".html,.htm,text/html"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        setReplaceFile(f);
                        if (f) setReplaceHtml('');
                      }}
                    />
                  </label>

                  <textarea
                    rows={5}
                    value={replaceHtml}
                    onChange={(e) => {
                      setReplaceHtml(e.target.value);
                      if (e.target.value) setReplaceFile(null);
                    }}
                    placeholder="Or paste updated <!DOCTYPE html>..."
                    className="rounded-xl border border-[#c8a46b]/25 bg-[#0a0d15] p-3 font-mono text-xs text-[#e2dbd0] placeholder-[#5c5850] focus:border-[#c8a46b] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleReplaceFromSource}
                    disabled={replacing || (!replaceFile && !replaceHtml.trim())}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-cyan-300/60 bg-cyan-400/15 px-4 py-2 font-mono text-xs text-cyan-100 uppercase hover:bg-cyan-400/25 disabled:opacity-45"
                  >
                    <FileCode2 className="h-3.5 w-3.5" />
                    {replacing ? 'Parsing...' : 'Parse & Load Preview'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Slide selector strip */}
                {slides.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {slides.map((s, idx) => (
                      <div
                        key={s.id}
                        className={`flex items-center gap-1.5 rounded-lg border p-1.5 transition ${
                          idx === selectedSlideIdx
                            ? 'border-[#c8a46b] bg-[#c8a46b]/15'
                            : 'border-white/12 bg-[#0b0d15]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedSlideIdx(idx)}
                          className="flex cursor-pointer items-center gap-2 pr-1"
                        >
                          <img
                            src={s.thumbUrl}
                            alt=""
                            className="h-10 w-6 rounded object-cover"
                          />
                          <span className="font-mono text-[10px] text-[#e6dccb]">
                            #{idx + 1} · {s.tone}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move slide left"
                          className="cursor-pointer p-1 text-[#d4cdc2] disabled:opacity-25"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, 1)}
                          disabled={idx === slides.length - 1}
                          aria-label="Move slide right"
                          className="cursor-pointer p-1 text-[#d4cdc2] disabled:opacity-25"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          aria-label="Remove slide"
                          className="cursor-pointer p-1 text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {activeSlide && (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Code editor */}
                    <div className="flex flex-col lg:col-span-8">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCodeTab('html')}
                            className={`cursor-pointer rounded px-3 py-1 font-mono text-[10px] uppercase ${
                              codeTab === 'html'
                                ? 'bg-[#c8a46b]/22 text-[#f7ebd2]'
                                : 'bg-white/5 text-[#a59f96] hover:text-white'
                            }`}
                          >
                            Slide HTML
                          </button>
                          <button
                            type="button"
                            onClick={() => setCodeTab('css')}
                            className={`cursor-pointer rounded px-3 py-1 font-mono text-[10px] uppercase ${
                              codeTab === 'css'
                                ? 'bg-cyan-400/20 text-cyan-100'
                                : 'bg-white/5 text-[#a59f96] hover:text-white'
                            }`}
                          >
                            Slide CSS
                          </button>
                        </div>

                        <span className="font-mono text-[10px] text-[#9e988e]">
                          Scripts stripped on save · Text synced to Reader Mode
                        </span>
                      </div>

                      <textarea
                        rows={15}
                        spellCheck={false}
                        value={codeTab === 'html' ? activeSlide.html : activeSlide.css}
                        onChange={(e) =>
                          updateActiveSlideField(codeTab, e.target.value)
                        }
                        className="w-full flex-1 rounded-xl border border-[#c8a46b]/25 bg-[#05060b] p-3 font-mono text-xs leading-relaxed text-[#e6e0d5] focus:border-[#c8a46b] focus:outline-none"
                      />
                    </div>

                    {/* Live framed preview */}
                    <div className="flex flex-col items-center justify-start lg:col-span-4">
                      <p className="mb-2 font-mono text-[10px] tracking-wider text-[#cfc8bc] uppercase">
                        Live Preview
                      </p>
                      <div style={{ width: '216px' }}>
                        <FrameOverlay
                          variant={frameVariant}
                          tone={activeSlide.tone}
                          compact
                        >
                          <ScaledSlideIframe
                            slide={activeSlide}
                            poemTitle={title}
                            slideIndex={selectedSlideIdx}
                            totalSlides={slides.length}
                            stageWidth={216}
                            stageHeight={384}
                          />
                        </FrameOverlay>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Dual Back-of-Card Notes */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#07090f] p-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-about-poem"
                className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] text-[#e6c98e] uppercase"
              >
                <BookOpen className="h-3 w-3" />
                About the Poem
              </label>
              <textarea
                id="edit-about-poem"
                rows={3}
                value={aboutPoemText}
                onChange={(e) => setAboutPoemText(e.target.value)}
                placeholder="Leave empty to omit..."
                className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#0b0d15] p-2.5 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-about-image"
                className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] text-cyan-200 uppercase"
              >
                <ImageIcon className="h-3 w-3" />
                About the Background Image
              </label>
              <textarea
                id="edit-about-image"
                rows={3}
                value={aboutImageText}
                onChange={(e) => setAboutImageText(e.target.value)}
                placeholder="Leave empty to omit..."
                className="w-full rounded-lg border border-cyan-300/25 bg-[#0b0d15] p-2.5 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-cyan-300 focus:outline-none"
              />
            </div>
          </div>

          {localError && (
            <p role="alert" className="text-xs text-rose-300">
              {localError}
            </p>
          )}
        </div>

        {/* Sticky footer */}
        <div className="flex shrink-0 justify-end gap-3 border-t border-white/10 bg-[#080a12] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-4 py-2 font-mono text-xs text-[#b5afa5] hover:text-white"
          >
            Cancel
          </button>
          <CyberHudFrame active>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="cursor-pointer bg-[#c8a46b]/22 px-5 py-2 font-display-cinzel text-xs tracking-[0.16em] text-[#f7ebd2] uppercase hover:bg-[#c8a46b]/35 disabled:opacity-45"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </CyberHudFrame>
        </div>
      </form>
    </div>
  );
};
