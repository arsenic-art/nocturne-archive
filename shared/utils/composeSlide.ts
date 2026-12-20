import type { SlideTone } from '../types';

export type SlideMoodPreset = 'dark' | 'light' | 'dusk' | 'mist' | 'ember';
export type OverlayStrength = 'subtle' | 'balanced' | 'strong';
export type VerticalAlign = 'bottom' | 'center' | 'top';
export type TextAlign = 'left' | 'center';
export type FocalPoint = 'top' | 'center' | 'bottom';

export interface MoodPresetMeta {
  id: SlideMoodPreset;
  label: string;
  baseTone: SlideTone;
  description: string;
  textColor: string;
  tagColor: string;
  textShadow: string;
  swatchGradient: string;
}

export const MOOD_PRESET_LIST: SlideMoodPreset[] = [
  'dark',
  'light',
  'dusk',
  'mist',
  'ember',
];

export const MOOD_PRESETS: Record<SlideMoodPreset, MoodPresetMeta> = {
  dark: {
    id: 'dark',
    label: 'Dark',
    baseTone: 'dark',
    description: 'Midnight obsidian · moonlight white ink',
    textColor: '#f4f7fc',
    tagColor: '#c2d0e6',
    textShadow: '0 1px 12px rgba(0, 0, 15, 0.92)',
    swatchGradient: 'linear-gradient(to bottom, #14192a, #050710)',
  },
  light: {
    id: 'light',
    label: 'Light',
    baseTone: 'light',
    description: 'Pale dawn sky · deep midnight navy ink',
    textColor: '#08122b',
    tagColor: '#162447',
    textShadow:
      '0 1px 2px rgba(235, 245, 255, 0.88), 0 2px 12px rgba(210, 228, 252, 0.72)',
    swatchGradient: 'linear-gradient(to bottom, #e6f0fb, #b9d1ee)',
  },
  dusk: {
    id: 'dusk',
    label: 'Dusk',
    baseTone: 'dark',
    description: 'Twilight amber shadow · warm cream ink',
    textColor: '#fbf1e3',
    tagColor: '#e6c99b',
    textShadow: '0 1px 14px rgba(18, 8, 6, 0.92)',
    swatchGradient: 'linear-gradient(to bottom, #4b312d, #120b0d)',
  },
  mist: {
    id: 'mist',
    label: 'Mist',
    baseTone: 'dark',
    description: 'Indigo rain fog · cool silver-blue ink',
    textColor: '#ebf2fc',
    tagColor: '#a9c2e0',
    textShadow: '0 1px 12px rgba(7, 14, 28, 0.9)',
    swatchGradient: 'linear-gradient(to bottom, #25344f, #09101f)',
  },
  ember: {
    id: 'ember',
    label: 'Ember',
    baseTone: 'dark',
    description: 'Smoked charcoal · antique rose-gold glow',
    textColor: '#f8ece2',
    tagColor: '#e3b297',
    textShadow: '0 1px 14px rgba(16, 4, 6, 0.94)',
    swatchGradient: 'linear-gradient(to bottom, #3b1c20, #0c0608)',
  },
};

export interface ComposeSlideInput {
  id: string;
  imageUrl: string;
  imageAlt?: string;
  tag: string;
  poemText: string;
  mood: SlideMoodPreset;
  overlayStrength?: OverlayStrength;
  verticalAlign?: VerticalAlign;
  textAlign?: TextAlign;
  focalPoint?: FocalPoint;
  sizeScale?: number; // 0.85..1.25 multiplier on auto --text-boost
}

export interface ComposedSlideOutput {
  tone: SlideTone;
  tag: string;
  poemText: string;
  html: string;
  css: string;
}

const STRENGTH_ALPHA: Record<OverlayStrength, [number, number, number, number]> = {
  subtle: [0.1, 0.42, 0.72, 0.84],
  balanced: [0.18, 0.58, 0.86, 0.93],
  strong: [0.3, 0.72, 0.93, 0.98],
};

function rgbForMood(mood: SlideMoodPreset): [number, number, number] {
  switch (mood) {
    case 'light':
      return [214, 230, 250];
    case 'dusk':
      return [22, 12, 14];
    case 'mist':
      return [11, 20, 38];
    case 'ember':
      return [20, 7, 10];
    case 'dark':
    default:
      return [6, 8, 20];
  }
}

function buildOverlayGradient(
  mood: SlideMoodPreset,
  strength: OverlayStrength,
  verticalAlign: VerticalAlign,
): string {
  const [r, g, b] = rgbForMood(mood);
  const [a0, a1, a2, a3] = STRENGTH_ALPHA[strength];
  const c = (a: number) => `rgba(${r}, ${g}, ${b}, ${a})`;

  if (verticalAlign === 'top') {
    return `linear-gradient(to top, ${c(a0)} 0%, ${c(a1)} 36%, ${c(a2)} 72%, ${c(a3)} 100%)`;
  }
  if (verticalAlign === 'center') {
    const mid = Math.min(0.95, a2);
    const edge = Math.max(0.22, a1 * 0.65);
    return `linear-gradient(to bottom, ${c(edge)} 0%, ${c(mid)} 38%, ${c(mid)} 66%, ${c(edge + 0.14)} 100%)`;
  }
  // bottom (classic editorial gradient)
  return `linear-gradient(to bottom, ${c(a0)} 0%, ${c(a1)} 34%, ${c(a2)} 72%, ${c(a3)} 100%)`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePoemLines(rawText: string): string {
  return rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\n+|\n+$/g, '');
}

export function computeComposedTypography(
  poemText: string,
  sizeScale = 1,
): { boost: number; lineHeight: number; lineCount: number } {
  const normalized = normalizePoemLines(poemText);
  const lineCount = normalized ? normalized.split('\n').length : 1;
  const availableHeight = 711 * 0.88 - 82;
  const lineHeight = lineCount >= 18 ? 1.64 : 1.75;
  const maxFont = availableHeight / (Math.max(1, lineCount) * lineHeight);
  const autoBoost = Math.min(1.3, Math.max(1.0, maxFont / 13.5));
  const scaled = Math.min(1.45, Math.max(0.85, autoBoost * sizeScale));
  return {
    boost: Number(scaled.toFixed(3)),
    lineHeight,
    lineCount,
  };
}

/**
 * Generates clean, sandbox-safe 400x711 slide HTML + CSS directly from an image URL
 * and plain poem text — zero LLM HTML generation needed.
 */
export function buildComposedSlide(input: ComposeSlideInput): ComposedSlideOutput {
  const preset = MOOD_PRESETS[input.mood] ?? MOOD_PRESETS.dark;
  const overlayStrength = input.overlayStrength ?? 'balanced';
  const verticalAlign = input.verticalAlign ?? 'bottom';
  const textAlign = input.textAlign ?? 'left';
  const focalPoint = input.focalPoint ?? 'center';
  const sizeScale = input.sizeScale ?? 1;

  const poemText = normalizePoemLines(input.poemText);
  const linesHtml = poemText
    .split('\n')
    .map((line) => escapeHtml(line))
    .join('<br>\n      ');

  const tag = input.tag.trim();
  const safeAlt = escapeHtml(input.imageAlt?.trim() || tag || 'Poem artwork');
  const safeSrc = escapeHtml(input.imageUrl.trim());
  const safeId = escapeHtml(input.id.trim() || 'composed-slide');

  const justifyContent =
    verticalAlign === 'top'
      ? 'flex-start'
      : verticalAlign === 'center'
        ? 'center'
        : 'flex-end';

  const alignItems = textAlign === 'center' ? 'center' : 'flex-start';
  const objectPosition =
    focalPoint === 'top' ? 'center top' : focalPoint === 'bottom' ? 'center bottom' : 'center center';
  const paddingRule =
    verticalAlign === 'top'
      ? '34px 26px 24px'
      : verticalAlign === 'center'
        ? '28px 26px'
        : '22px 26px 28px';

  const overlayBg = buildOverlayGradient(input.mood, overlayStrength, verticalAlign);
  const { boost, lineHeight } = computeComposedTypography(poemText, sizeScale);

  const tagBlock = tag
    ? `\n    <span class="tag">${escapeHtml(tag)}</span>\n    <div class="divider"></div>`
    : '';

  const html = `<div id="${safeId}" class="slide ${preset.baseTone} mood-${preset.id}">
  <img src="${safeSrc}" alt="${safeAlt}">
  <div class="overlay ${preset.baseTone}-overlay"></div>
  <div class="content">${tagBlock}
    <div class="poem-text">
      ${linesHtml}
    </div>
  </div>
</div>`;

  const css = `* { margin: 0; padding: 0; box-sizing: border-box; }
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
  box-shadow: none;
  --text-boost: ${boost};
  --poem-line-height: ${lineHeight};
}
.slide img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: ${objectPosition};
  display: block;
}
.overlay {
  position: absolute;
  inset: 0;
  background: ${overlayBg};
}
.content {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: ${justifyContent};
  align-items: ${alignItems};
  text-align: ${textAlign};
  padding: ${paddingRule};
}
.tag {
  font-family: 'Cinzel', serif;
  font-size: 7.5px;
  letter-spacing: 5px;
  text-transform: uppercase;
  color: ${preset.tagColor};
  opacity: 0.78;
  margin-bottom: 10px;
}
.divider {
  width: 24px;
  height: 1px;
  margin-bottom: 14px;
  background: ${preset.tagColor};
  opacity: 0.5;
}
.poem-text {
  font-style: italic;
  font-weight: 500;
  font-size: calc(13.5px * var(--text-boost));
  line-height: var(--poem-line-height);
  color: ${preset.textColor};
  text-shadow: ${preset.textShadow};
  max-width: 100%;
}`;

  return {
    tone: preset.baseTone,
    tag,
    poemText,
    html,
    css,
  };
}
