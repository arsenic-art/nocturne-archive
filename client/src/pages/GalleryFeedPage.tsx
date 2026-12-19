import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Feather, RefreshCw } from 'lucide-react';
import {
  resolveStoryNotes,
  type Poem,
  type PoemComment,
  type PoemSummary,
  type VisitorIdentity,
} from '@shared/types';
import { poemApi } from '@/services/poemApi';
import { AtmosphericBackdrop } from '@/components/layout/AtmosphericBackdrop';
import { Navbar } from '@/components/layout/Navbar';
import { HeroSection } from '@/components/layout/HeroSection';
import { PoemFlipCard } from '@/components/poem/PoemFlipCard';
import { PoemActionRail } from '@/components/poem/PoemActionRail';
import { CommentsDrawer } from '@/components/poem/CommentsDrawer';
import { IndexOverlay } from '@/components/poem/IndexOverlay';
import { ReaderModal } from '@/components/poem/ReaderModal';
import { VerticalChapterRail } from '@/components/poem/VerticalChapterRail';
import { LeftFolioHud } from '@/components/poem/LeftFolioHud';
import { ShelfSection } from '@/components/shelf/ShelfSection';
import { FloatingParticles } from '@/components/ui/FloatingParticles';
import { InteractiveCanvas } from '@/components/ui/InteractiveCanvas';
import { CursorGlow } from '@/components/ui/CursorGlow';
import { useRavens } from '@/components/ravens/RavenContext';
import { usePoemStageSize } from '@/hooks/usePoemStageSize';
import { nocturnalAudio } from '@/utils/soundscape';

export const GalleryFeedPage: React.FC = () => {
  const { slug: initialSlug } = useParams<{ slug?: string }>();
  const {
    setAvoidCenterColumn,
    triggerScrollCross,
    triggerLikeFlourish,
    triggerScatter,
  } = useRavens();

  const [poems, setPoems] = useState<Poem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'hero' | 'poem' | 'shelf'>('hero');
  const [activePoemIndex, setActivePoemIndex] = useState<number>(-1);
  const [flippedSlug, setFlippedSlug] = useState<string | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [spotlightEnabled, setSpotlightEnabled] = useState(false);

  const [commentsByPoem, setCommentsByPoem] = useState<Record<string, PoemComment[]>>({});
  const [identity, setIdentity] = useState<VisitorIdentity>({
    username: null,
    avatarId: 0,
  });

  const feedRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const initialDeepLinkHandledRef = useRef(false);
  const lockObserverUntilRef = useRef(0);

  const { stageWidth, stageHeight, isDesktop, isCompactPhone, isShortViewport } =
    usePoemStageSize(commentsOpen);

  // Auto-unlock soothing ambient music on first gesture (unless clicking the Music toggle directly)
  useEffect(() => {
    const onFirstGesture = async (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-audio-toggle="true"]')) {
        return;
      }
      const playing = await nocturnalAudio.unlockOnFirstGesture();
      setAudioEnabled(playing);
      if (playing) {
        window.removeEventListener('click', onFirstGesture);
        window.removeEventListener('touchend', onFirstGesture);
        window.removeEventListener('keydown', onFirstGesture);
      }
    };
    window.addEventListener('click', onFirstGesture, { passive: true });
    window.addEventListener('touchend', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('click', onFirstGesture);
      window.removeEventListener('touchend', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [loadedPoems, visitorId] = await Promise.all([
        poemApi.listFullPoems(),
        poemApi.getVisitorIdentity().catch(() => ({ username: null, avatarId: 0 })),
      ]);
      setPoems(loadedPoems);
      setIdentity(visitorId);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load the poetry archive.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (loading || initialDeepLinkHandledRef.current || poems.length === 0) return;
    initialDeepLinkHandledRef.current = true;

    if (initialSlug) {
      const idx = poems.findIndex((p) => p.slug === initialSlug);
      const targetEl = idx >= 0 ? sectionRefs.current[initialSlug] : null;
      if (idx >= 0 && targetEl && feedRef.current) {
        lockObserverUntilRef.current = Date.now() + 450;
        setActiveSection('poem');
        setActivePoemIndex(idx);
        setAvoidCenterColumn(true);
        feedRef.current.scrollTo({
          top: targetEl.offsetTop,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    }
  }, [initialSlug, loading, poems, setAvoidCenterColumn]);

  useEffect(() => {
    const root = feedRef.current;
    if (!root || loading || poems.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lockObserverUntilRef.current) return;

        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (!bestEntry) return;

        const el = bestEntry.target as HTMLElement;
        if (el.dataset.sectionType === 'hero') {
          setActiveSection('hero');
          setActivePoemIndex((prev) => {
            if (prev >= 0) triggerScrollCross(-1);
            return -1;
          });
          setAvoidCenterColumn(false);
          setFlippedSlug(null);
          setCommentsOpen(false);
          setReaderOpen(false);
          if (window.location.pathname !== '/') {
            window.history.replaceState(null, '', '/');
          }
          return;
        }

        if (el.dataset.sectionType === 'shelf') {
          setActiveSection('shelf');
          setActivePoemIndex(-1);
          setAvoidCenterColumn(false);
          setFlippedSlug(null);
          setCommentsOpen(false);
          setReaderOpen(false);
          if (window.location.pathname !== '/') {
            window.history.replaceState(null, '', '/');
          }
          return;
        }

        const slug = el.dataset.poemSlug;
        const idxStr = el.dataset.poemIndex;
        if (!slug || idxStr === undefined) return;
        const idx = Number(idxStr);

        setActiveSection('poem');
        setActivePoemIndex((prev) => {
          if (prev !== idx) {
            triggerScrollCross(idx > prev ? 1 : -1);
            setFlippedSlug(null);
          }
          return idx;
        });
        setAvoidCenterColumn(true);

        const nextPath = `/poem/${slug}`;
        if (window.location.pathname !== nextPath) {
          window.history.replaceState(null, '', nextPath);
        }
      },
      {
        root,
        threshold: [0.55, 0.75],
      },
    );

    if (heroRef.current) observer.observe(heroRef.current);
    if (shelfRef.current) observer.observe(shelfRef.current);
    for (const poem of poems) {
      const node = sectionRefs.current[poem.slug];
      if (node) observer.observe(node);
    }

    return () => observer.disconnect();
  }, [loading, poems, setAvoidCenterColumn, triggerScrollCross]);

  const activePoem =
    activeSection === 'poem' && activePoemIndex >= 0
      ? poems[activePoemIndex] ?? null
      : null;

  useEffect(() => {
    if (!activePoem) return;
    if (commentsByPoem[activePoem.id]) return;

    let mounted = true;
    poemApi.getComments(activePoem.id).then((list) => {
      if (mounted) {
        setCommentsByPoem((prev) => ({ ...prev, [activePoem.id]: list }));
      }
    });
    return () => {
      mounted = false;
    };
  }, [activePoem, commentsByPoem]);

  const scrollToPoemIndex = useCallback(
    (idx: number, smooth = true) => {
      if (idx < 0) {
        heroRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
        return;
      }
      if (idx >= poems.length) {
        shelfRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
        return;
      }
      const target = poems[idx];
      if (!target) return;
      const node = sectionRefs.current[target.slug];
      node?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    },
    [poems],
  );

  const scrollToShelf = useCallback(() => {
    shelfRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (indexOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (activePoem && !commentsOpen) {
          e.preventDefault();
          setReaderOpen((prev) => !prev);
        }
        return;
      }

      if (readerOpen) return;

      if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        const cur =
          activeSection === 'hero'
            ? -1
            : activeSection === 'shelf'
              ? poems.length
              : activePoemIndex;
        const nextIdx = Math.min(poems.length, cur + 1);
        scrollToPoemIndex(nextIdx);
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        const cur =
          activeSection === 'hero'
            ? -1
            : activeSection === 'shelf'
              ? poems.length
              : activePoemIndex;
        const prevIdx = Math.max(-1, cur - 1);
        scrollToPoemIndex(prevIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePoem, activePoemIndex, activeSection, commentsOpen, indexOpen, poems.length, readerOpen, scrollToPoemIndex]);

  const handleToggleFlip = useCallback((slug: string) => {
    nocturnalAudio.playChime('flip');
    setFlippedSlug((curr) => (curr === slug ? null : slug));
  }, []);

  const handleToggleLike = useCallback(
    async (
      poem: Poem,
      forceLikeOnly = false,
      origin?: { x: number; y: number },
    ) => {
      const prevLiked = Boolean(poem.viewerHasLiked);

      if (!prevLiked || forceLikeOnly) {
        nocturnalAudio.playChime('like');
        triggerLikeFlourish(origin?.x, origin?.y);
      }

      if (forceLikeOnly && prevLiked) {
        return;
      }

      const prevCount = poem.likesCount;

      setPoems((curr) =>
        curr.map((p) =>
          p.id === poem.id
            ? {
                ...p,
                viewerHasLiked: !prevLiked,
                likesCount: prevCount + (prevLiked ? -1 : 1),
              }
            : p,
        ),
      );

      try {
        const res = await poemApi.toggleLike(poem.id);
        setPoems((curr) =>
          curr.map((p) =>
            p.id === poem.id
              ? { ...p, viewerHasLiked: res.liked, likesCount: res.likesCount }
              : p,
          ),
        );
      } catch (err) {
        setPoems((curr) =>
          curr.map((p) =>
            p.id === poem.id
              ? { ...p, viewerHasLiked: prevLiked, likesCount: prevCount }
              : p,
          ),
        );
        setActionToast(
          err instanceof Error ? err.message : 'Could not update reaction.',
        );
        window.setTimeout(() => setActionToast(null), 3200);
      }
    },
    [triggerLikeFlourish],
  );

  const handleAddComment = useCallback(
    async (text: string) => {
      if (!activePoem) return;
      const added = await poemApi.addComment(activePoem.id, text);
      setCommentsByPoem((prev) => ({
        ...prev,
        [activePoem.id]: [added, ...(prev[activePoem.id] ?? [])],
      }));
      setPoems((curr) =>
        curr.map((p) =>
          p.id === activePoem.id ? { ...p, commentsCount: p.commentsCount + 1 } : p,
        ),
      );
    },
    [activePoem],
  );

  const summaries: PoemSummary[] = useMemo(
    () =>
      poems.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        frameVariant: p.frameVariant,
        coverThumbUrl: p.slides[0]?.thumbUrl ?? '',
        coverTone: p.slides[0]?.tone ?? 'dark',
        slideCount: p.slides.length,
        hasStory: resolveStoryNotes(p.story).hasAny,
        likesCount: p.likesCount,
        commentsCount: p.commentsCount,
        viewerHasLiked: p.viewerHasLiked,
        published: p.published,
        createdAt: p.createdAt,
      })),
    [poems],
  );

  const activeComments = activePoem ? commentsByPoem[activePoem.id] ?? [] : [];
  const desktopShiftX =
    commentsOpen && isDesktop && activePoem
      ? -Math.min(195, Math.round(window.innerWidth * 0.13))
      : 0;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#07070b]">
      <AtmosphericBackdrop
        activeImageUrl={activePoem?.slides[0]?.imageUrl}
        isHero={activeSection !== 'poem'}
      />
      <InteractiveCanvas />
      <FloatingParticles />
      <CursorGlow spotlight={spotlightEnabled} />

      <Navbar
        activeSection={activeSection}
        activePoemIndex={activePoemIndex}
        totalPoems={poems.length}
        audioEnabled={audioEnabled}
        spotlightEnabled={spotlightEnabled}
        onToggleAudio={async () => {
          const next = await nocturnalAudio.toggle();
          setAudioEnabled(next);
        }}
        onToggleSpotlight={() => setSpotlightEnabled((s) => !s)}
        onJumpHero={() => scrollToPoemIndex(-1)}
        onJumpShelf={scrollToShelf}
        onOpenIndex={() => setIndexOpen(true)}
      />

      {/* Desktop Left Chapter Spine */}
      {!loading && poems.length > 0 && (
        <VerticalChapterRail
          poems={summaries}
          activePoemIndex={activePoemIndex}
          activeSection={activeSection}
          onSelectIndex={(idx) => scrollToPoemIndex(idx)}
          onJumpShelf={scrollToShelf}
        />
      )}

      {/* Wide Desktop Left Folio HUD */}
      {activePoem && (
        <LeftFolioHud
          poem={activePoem}
          poemIndex={activePoemIndex}
          totalPoems={poems.length}
          latestComment={activeComments[0]}
          flipped={flippedSlug === activePoem.slug}
          hiddenForDrawer={commentsOpen && isDesktop}
          onFlipCard={() => handleToggleFlip(activePoem.slug)}
          onOpenComments={() => setCommentsOpen(true)}
          onSummonFlock={() => triggerScatter()}
          onJumpShelf={scrollToShelf}
        />
      )}

      {/* Vertical scroll-snapped feed */}
      <main
        ref={feedRef}
        className="relative z-10 h-[100dvh] w-full snap-y snap-mandatory overflow-x-hidden overflow-y-auto scroll-smooth"
      >
        <div
          ref={heroRef}
          data-section-type="hero"
          className="h-[100dvh] w-full shrink-0 snap-start snap-always"
        >
          <HeroSection
            poemCount={poems.length}
            featuredPoem={summaries[0]}
            scrollContainerRef={feedRef}
            onEnterGallery={() => scrollToPoemIndex(0)}
            onJumpFeatured={(slug) => {
              const idx = poems.findIndex((p) => p.slug === slug);
              if (idx >= 0) scrollToPoemIndex(idx);
            }}
            onJumpShelf={scrollToShelf}
          />
        </div>

        {loading ? (
          <section className="flex h-[100dvh] w-full shrink-0 snap-start items-center justify-center p-0">
            <div
              className="animate-skeleton-shimmer rounded-md border border-[#c8a46b]/20 bg-gradient-to-r from-[#0e111b] via-[#1a2033] to-[#0e111b] bg-[length:200%_100%]"
              style={{ width: `${stageWidth}px`, height: `${stageHeight}px` }}
            />
          </section>
        ) : loadError ? (
          <section className="flex h-[100dvh] w-full shrink-0 snap-start items-center justify-center px-6">
            <div className="max-w-md rounded-2xl border border-rose-400/30 bg-[#0b0d15]/90 p-7 text-center shadow-2xl backdrop-blur-xl">
              <AlertTriangle className="mx-auto h-8 w-8 text-rose-300" />
              <h2 className="mt-3 font-serif-poem text-3xl text-[#f6f1e8]">
                Archive Unreachable
              </h2>
              <p className="mt-2 text-sm text-[#cfc8bc]">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchInitialData()}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#c8a46b]/60 bg-[#c8a46b]/18 px-5 py-2 font-display-cinzel text-xs tracking-[0.18em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/30"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            </div>
          </section>
        ) : poems.length === 0 ? (
          <section className="flex h-[100dvh] w-full shrink-0 snap-start items-center justify-center px-6">
            <div className="max-w-md rounded-2xl border border-[#c8a46b]/25 bg-[#0b0d15]/85 p-8 text-center backdrop-blur-xl">
              <Feather className="mx-auto h-8 w-8 text-[#c8a46b]/80" />
              <h2 className="mt-3 font-serif-poem text-3xl text-[#f6f1e8]">
                The Folio Is Still Quiet
              </h2>
              <p className="mt-2 text-sm text-[#cfc8bc]">
                No poems have been published yet. Upload your first poem from the admin sanctuary.
              </p>
              <Link
                to="/admin"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#c8a46b]/55 bg-[#c8a46b]/18 px-5 py-2 font-display-cinzel text-xs tracking-[0.18em] text-[#f7ebd2] uppercase transition hover:bg-[#c8a46b]/30"
              >
                Open Admin
              </Link>
            </div>
          </section>
        ) : (
          poems.map((poem, idx) => {
            const shouldRenderIframe = Math.abs(idx - activePoemIndex) <= 1;
            const isFlipped = flippedSlug === poem.slug;
            const isActive = idx === activePoemIndex && activeSection === 'poem';

            return (
              <section
                key={poem.id}
                ref={(node) => {
                  sectionRefs.current[poem.slug] = node;
                }}
                data-poem-slug={poem.slug}
                data-poem-index={idx}
                aria-label={poem.title}
                className="relative flex h-[100dvh] w-full shrink-0 snap-start snap-always items-center justify-center overflow-hidden p-0"
              >
                <div
                  className="relative flex items-center justify-center transition-transform duration-300 ease-out"
                  style={{
                    transform: `translate3d(${desktopShiftX}px, 0, 0)`,
                  }}
                >
                  <div
                    className="relative"
                    data-poem-active-stage={isActive ? 'true' : undefined}
                  >
                    <PoemFlipCard
                      poem={poem}
                      stageWidth={stageWidth}
                      stageHeight={stageHeight}
                      compactFrame={isCompactPhone}
                      isDesktop={isDesktop}
                      isActive={isActive}
                      shouldRenderIframe={shouldRenderIframe}
                      flipped={isFlipped}
                      onToggleFlip={() => handleToggleFlip(poem.slug)}
                      onDoubleTapLike={() => handleToggleLike(poem, true)}
                    />

                    {/* Mobile (<1024px) floating vertical Shorts-style action rail */}
                    {!isDesktop && (
                      <PoemActionRail
                        variant="mobile"
                        compact={isShortViewport}
                        liked={Boolean(poem.viewerHasLiked)}
                        likesCount={poem.likesCount}
                        commentsCount={poem.commentsCount}
                        flipped={isFlipped}
                        readerOpen={readerOpen && isActive}
                        hasPrev={idx > 0}
                        hasNext={idx < poems.length - 1}
                        poemSlug={poem.slug}
                        poemTitle={poem.title}
                        onToggleLike={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          handleToggleLike(poem, false, {
                            x: r.left + r.width / 2,
                            y: r.top + r.height / 2,
                          });
                        }}
                        onOpenComments={() => setCommentsOpen(true)}
                        onToggleFlip={() => handleToggleFlip(poem.slug)}
                        onOpenReader={() => setReaderOpen(true)}
                        onPrevPoem={() => scrollToPoemIndex(idx - 1)}
                        onNextPoem={() => scrollToPoemIndex(idx + 1)}
                      />
                    )}
                  </div>

                  {/* Desktop (>=1024px) vertical circular action rail */}
                  {isDesktop && (
                    <div className="ml-6">
                      <PoemActionRail
                        variant="desktop"
                        liked={Boolean(poem.viewerHasLiked)}
                        likesCount={poem.likesCount}
                        commentsCount={poem.commentsCount}
                        flipped={isFlipped}
                        readerOpen={readerOpen && isActive}
                        hasPrev={idx > 0}
                        hasNext={idx < poems.length - 1}
                        poemSlug={poem.slug}
                        poemTitle={poem.title}
                        onToggleLike={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          handleToggleLike(poem, false, {
                            x: r.left + r.width / 2,
                            y: r.top + r.height / 2,
                          });
                        }}
                        onOpenComments={() => setCommentsOpen((prev) => !prev)}
                        onToggleFlip={() => handleToggleFlip(poem.slug)}
                        onOpenReader={() => setReaderOpen((prev) => !prev)}
                        onPrevPoem={() => scrollToPoemIndex(idx - 1)}
                        onNextPoem={() => scrollToPoemIndex(idx + 1)}
                      />
                    </div>
                  )}
                </div>
              </section>
            );
          })
        )}

        {/* Books Read & Games Enjoyed Archive Section */}
        <div
          ref={shelfRef}
          data-section-type="shelf"
          className="h-[100dvh] w-full shrink-0 snap-start snap-always"
        >
          <ShelfSection onBackToTop={() => scrollToPoemIndex(-1)} />
        </div>
      </main>

      <CommentsDrawer
        open={commentsOpen && Boolean(activePoem)}
        isDesktop={isDesktop}
        poemTitle={activePoem?.title ?? ''}
        comments={activeComments}
        identity={identity}
        onIdentityChange={setIdentity}
        onAddComment={handleAddComment}
        onClose={() => setCommentsOpen(false)}
      />

      <IndexOverlay
        open={indexOpen}
        poems={summaries}
        activeSlug={activePoem?.slug ?? null}
        onSelectPoem={(slug) => {
          const idx = poems.findIndex((p) => p.slug === slug);
          if (idx >= 0) {
            scrollToPoemIndex(idx, true);
          }
        }}
        onClose={() => setIndexOpen(false)}
      />

      <ReaderModal
        open={readerOpen && Boolean(activePoem)}
        poem={activePoem}
        onClose={() => setReaderOpen(false)}
      />

      {actionToast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-rose-400/40 bg-[#0d1018]/95 px-4 py-2 font-mono text-xs text-rose-200 shadow-xl backdrop-blur-md"
        >
          {actionToast}
        </div>
      )}
    </div>
  );
};
