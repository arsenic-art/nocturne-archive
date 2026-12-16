import type { Slide } from '@shared/types';

/**
 * Exact slide CSS derived from /samples/poem.html, enhanced with:
 * - Cormorant Garamond italic 500 weight for crisp legibility
 * - --text-boost variable scaling `.poem-text` up to 1.3x while fitting inside 711px
 * - >= 7:1 text-to-overlay contrast for both dark and light slides
 */
export const SAMPLE_SLIDE_CSS = `
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 400px;
  height: 711px;
  margin: 0;
  padding: 0;
  background: transparent;
  font-family: 'Cormorant Garamond', serif;
  overflow: hidden;
}

.slide {
  width: 400px;
  height: 711px;
  position: relative;
  overflow: hidden;
  border-radius: 0;
  --text-boost: 1;
  --poem-line-height: 1.75;
}

.slide img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

.overlay {
  position: absolute;
  inset: 0;
}

/* >= 7:1 contrast dark gradient behind text */
.dark-overlay {
  background: linear-gradient(to bottom,
    rgba(6, 8, 20, 0.22) 0%,
    rgba(6, 8, 20, 0.62) 30%,
    rgba(6, 8, 20, 0.88) 72%,
    rgba(5, 7, 16, 0.94) 100%);
}

/* >= 7:1 contrast light gradient behind dark navy ink (including mid-slide branches) */
.light-overlay {
  background: linear-gradient(to bottom,
    rgba(240, 248, 255, 0.14) 0%,
    rgba(224, 238, 255, 0.54) 24%,
    rgba(210, 228, 252, 0.84) 52%,
    rgba(194, 218, 248, 0.94) 100%);
}

.content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 22px 26px 28px;
}

.tag {
  font-family: 'Cinzel', serif;
  font-size: 7.5px;
  letter-spacing: 5px;
  text-transform: uppercase;
  opacity: 0.72;
  margin-bottom: 10px;
}

.divider {
  width: 24px;
  height: 1px;
  margin-bottom: 14px;
  opacity: 0.48;
}

.poem-text {
  font-style: italic;
  font-weight: 500;
  line-height: var(--poem-line-height);
  font-size: calc(13.5px * var(--text-boost));
}

/* Dark slide — crisp moonlight white (>= 14:1 on dark overlay) */
.dark .tag {
  color: #c2d0e6;
}

.dark .divider {
  background: #c2d0e6;
}

.dark .poem-text {
  color: #f4f7fc;
  text-shadow: 0 1px 12px rgba(0, 0, 15, 0.92);
}

/* Light slide — deep midnight navy (>= 10:1 on light overlay) */
.light .tag {
  color: #162447;
}

.light .divider {
  background: #162447;
}

.light .poem-text {
  color: #08122b;
  text-shadow:
    0 1px 2px rgba(235, 245, 255, 0.85),
    0 2px 12px rgba(210, 228, 252, 0.65);
  font-weight: 500;
}
`.trim();

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Counts poem lines (including internal blank lines) from cleaned slide HTML.
 */
export function countSlideLines(slideHtml: string): number {
  const match = slideHtml.match(/<div[^>]*class=["'][^"']*poem-text[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const inner = match ? match[1] : slideHtml;
  const normalized = inner
    .replace(/\r?\n/g, '')
    .replace(/(<br\s*\/?>\s*)+$/i, ''); // ignore trailing empty breaks
  const brMatches = normalized.match(/<br\s*\/?>/gi);
  return Math.max(1, (brMatches ? brMatches.length : 0) + 1);
}

/**
 * Computes the per-slide --text-boost (clamped 1.0..1.3) and line-height so
 * the poem fills up to ~88% of the 711px slide height comfortably without clipping.
 */
export function computeSlideTypography(slideHtml: string): {
  boost: number;
  lineHeight: number;
  effectivePxAt1x: number;
} {
  const lines = countSlideLines(slideHtml);
  // 88% of 711px (~625.7px) minus vertical padding (50px) and tag+divider (32px) = ~543.7px
  const availableTextHeight = 711 * 0.88 - 82;
  const lineHeight = lines >= 18 ? 1.64 : 1.75;
  const maxFontSize = availableTextHeight / (lines * lineHeight);
  const rawBoost = maxFontSize / 13.5;
  const boost = Number(Math.min(1.3, Math.max(1.0, rawBoost)).toFixed(3));
  return {
    boost,
    lineHeight,
    effectivePxAt1x: Number((13.5 * boost).toFixed(2)),
  };
}

/**
 * Builds the cleaned slide markup matching samples/poem.html structure.
 */
export function buildSlideMarkup(params: {
  id: string;
  tone: 'dark' | 'light';
  imageUrl: string;
  imageAlt: string;
  tag: string;
  linesHtml: string;
}): string {
  const overlayClass = params.tone === 'dark' ? 'dark-overlay' : 'light-overlay';
  return `<div id="${escapeHtmlAttr(params.id)}" class="slide ${params.tone}">
  <img src="${escapeHtmlAttr(params.imageUrl)}" alt="${escapeHtmlAttr(params.imageAlt)}">
  <div class="overlay ${overlayClass}"></div>
  <div class="content">
    <span class="tag">${params.tag}</span>
    <div class="divider"></div>
    <div class="poem-text">
      ${params.linesHtml}
    </div>
  </div>
</div>`;
}

/**
 * Wraps a Slide's cleaned markup and CSS into a self-contained srcdoc HTML string
 * with dynamic --text-boost and Cormorant Garamond italic 500/600 loaded.
 */
export function buildSlideSrcdoc(slide: Slide, origin?: string): string {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');

  const htmlWithOrigin = slide.html.replace(
    /(src\s*=\s*["'])(\/[^"']+)(["'])/gi,
    (_m, pre, relPath: string, post) => {
      const base = relPath.startsWith('/uploads/') && apiBase ? apiBase : resolvedOrigin;
      return base ? `${pre}${base}${relPath}${post}` : `${pre}${relPath}${post}`;
    },
  );

  // Use server-supplied --text-boost CSS as-is if already injected; otherwise compute dynamically
  const hasServerBoost = slide.css.includes('--text-boost:');
  const { boost, lineHeight } = computeSlideTypography(slide.html);
  const boostRule = hasServerBoost
    ? ''
    : `\n  .slide { --text-boost: ${boost}; --poem-line-height: ${lineHeight}; }`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&family=Cinzel:wght@300;400&display=swap" rel="stylesheet" />
  <style>${slide.css}${boostRule}</style>
</head>
<body>
  ${htmlWithOrigin}
</body>
</html>`;
}
