import type { Slide } from '@shared/types';

/**
 * Exact slide CSS derived from /samples/poem.html, stripped of outer page
 * chrome (body padding/background, .slide box-shadow, .download-btn).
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

.dark-overlay {
  background: linear-gradient(to bottom,
    rgba(8, 10, 25, 0.10) 0%,
    rgba(8, 10, 25, 0.50) 30%,
    rgba(8, 10, 25, 0.82) 100%);
}

/* Stronger bottom gradient so dark text pops on the light photo */
.light-overlay {
  background: linear-gradient(to bottom,
    rgba(240, 248, 255, 0.05) 0%,
    rgba(220, 235, 255, 0.30) 25%,
    rgba(195, 215, 245, 0.72) 60%,
    rgba(170, 200, 240, 0.88) 100%);
}

.content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 28px 30px 40px;
}

.tag {
  font-family: 'Cinzel', serif;
  font-size: 7.5px;
  letter-spacing: 5px;
  text-transform: uppercase;
  opacity: 0.65;
  margin-bottom: 10px;
}

.divider {
  width: 24px;
  height: 1px;
  margin-bottom: 16px;
  opacity: 0.45;
}

.poem-text {
  font-style: italic;
  font-weight: 400;
  line-height: 1.9;
  font-size: 13.5px;
}

/* Dark slide */
.dark .tag {
  color: #b8c8e0;
}

.dark .divider {
  background: #b8c8e0;
}

.dark .poem-text {
  color: #e8eef8;
  text-shadow: 0 1px 14px rgba(0, 0, 20, 0.9);
}

/* Light slide — deeper navy text, stronger shadow for legibility */
.light .tag {
  color: #1a2a50;
}

.light .divider {
  background: #1a2a50;
}

.light .poem-text {
  color: #0e1b3a;
  text-shadow:
    0 1px 3px rgba(210, 230, 255, 0.9),
    0 2px 16px rgba(190, 215, 250, 0.7);
  font-weight: 400;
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
 * suitable for `<iframe sandbox="" srcdoc={...} />`.
 * Resolves relative `/assets/...` paths to the current origin when running in the browser
 * so sandbox="" (opaque origin) can load local assets reliably.
 */
export function buildSlideSrcdoc(slide: Slide, origin?: string): string {
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');

  const htmlWithOrigin = resolvedOrigin
    ? slide.html.replace(
        /(src\s*=\s*["'])(\/[^"']+)(["'])/gi,
        `$1${resolvedOrigin}$2$3`,
      )
    : slide.html;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&family=Cinzel:wght@300;400&display=swap" rel="stylesheet" />
  <style>${slide.css}</style>
</head>
<body>
  ${htmlWithOrigin}
</body>
</html>`;
}
