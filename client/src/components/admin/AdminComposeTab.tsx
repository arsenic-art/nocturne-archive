import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { type FrameVariant, type Poem, type Slide } from '@shared/types';
import {
  buildComposedSlide,
  computeComposedTypography,
  MOOD_PRESET_LIST,
  MOOD_PRESETS,
  type FocalPoint,
  type OverlayStrength,
  type SlideMoodPreset,
  type TextAlign,
  type VerticalAlign,
} from '@shared/utils/composeSlide';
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

const TEXT_SCALES: { label: string; value: number }[] = [
  { label: '0.9×', value: 0.9 },
  { label: 'Auto', value: 1 },
  { label: '1.1×', value: 1.1 },
  { label: '1.2×', value: 1.2 },
];

interface DraftSlide {
  localId: string;
  imageUrl: string;
  thumbUrl: string;
  fileName: string;
  uploading: boolean;
  uploadError: string | null;
  suggestedMood: SlideMoodPreset | null;
  detectReason: string | null;
  mood: SlideMoodPreset;
  overlayStrength: OverlayStrength;
  verticalAlign: VerticalAlign;
  textAlign: TextAlign;
  focalPoint: FocalPoint;
  sizeScale: number;
  tag: string;
  poemText: string;
}

function makeEmptySlide(): DraftSlide {
  return {
    localId: `compose-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    imageUrl: '',
    thumbUrl: '',
    fileName: '',
    uploading: false,
    uploadError: null,
    suggestedMood: null,
    detectReason: null,
    mood: 'dark',
    overlayStrength: 'balanced',
    verticalAlign: 'bottom',
    textAlign: 'left',
    focalPoint: 'center',
    sizeScale: 1,
    tag: '',
    poemText: '',
  };
}

function slugifyClient(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface AdminComposeTabProps {
  onCreated: (poem: Poem) => void;
  onNotice: (notice: { type: 'ok' | 'err'; text: string; link?: string }) => void;
}

export const AdminComposeTab: React.FC<AdminComposeTabProps> = ({
  onCreated,
  onNotice,
}) => {
  const [slides, setSlides] = useState<DraftSlide[]>(() => [makeEmptySlide()]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [removedSlideUrls, setRemovedSlideUrls] = useState<string[]>([]);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [frameVariant, setFrameVariant] = useState<FrameVariant>('obsidian-geo');
  const [published, setPublished] = useState(true);
  const [aboutPoemText, setAboutPoemText] = useState('');
  const [aboutImageText, setAboutImageText] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const active = slides[activeIdx] ?? slides[0];

  const updateActive = (patch: Partial<DraftSlide>) => {
    const targetId = active?.localId;
    if (!targetId) return;
    setSlides((curr) =>
      curr.map((s) => (s.localId === targetId ? { ...s, ...patch } : s)),
    );
  };

  const handleUploadImage = async (file: File | null) => {
    if (!file || !active) return;
    const targetId = active.localId;
    const prevUrls = [active.imageUrl, active.thumbUrl].filter(Boolean);

    setFormError(null);
    setSlides((curr) =>
      curr.map((s) =>
        s.localId === targetId
          ? { ...s, uploading: true, uploadError: null, fileName: file.name }
          : s,
      ),
    );

    try {
      const uploaded = await adminApi.uploadSlideImage(file);
      if (prevUrls.length > 0) {
        setRemovedSlideUrls((prev) => [...prev, ...prevUrls]);
      }
      setSlides((curr) =>
        curr.map((s) =>
          s.localId === targetId
            ? {
                ...s,
                imageUrl: uploaded.imageUrl,
                thumbUrl: uploaded.thumbUrl,
                suggestedMood: uploaded.suggestedMood,
                detectReason: uploaded.reason,
                mood: uploaded.suggestedMood,
                uploading: false,
                uploadError: null,
              }
            : s,
        ),
      );
      if (activeIdx === 0) {
        setFrameVariant(
          uploaded.suggestedTone === 'light' ? 'eclipse-celestial' : 'obsidian-geo',
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setSlides((curr) =>
        curr.map((s) =>
          s.localId === targetId ? { ...s, uploading: false, uploadError: msg } : s,
        ),
      );
    }
  };

  const addSlide = () => {
    const next = makeEmptySlide();
    setSlides((curr) => [...curr, next]);
    setActiveIdx(slides.length);
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    setSlides((curr) => {
      const next = [...curr];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setActiveIdx(target);
  };

  const removeSlide = (index: number) => {
    if (slides.length <= 1) return;
    const doomed = slides[index];
    if (doomed?.imageUrl || doomed?.thumbUrl) {
      setRemovedSlideUrls((prev) =>
        [...prev, doomed.imageUrl, doomed.thumbUrl].filter(Boolean),
      );
    }
    const next = slides.filter((_, i) => i !== index);
    setSlides(next);
    setActiveIdx((prev) => Math.max(0, Math.min(prev, next.length - 1)));
  };

  const activePreviewSlide: Slide | null = useMemo(() => {
    if (!active) return null;
    const composed = buildComposedSlide({
      id: active.localId,
      imageUrl: active.imageUrl || '/assets/hero-nocturne.svg',
      imageAlt: active.tag || title || 'Poem artwork',
      tag: active.tag || (slides.length === 1 ? title : ''),
      poemText:
        active.poemText ||
        'paste your poem lines here\nand watch the light settle\ninto the frame',
      mood: active.mood,
      overlayStrength: active.overlayStrength,
      verticalAlign: active.verticalAlign,
      textAlign: active.textAlign,
      focalPoint: active.focalPoint,
      sizeScale: active.sizeScale,
    });
    return {
      id: active.localId,
      order: activeIdx,
      imageUrl: active.imageUrl || '/assets/hero-nocturne.svg',
      thumbUrl: active.thumbUrl || '/assets/hero-nocturne.svg',
      ...composed,
    };
  }, [active, activeIdx, slides.length, title]);

  const activeTypo = useMemo(
    () => computeComposedTypography(active?.poemText || '', active?.sizeScale ?? 1),
    [active?.poemText, active?.sizeScale],
  );

  const moodPreviewSlides = useMemo(() => {
    if (!active) return [];
    const snippet =
      active.poemText.trim() || 'quiet ink beneath\nthe midnight frame';
    const previewTag = active.tag || (slides.length === 1 ? title : '');
    const img = active.imageUrl || '/assets/hero-nocturne.svg';
    return MOOD_PRESET_LIST.map((moodId) => {
      const composed = buildComposedSlide({
        id: `preview-${moodId}`,
        imageUrl: img,
        imageAlt: moodId,
        tag: previewTag,
        poemText: snippet,
        mood: moodId,
        overlayStrength: active.overlayStrength,
        verticalAlign: active.verticalAlign,
        textAlign: active.textAlign,
        focalPoint: active.focalPoint,
        sizeScale: active.sizeScale,
      });
      const slide: Slide = {
        id: `preview-${moodId}`,
        order: 0,
        imageUrl: img,
        thumbUrl: img,
        ...composed,
      };
      return { moodId, meta: MOOD_PRESETS[moodId], slide };
    });
  }, [active, slides.length, title]);

  const anyUploading = slides.some((s) => s.uploading);
  const missingImageIdx = slides.findIndex((s) => !s.imageUrl);
  const missingTextIdx = slides.findIndex((s) => !s.poemText.trim());

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Enter a poem title before publishing.');
      return;
    }
    if (anyUploading) {
      setFormError('Wait for image uploads to finish before saving.');
      return;
    }
    if (missingImageIdx !== -1) {
      setActiveIdx(missingImageIdx);
      setFormError(`Upload a background photo for Slide #${missingImageIdx + 1}.`);
      return;
    }
    if (missingTextIdx !== -1) {
      setActiveIdx(missingTextIdx);
      setFormError(`Add poem text for Slide #${missingTextIdx + 1}.`);
      return;
    }

    setSaving(true);
    try {
      const builtSlides: Slide[] = slides.map((s, idx) => {
        const composed = buildComposedSlide({
          id: `slide-${Date.now()}-${idx}`,
          imageUrl: s.imageUrl,
          imageAlt: s.tag || title || `Slide ${idx + 1} artwork`,
          tag: s.tag.trim() || (slides.length === 1 ? title.trim() : ''),
          poemText: s.poemText,
          mood: s.mood,
          overlayStrength: s.overlayStrength,
          verticalAlign: s.verticalAlign,
          textAlign: s.textAlign,
          focalPoint: s.focalPoint,
          sizeScale: s.sizeScale,
        });
        return {
          id: `slide-${Date.now()}-${idx}`,
          order: idx,
          imageUrl: s.imageUrl,
          thumbUrl: s.thumbUrl,
          ...composed,
        };
      });

      const created = await adminApi.createPoem({
        title: title.trim(),
        slug: slug.trim() || undefined,
        slides: builtSlides,
        frameVariant,
        published,
        story:
          aboutPoemText.trim() || aboutImageText.trim()
            ? {
                aboutPoem: aboutPoemText.trim() || undefined,
                aboutImage: aboutImageText.trim() || undefined,
              }
            : null,
        removedSlideUrls,
      });

      onNotice({
        type: 'ok',
        text: `Published "${created.title}" (${created.published ? 'Live' : 'Draft'}).`,
        link: created.published ? `/poem/${created.slug}` : undefined,
      });
      onCreated(created);

      setSlides([makeEmptySlide()]);
      setActiveIdx(0);
      setRemovedSlideUrls([]);
      setTitle('');
      setSlug('');
      setSlugManuallyEdited(false);
      setAboutPoemText('');
      setAboutImageText('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save poem.');
    } finally {
      setSaving(false);
    }
  };

  if (!active || !activePreviewSlide) return null;

  return (
    <form onSubmit={handlePublish} className="space-y-6">
      {/* Multi-slide strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c8a46b]/22 bg-[#0b0d15]/90 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {slides.map((s, idx) => (
            <div
              key={s.localId}
              className={`inline-flex items-center gap-1 rounded-lg border p-1 transition ${
                idx === activeIdx
                  ? 'border-[#c8a46b] bg-[#c8a46b]/18'
                  : 'border-white/12 bg-[#07090f]'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="inline-flex cursor-pointer items-center gap-2 px-2 py-1 font-mono text-[11px] text-[#f3e5c8]"
              >
                {s.thumbUrl ? (
                  <img
                    src={s.thumbUrl}
                    alt=""
                    className="h-6 w-3.5 rounded object-cover"
                  />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-[#8c867c]" />
                )}
                <span>#{idx + 1}</span>
                {s.uploading && (
                  <span className="h-2.5 w-2.5 animate-spin rounded-full border border-[#c8a46b]/40 border-t-[#c8a46b]" />
                )}
              </button>

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move slide left"
                    className="cursor-pointer p-1 text-[#cfc8bc] hover:text-white disabled:opacity-25"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlide(idx, 1)}
                    disabled={idx === slides.length - 1}
                    aria-label="Move slide right"
                    className="cursor-pointer p-1 text-[#cfc8bc] hover:text-white disabled:opacity-25"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSlide(idx)}
                    aria-label="Remove slide"
                    className="cursor-pointer p-1 text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addSlide}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-300/45 bg-cyan-400/12 px-3 py-1.5 font-mono text-[11px] text-cyan-100 uppercase transition hover:bg-cyan-400/22"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Slide
        </button>
      </div>

      {/* Main Composer Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Background Photo */}
          <section className="rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/90 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
                1. Background Photo
              </h2>
              {active.suggestedMood && (
                <button
                  type="button"
                  onClick={() => updateActive({ mood: active.suggestedMood! })}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-cyan-300/40 bg-cyan-400/12 px-3 py-1 font-mono text-[10px] text-cyan-100 uppercase hover:bg-cyan-400/20"
                >
                  <Sparkles className="h-3 w-3" />
                  Auto: {MOOD_PRESETS[active.suggestedMood].label}
                  {active.detectReason ? ` · ${active.detectReason}` : ''}
                </button>
              )}
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0] ?? null;
                if (file) void handleUploadImage(file);
              }}
              className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#c8a46b]/45 bg-[#07090f] p-5 text-center transition hover:border-[#c8a46b] hover:bg-[#c8a46b]/5"
            >
              {active.uploading ? (
                <>
                  <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#c8a46b]/30 border-t-[#c8a46b]" />
                  <span className="mt-2.5 font-mono text-xs text-[#f3e5c8]">
                    Optimizing &amp; detecting mood…
                  </span>
                </>
              ) : (
                <>
                  <Upload className="h-6 w-6 text-[#c8a46b]" />
                  <span className="mt-2 font-display-cinzel text-xs tracking-[0.16em] text-[#f3e5c8] uppercase">
                    {active.imageUrl
                      ? `Replace Photo (${active.fileName || 'uploaded'})`
                      : 'Drop or Choose Background Photo'}
                  </span>
                  <span className="mt-1 font-mono text-[11px] text-[#9e988e]">
                    PNG, JPEG, WebP, GIF (max 10 MB) — auto-converted to WebP + thumbnail
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  if (f) void handleUploadImage(f);
                  e.target.value = '';
                }}
              />
            </label>

            {active.uploadError && (
              <p role="alert" className="mt-2 text-xs text-rose-300">
                {active.uploadError}
              </p>
            )}
          </section>

          {/* 2. Poem Text & Tag */}
          <section className="space-y-4 rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
                2. Poem Text
              </h2>
              <span className="font-mono text-[10px] text-[#a59f96] uppercase">
                {activeTypo.lineCount} line{activeTypo.lineCount === 1 ? '' : 's'} · auto scale{' '}
                {activeTypo.boost.toFixed(2)}×
              </span>
            </div>

            <div>
              <label
                htmlFor="compose-poem-text"
                className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase"
              >
                Verse (Enter = new line, blank line = stanza break)
              </label>
              <textarea
                id="compose-poem-text"
                rows={9}
                value={active.poemText}
                onChange={(e) => updateActive({ poemText: e.target.value })}
                placeholder={`i crave to hold hands\ni crave to spend\njust a little time with you\n\nthough we haven't met`}
                className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#07090f] p-3.5 font-serif-poem text-xl leading-relaxed text-[#f4efe6] italic placeholder-[#5c5850] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="compose-slide-tag"
                className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase"
              >
                Small Header Tag Inside Slide{' '}
                <span className="text-[#8c867c] normal-case">(optional — defaults to Title)</span>
              </label>
              <input
                id="compose-slide-tag"
                type="text"
                value={active.tag}
                onChange={(e) => updateActive({ tag: e.target.value })}
                placeholder={title || 'e.g. the glowing door'}
                className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#07090f] px-3 py-2 font-mono text-xs text-[#ece6dc] placeholder-[#5c5850] focus:border-[#c8a46b] focus:outline-none"
              />
            </div>
          </section>

          {/* 3. Preview All Moods Side-by-Side */}
          <section className="rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/90 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
                3. Compare Moods &amp; Pick One
              </h2>
              <span className="font-mono text-[10px] text-[#a59f96]">
                {MOOD_PRESETS[active.mood].description}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {moodPreviewSlides.map(({ moodId, meta, slide }) => {
                const selected = active.mood === moodId;
                const isSuggested = active.suggestedMood === moodId;
                return (
                  <button
                    key={moodId}
                    type="button"
                    onClick={() => updateActive({ mood: moodId })}
                    aria-pressed={selected}
                    className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2 transition ${
                      selected
                        ? 'border-[#c8a46b] bg-[#c8a46b]/18 ring-1 ring-[#c8a46b]/55'
                        : 'border-white/12 bg-[#07090f] hover:border-[#c8a46b]/50'
                    }`}
                  >
                    <div className="relative overflow-hidden rounded" style={{ width: '88px', height: '156px' }}>
                      <ScaledSlideIframe
                        slide={slide}
                        poemTitle={`${meta.label} mood preview`}
                        slideIndex={0}
                        totalSlides={1}
                        stageWidth={88}
                        stageHeight={156}
                        hiddenFromScreenReaders
                      />
                      {isSuggested && (
                        <span className="absolute top-1 left-1 rounded bg-cyan-400/90 px-1.5 py-0.5 font-mono text-[8px] font-semibold tracking-wider text-[#051018] uppercase">
                          Auto
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-mono text-[10px] tracking-wider uppercase ${
                        selected ? 'text-[#f7ebd2]' : 'text-[#cfc8bc]'
                      }`}
                    >
                      {meta.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Polish Controls */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Overlay Strength
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['subtle', 'balanced', 'strong'] as OverlayStrength[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateActive({ overlayStrength: val })}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase ${
                        active.overlayStrength === val
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Text Position
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['bottom', 'center', 'top'] as VerticalAlign[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateActive({ verticalAlign: val })}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase ${
                        active.verticalAlign === val
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Alignment &amp; Photo Focus
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['left', 'center'] as TextAlign[]).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateActive({ textAlign: val })}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase ${
                        active.textAlign === val
                          ? 'border-cyan-300 bg-cyan-400/18 text-cyan-100'
                          : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                  <span className="mx-1 self-center text-white/15">|</span>
                  {(['top', 'center', 'bottom'] as FocalPoint[]).map((val) => (
                    <button
                      key={`f-${val}`}
                      type="button"
                      onClick={() => updateActive({ focalPoint: val })}
                      className={`cursor-pointer rounded-md border px-2 py-1 font-mono text-[10px] uppercase ${
                        active.focalPoint === val
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 font-mono text-[10px] text-[#cfc8bc] uppercase">
                  Text Size Fine-Tune
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TEXT_SCALES.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => updateActive({ sizeScale: opt.value })}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase ${
                        active.sizeScale === opt.value
                          ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                          : 'border-white/12 bg-[#07090f] text-[#b5afa5]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Live Framed Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-[78px] flex flex-col items-center rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/90 p-5">
            <div className="mb-3 flex w-full items-center justify-between">
              <span className="font-mono text-[10px] tracking-[0.18em] text-cyan-200 uppercase">
                Live Preview · Slide #{activeIdx + 1}
              </span>
              <span className="font-mono text-[10px] text-[#e0c084] uppercase">
                {MOOD_PRESETS[active.mood].label}
              </span>
            </div>

            <div className="relative" style={{ width: '280px' }}>
              <FrameOverlay variant={frameVariant} tone={activePreviewSlide.tone} compact>
                <ScaledSlideIframe
                  slide={activePreviewSlide}
                  poemTitle={title || 'Composed Preview'}
                  slideIndex={activeIdx}
                  totalSlides={slides.length}
                  stageWidth={280}
                  stageHeight={498}
                />
              </FrameOverlay>
              {!active.imageUrl && (
                <div className="pointer-events-none absolute top-2 right-2 rounded bg-black/70 px-2 py-0.5 font-mono text-[9px] text-[#e6c98e] uppercase">
                  Sample Backdrop
                </div>
              )}
            </div>

            <div className="mt-5 w-full">
              <p className="mb-2 text-center font-mono text-[10px] text-[#cfc8bc] uppercase">
                Abstract Frame Variant
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {FRAME_VARIANTS.map((fv) => (
                  <button
                    key={fv}
                    type="button"
                    onClick={() => setFrameVariant(fv)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[10px] transition ${
                      frameVariant === fv
                        ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                        : 'border-white/12 bg-[#07090f] text-[#cfc8bc] hover:border-[#c8a46b]/55'
                    }`}
                  >
                    {FRAME_LABELS[fv]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metadata, Notes & Publish */}
      <section className="rounded-2xl border border-[#c8a46b]/30 bg-[#0b0d15]/90 p-5 sm:p-6">
        <h2 className="mb-4 font-serif-poem text-2xl text-[#f6f1e8]">
          4. Details &amp; Publish
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase">
              Poem Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                const val = e.target.value;
                setTitle(val);
                if (!slugManuallyEdited) setSlug(slugifyClient(val));
              }}
              placeholder="e.g. The Glowing Door"
              className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#07090f] px-3.5 py-2.5 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugManuallyEdited(true);
                setSlug(slugifyClient(e.target.value));
              }}
              placeholder="the-glowing-door"
              className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#07090f] px-3.5 py-2.5 font-mono text-sm text-[#e2dbd0] focus:border-[#c8a46b] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] text-[#cfc8bc] uppercase">
              Visibility
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPublished(true)}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-2.5 font-mono text-xs ${
                  published
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/15 bg-[#07090f] text-[#a59f96]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Published
              </button>
              <button
                type="button"
                onClick={() => setPublished(false)}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border py-2.5 font-mono text-xs ${
                  !published
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                    : 'border-white/15 bg-[#07090f] text-[#a59f96]'
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                Draft
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#07090f]/75 p-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="compose-about-poem"
              className="mb-1.5 inline-flex items-center gap-2 font-mono text-[10px] text-[#e6c98e] uppercase"
            >
              <BookOpen className="h-3.5 w-3.5" />
              About the Poem (optional)
            </label>
            <textarea
              id="compose-about-poem"
              rows={3}
              value={aboutPoemText}
              onChange={(e) => setAboutPoemText(e.target.value)}
              placeholder="What inspired it, when you wrote it..."
              className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#0a0d15] p-3 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-[#c8a46b] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="compose-about-image"
              className="mb-1.5 inline-flex items-center gap-2 font-mono text-[10px] text-cyan-200 uppercase"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              About the Background Image (optional)
            </label>
            <textarea
              id="compose-about-image"
              rows={3}
              value={aboutImageText}
              onChange={(e) => setAboutImageText(e.target.value)}
              placeholder="Where the photo is from, the mood behind it..."
              className="w-full rounded-lg border border-cyan-300/25 bg-[#0a0d15] p-3 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-cyan-300 focus:outline-none"
            />
          </div>
        </div>

        {formError && (
          <p role="alert" className="mt-4 text-xs text-rose-300">
            {formError}
          </p>
        )}

        <div className="mt-5 flex justify-end">
          <CyberHudFrame active>
            <button
              type="submit"
              disabled={saving || anyUploading}
              className="inline-flex cursor-pointer items-center gap-2 bg-[#c8a46b]/22 px-7 py-3 font-display-cinzel text-xs tracking-[0.2em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/35 disabled:opacity-45"
            >
              <Save className="h-4 w-4" />
              {saving
                ? 'Publishing...'
                : published
                  ? 'Publish Poem'
                  : 'Save Draft'}
            </button>
          </CyberHudFrame>
        </div>
      </section>
    </form>
  );
};
