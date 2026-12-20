import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Feather,
  FileCode2,
  Image as ImageIcon,
  Lock,
  LogOut,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  type FrameVariant,
  type Poem,
  type ShelfItem,
  type Slide,
} from '@shared/types';
import { adminApi, type AdminCommentItem } from '@/services/adminApi';
import { AdminComposeTab } from '@/components/admin/AdminComposeTab';
import { AdminPoemEditModal } from '@/components/admin/AdminPoemEditModal';
import { AdminPoemsTab } from '@/components/admin/AdminPoemsTab';
import { AdminShelfTab } from '@/components/admin/AdminShelfTab';
import { FRAME_LABELS, FrameOverlay } from '@/components/frames/FrameOverlay';
import { ScaledSlideIframe } from '@/components/poem/ScaledSlideIframe';
import { VisitorAvatar } from '@/components/social/VisitorAvatar';
import { CyberHudFrame } from '@/components/ui/CyberFrame';

type AdminTab = 'compose' | 'ingest' | 'poems' | 'comments' | 'shelf';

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

export const AdminPage: React.FC = () => {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login form state
  const [secretInput, setSecretInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('compose');
  const [poems, setPoems] = useState<Poem[]>([]);
  const [comments, setComments] = useState<AdminCommentItem[]>([]);
  const [shelfItems, setShelfItems] = useState<ShelfItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [globalNotice, setGlobalNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
    link?: string;
  } | null>(null);

  // Ingest / New Poem state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedHtml, setPastedHtml] = useState('');
  const [parsing, setParsing] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);

  const [previewSlides, setPreviewSlides] = useState<Slide[]>([]);
  const [removedSlideUrls, setRemovedSlideUrls] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [frameVariant, setFrameVariant] = useState<FrameVariant>('obsidian-geo');
  const [published, setPublished] = useState(true);
  const [aboutPoemText, setAboutPoemText] = useState('');
  const [aboutImageText, setAboutImageText] = useState('');
  const [savingPoem, setSavingPoem] = useState(false);

  // Edit existing poem state
  const [editingPoem, setEditingPoem] = useState<Poem | null>(null);

  const loadAdminData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [poemList, commentList, shelfList] = await Promise.all([
        adminApi.listPoems(),
        adminApi.listComments(),
        adminApi.listShelfItems(),
      ]);
      setPoems(poemList);
      setComments(commentList);
      setShelfItems(shelfList);
    } catch (err) {
      setGlobalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load admin records.',
      });
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    adminApi
      .getSession()
      .then((res) => {
        setAuthenticated(res.authenticated);
        if (res.authenticated) {
          void loadAdminData();
        }
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setCheckingSession(false));
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput.trim()) return;
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await adminApi.login(secretInput.trim());
      setAuthenticated(res.authenticated);
      setSecretInput('');
      if (res.authenticated) {
        await loadAdminData();
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await adminApi.logout();
    setAuthenticated(false);
    setPoems([]);
    setComments([]);
    setShelfItems([]);
  };

  const handleParseHtml = async () => {
    setIngestError(null);
    setGlobalNotice(null);
    if (!selectedFile && !pastedHtml.trim()) {
      setIngestError('Choose an .html file or paste poem HTML first.');
      return;
    }

    setParsing(true);
    try {
      const res = selectedFile
        ? await adminApi.ingestPreviewFile(selectedFile)
        : await adminApi.ingestPreviewHtml(pastedHtml);

      setPreviewSlides(res.slides);
      setRemovedSlideUrls([]);
      setTitle(res.suggestedTitle);
      setSlug(res.suggestedSlug);
      setSlugManuallyEdited(false);
      // Pick fitting frame default based on tone
      const firstTone = res.slides[0]?.tone;
      setFrameVariant(firstTone === 'light' ? 'eclipse-celestial' : 'obsidian-geo');
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Failed to parse HTML.');
    } finally {
      setParsing(false);
    }
  };

  const movePreviewSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= previewSlides.length) return;
    const next = [...previewSlides];
    [next[index], next[target]] = [next[target], next[index]];
    setPreviewSlides(next.map((s, idx) => ({ ...s, order: idx })));
  };

  const removePreviewSlide = (index: number) => {
    if (previewSlides.length <= 1) return;
    const target = previewSlides[index];
    if (target) {
      setRemovedSlideUrls((prev) => [...prev, target.imageUrl, target.thumbUrl]);
    }
    setPreviewSlides((prev) =>
      prev.filter((_, i) => i !== index).map((s, idx) => ({ ...s, order: idx })),
    );
  };

  const handleCreatePoem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewSlides.length === 0 || !title.trim()) return;

    setSavingPoem(true);
    setIngestError(null);
    setGlobalNotice(null);
    try {
      const created = await adminApi.createPoem({
        title: title.trim(),
        slug: slug.trim() || undefined,
        slides: previewSlides,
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

      setGlobalNotice({
        type: 'ok',
        text: `Saved "${created.title}" (${created.published ? 'Published' : 'Draft'}).`,
        link: created.published ? `/poem/${created.slug}` : undefined,
      });

      // Reset ingest form
      setSelectedFile(null);
      setPastedHtml('');
      setPreviewSlides([]);
      setRemovedSlideUrls([]);
      setTitle('');
      setSlug('');
      setAboutPoemText('');
      setAboutImageText('');

      await loadAdminData();
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'Failed to save poem.');
    } finally {
      setSavingPoem(false);
    }
  };

  const startEditing = (poem: Poem) => {
    setEditingPoem(poem);
  };

  const handleDeletePoem = async (poemId: string) => {
    try {
      await adminApi.deletePoem(poemId);
      setPoems((curr) => curr.filter((p) => p.id !== poemId));
      setComments((curr) => curr.filter((c) => c.poemId !== poemId));
      setGlobalNotice({ type: 'ok', text: 'Poem and its assets deleted.' });
    } catch (err) {
      setGlobalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete poem.',
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await adminApi.deleteComment(commentId);
      setComments((curr) => curr.filter((c) => c.id !== commentId));
      setGlobalNotice({ type: 'ok', text: 'Comment removed.' });
    } catch (err) {
      setGlobalNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete comment.',
      });
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#07070b]">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#c8a46b]/30 border-t-[#c8a46b]" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-center bg-[#07070b] px-4 py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 30%, rgba(28, 36, 66, 0.42), #07070b 70%)',
          }}
        />

        <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#c8a46b]/35 bg-[#0a0d16]/92 p-7 shadow-[0_30px_90px_rgba(0,0,0,0.85)] backdrop-blur-xl">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8a46b]/40 bg-[#101423] text-[#c8a46b]">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200 uppercase">
                  Curator Sanctuary
                </p>
                <h1 className="font-serif-poem text-2xl text-[#f6f1e8]">
                  Admin Sign In
                </h1>
              </div>
            </div>

            <Link
              to="/"
              className="font-mono text-[11px] tracking-wider text-[#cfc8bc] underline decoration-[#c8a46b]/45 underline-offset-4 hover:text-[#e6c893]"
            >
              ← Gallery
            </Link>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-secret-input"
                className="mb-1.5 block font-mono text-[11px] tracking-wider text-[#d4cdc2] uppercase"
              >
                Admin Secret
              </label>
              <div className="relative">
                <input
                  id="admin-secret-input"
                  type={showSecret ? 'text' : 'password'}
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  placeholder="Enter ADMIN_SECRET..."
                  autoFocus
                  className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#06080d] px-4 py-3 pr-11 text-sm text-[#f4efe6] placeholder-[#6f6a61] focus:border-[#c8a46b] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  aria-label={showSecret ? 'Hide secret' : 'Show secret'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#a59f96] hover:text-[#e6c893]"
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <p role="alert" className="text-xs text-rose-300">
                {loginError}
              </p>
            )}

            <CyberHudFrame active className="w-full">
              <button
                type="submit"
                disabled={loginLoading || !secretInput.trim()}
                className="w-full cursor-pointer bg-[#c8a46b]/20 py-3 font-display-cinzel text-xs tracking-[0.2em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/32 disabled:opacity-45"
              >
                {loginLoading ? 'Verifying...' : 'Unlock Sanctuary'}
              </button>
            </CyberHudFrame>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#07070b] text-[#eae5dc]">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-40 border-b border-[#c8a46b]/20 bg-[#07070b]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#c8a46b]/40 bg-[#0e111b] text-[#c8a46b]">
              <Feather className="h-4 w-4" />
            </span>
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-cyan-200 uppercase">
                Admin Sanctuary
              </p>
              <h1 className="font-serif-poem text-2xl leading-none text-[#f6f1e8]">
                Nocturne &amp; Quill Studio
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'compose', label: 'Compose' },
                { id: 'ingest', label: 'Ingest HTML' },
                { id: 'poems', label: `Poems (${poems.length})` },
                { id: 'comments', label: `Comments (${comments.length})` },
                { id: 'shelf', label: `Books & Games (${shelfItems.length})` },
              ] as const
            ).map((tab) => (
              <CyberHudFrame key={tab.id} active={activeTab === tab.id}>
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase transition ${
                    activeTab === tab.id
                      ? 'bg-[#c8a46b]/24 text-[#f7ebd2]'
                      : 'bg-[#0d1019] text-[#d4cdc2] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              </CyberHudFrame>
            ))}

            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded border border-white/15 bg-[#0d1019] px-3 font-mono text-[10px] tracking-[0.14em] text-[#e0d8cb] uppercase transition hover:border-[#c8a46b]/60 hover:text-white"
            >
              Gallery
              <ExternalLink className="h-3 w-3" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded border border-rose-400/30 bg-rose-500/10 px-3 font-mono text-[10px] tracking-[0.14em] text-rose-200 uppercase transition hover:bg-rose-500/20"
            >
              <LogOut className="h-3 w-3" />
              Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {globalNotice && (
          <div
            role="status"
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              globalNotice.type === 'ok'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {globalNotice.text}
            </span>
            {globalNotice.link && (
              <Link
                to={globalNotice.link}
                className="font-mono text-xs underline underline-offset-4 hover:text-white"
              >
                View Live Poem →
              </Link>
            )}
          </div>
        )}

        {/* TAB 0: COMPOSE (IMAGE + TEXT) */}
        {activeTab === 'compose' && (
          <AdminComposeTab
            onCreated={() => {
              void loadAdminData();
            }}
            onNotice={(notice) => setGlobalNotice(notice)}
          />
        )}

        {/* TAB 1: INGEST & PREVIEW */}
        {activeTab === 'ingest' && (
          <div className="space-y-8">
            <section className="rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/90 p-5 sm:p-7">
              <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
                1. Upload or Paste Generator HTML
              </h2>
              <p className="mt-1 text-xs text-[#bdb6aa]">
                Scripts, inline handlers, and download buttons are stripped automatically; base64 backgrounds are optimized into WebP + thumbnails.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <label className="flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#c8a46b]/40 bg-[#07090f] p-6 text-center transition hover:border-[#c8a46b] hover:bg-[#c8a46b]/5">
                  <Upload className="h-7 w-7 text-[#c8a46b]" />
                  <span className="mt-3 font-display-cinzel text-xs tracking-[0.18em] text-[#f3e5c8] uppercase">
                    {selectedFile ? selectedFile.name : 'Choose Poem .HTML File'}
                  </span>
                  <span className="mt-1 font-mono text-[11px] text-[#9e988e]">
                    {selectedFile
                      ? `${Math.round(selectedFile.size / 1024)} KB selected`
                      : 'Single or multi-slide export (up to 20 MB)'}
                  </span>
                  <input
                    type="file"
                    accept=".html,.htm,text/html"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setSelectedFile(f);
                      if (f) setPastedHtml('');
                    }}
                  />
                </label>

                <div className="flex flex-col">
                  <label
                    htmlFor="paste-html-box"
                    className="mb-1.5 flex items-center gap-2 font-mono text-[11px] tracking-wider text-[#cfc8bc] uppercase"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-cyan-200" />
                    Or Paste Full HTML
                  </label>
                  <textarea
                    id="paste-html-box"
                    rows={6}
                    value={pastedHtml}
                    onChange={(e) => {
                      setPastedHtml(e.target.value);
                      if (e.target.value) setSelectedFile(null);
                    }}
                    placeholder="<!DOCTYPE html>..."
                    className="flex-1 rounded-xl border border-[#c8a46b]/25 bg-[#07090f] p-3 font-mono text-xs text-[#e2dbd0] placeholder-[#5c5850] focus:border-[#c8a46b] focus:outline-none"
                  />
                </div>
              </div>

              {ingestError && (
                <p role="alert" className="mt-4 text-xs text-rose-300">
                  {ingestError}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <CyberHudFrame active>
                  <button
                    type="button"
                    onClick={handleParseHtml}
                    disabled={parsing || (!selectedFile && !pastedHtml.trim())}
                    className="cursor-pointer bg-[#c8a46b]/20 px-6 py-2.5 font-display-cinzel text-xs tracking-[0.18em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/32 disabled:opacity-45"
                  >
                    {parsing ? 'Parsing & Optimizing...' : 'Parse & Preview Slides'}
                  </button>
                </CyberHudFrame>

                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="cursor-pointer text-xs text-[#a59f96] underline hover:text-white"
                  >
                    Clear file
                  </button>
                )}
              </div>
            </section>

            {/* Step 2: Live Slide Preview + Metadata Form */}
            {previewSlides.length > 0 && (
              <form
                onSubmit={handleCreatePoem}
                className="rounded-2xl border border-[#c8a46b]/30 bg-[#0b0d15]/90 p-5 sm:p-7"
              >
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="font-serif-poem text-2xl text-[#f6f1e8]">
                      2. Preview, Order Slides &amp; Publish
                    </h2>
                    <p className="font-mono text-[11px] text-cyan-200">
                      {previewSlides.length} SLIDE{previewSlides.length > 1 ? 'S' : ''} EXTRACTED
                    </p>
                  </div>
                </div>

                {/* Live Framed Slide Previews (Reorder / Remove) */}
                <div className="mb-8 flex flex-wrap justify-center gap-8 sm:justify-start">
                  {previewSlides.map((slide, idx) => (
                    <div key={slide.id} className="flex flex-col items-center gap-3">
                      <div style={{ width: '220px' }}>
                        <FrameOverlay variant={frameVariant} tone={slide.tone} compact>
                          <ScaledSlideIframe
                            slide={slide}
                            poemTitle={title || 'Preview'}
                            slideIndex={idx}
                            totalSlides={previewSlides.length}
                            stageWidth={220}
                            stageHeight={391}
                          />
                        </FrameOverlay>
                      </div>

                      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#07090f] px-3 py-1">
                        <span className="font-mono text-[10px] text-[#e0c084] uppercase">
                          #{idx + 1} · {slide.tone}
                        </span>
                        <button
                          type="button"
                          onClick={() => movePreviewSlide(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move slide left"
                          className="cursor-pointer p-1 text-[#d4cdc2] hover:text-white disabled:opacity-25"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePreviewSlide(idx, 1)}
                          disabled={idx === previewSlides.length - 1}
                          aria-label="Move slide right"
                          className="cursor-pointer p-1 text-[#d4cdc2] hover:text-white disabled:opacity-25"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        {previewSlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePreviewSlide(idx)}
                            aria-label="Remove slide"
                            className="cursor-pointer p-1 text-rose-300 hover:text-rose-200"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-[#cfc8bc] uppercase">
                      Poem Title
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTitle(val);
                        if (!slugManuallyEdited) {
                          setSlug(slugifyClient(val));
                        }
                      }}
                      className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#07090f] px-3.5 py-2.5 text-sm text-[#f4efe6] focus:border-[#c8a46b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-[#cfc8bc] uppercase">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setSlug(slugifyClient(e.target.value));
                      }}
                      className="w-full rounded-xl border border-[#c8a46b]/30 bg-[#07090f] px-3.5 py-2.5 font-mono text-sm text-[#e2dbd0] focus:border-[#c8a46b] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-[#cfc8bc] uppercase">
                      Abstract Frame Variant
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {FRAME_VARIANTS.map((fv) => (
                        <button
                          key={fv}
                          type="button"
                          onClick={() => setFrameVariant(fv)}
                          className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-[11px] transition ${
                            frameVariant === fv
                              ? 'border-[#c8a46b] bg-[#c8a46b]/22 text-[#f7ebd2]'
                              : 'border-white/15 bg-[#07090f] text-[#cfc8bc] hover:border-[#c8a46b]/55'
                          }`}
                        >
                          {FRAME_LABELS[fv]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-[#cfc8bc] uppercase">
                      Visibility
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPublished(true)}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs ${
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
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 font-mono text-xs ${
                          !published
                            ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                            : 'border-white/15 bg-[#07090f] text-[#a59f96]'
                        }`}
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Hidden Draft
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optional Back-of-Card Notes (poem, image, or both) */}
                <div className="mt-6 rounded-xl border border-white/10 bg-[#07090f]/75 p-4">
                  <p className="mb-3 font-mono text-xs text-[#e6dccb] uppercase">
                    Optional Back-of-Card Notes{' '}
                    <span className="text-[#9e988e] normal-case">
                      — fill either one, both, or leave empty
                    </span>
                  </p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="ingest-about-poem"
                        className="mb-1.5 inline-flex items-center gap-2 font-mono text-[11px] text-[#e6c98e] uppercase"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        About the Poem
                      </label>
                      <textarea
                        id="ingest-about-poem"
                        rows={3}
                        value={aboutPoemText}
                        onChange={(e) => setAboutPoemText(e.target.value)}
                        placeholder="What inspired this poem, when you wrote it, its meaning..."
                        className="w-full rounded-lg border border-[#c8a46b]/25 bg-[#0a0d15] p-3 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-[#c8a46b] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ingest-about-image"
                        className="mb-1.5 inline-flex items-center gap-2 font-mono text-[11px] text-cyan-200 uppercase"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        About the Background Image
                      </label>
                      <textarea
                        id="ingest-about-image"
                        rows={3}
                        value={aboutImageText}
                        onChange={(e) => setAboutImageText(e.target.value)}
                        placeholder="Where the photo is from, the memory or mood behind it..."
                        className="w-full rounded-lg border border-cyan-300/25 bg-[#0a0d15] p-3 text-sm text-[#ece6dc] placeholder-[#68645d] focus:border-cyan-300 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <CyberHudFrame active>
                    <button
                      type="submit"
                      disabled={savingPoem || !title.trim()}
                      className="inline-flex cursor-pointer items-center gap-2 bg-[#c8a46b]/22 px-7 py-3 font-display-cinzel text-xs tracking-[0.2em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/35 disabled:opacity-45"
                    >
                      <Save className="h-4 w-4" />
                      {savingPoem
                        ? 'Saving...'
                        : published
                          ? 'Publish Poem'
                          : 'Save Draft'}
                    </button>
                  </CyberHudFrame>
                </div>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: MANAGE POEMS */}
        {activeTab === 'poems' && (
          <AdminPoemsTab
            poems={poems}
            loading={loadingList}
            onChange={setPoems}
            onEdit={startEditing}
            onDelete={(poemId) => void handleDeletePoem(poemId)}
            onNotice={(notice) => setGlobalNotice(notice)}
          />
        )}

        {/* TAB 3: MODERATE COMMENTS */}
        {activeTab === 'comments' && (
          <div className="space-y-4">
            {comments.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0b0d15] p-10 text-center">
                <p className="font-serif-poem text-2xl text-[#d4cdc2] italic">
                  No reader notes to moderate right now.
                </p>
              </div>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#0b0d15]/90 p-4"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <VisitorAvatar avatarId={c.author.avatarId} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[#f4efe6]">
                          {c.author.username ?? 'Anonymous'}
                        </span>
                        <span className="text-[#78726a]">on</span>
                        <Link
                          to={`/poem/${c.poemSlug}`}
                          className="font-serif-poem text-base text-[#e0c084] hover:underline"
                        >
                          {c.poemTitle}
                        </Link>
                        <span className="font-mono text-[10px] text-[#9e988e]">
                          {new Date(c.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#dbd4c8]">
                        {c.text}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteComment(c.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 font-mono text-[10px] text-rose-200 uppercase transition hover:bg-rose-500/22"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        )}
        {/* TAB 4: BOOKS & GAMES (SHELF CRUD) */}
        {activeTab === 'shelf' && (
          <AdminShelfTab
            items={shelfItems}
            onChange={setShelfItems}
            onNotice={(notice) => setGlobalNotice(notice)}
          />
        )}
      </main>

      {/* Edit Existing Poem Modal */}
      {editingPoem && (
        <AdminPoemEditModal
          poem={editingPoem}
          onClose={() => setEditingPoem(null)}
          onSaved={(updated) => {
            setPoems((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
            setEditingPoem(null);
            setGlobalNotice({
              type: 'ok',
              text: `Updated "${updated.title}".`,
              link: updated.published ? `/poem/${updated.slug}` : undefined,
            });
          }}
          onError={(msg) => setGlobalNotice({ type: 'err', text: msg })}
        />
      )}
    </div>
  );
};
