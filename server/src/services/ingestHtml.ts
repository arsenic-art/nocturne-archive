import * as cheerio from 'cheerio';
import sharp from 'sharp';
import type { Slide, SlideTone } from '@shared/types';
import { storageProvider, type StorageProvider } from './storage';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const MAX_DECODED_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB per slide image
const MAX_SLIDES_PER_POEM = 20;

export interface IngestedPreviewResult {
  suggestedTitle: string;
  suggestedSlug: string;
  slides: Slide[];
}

export function slugifyTitle(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `verse-${Date.now()}`;
}

export function toTitleCase(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return 'Untitled Verse';
  return trimmed
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function countLinesFromPoemText(poemText: string): number {
  const trimmed = poemText.replace(/\n+$/, '');
  if (!trimmed) return 1;
  return trimmed.split('\n').length;
}

export function computeSlideBoost(poemText: string): {
  boost: number;
  lineHeight: number;
} {
  const lines = countLinesFromPoemText(poemText);
  const availableHeight = 711 * 0.88 - 82;
  const lineHeight = lines >= 18 ? 1.64 : 1.75;
  const maxFont = availableHeight / (Math.max(1, lines) * lineHeight);
  const boost = Number(Math.min(1.3, Math.max(1.0, maxFont / 13.5)).toFixed(3));
  return { boost, lineHeight };
}

/**
 * Cleans uploaded CSS: removes outer page body chrome, .download-btn rules,
 * .slide box-shadow, and unsafe CSS constructs, while injecting clean 400x711
 * wrapper rules and --text-boost support.
 */
function sanitizeAndPrepareSlideCss(rawCssBlocks: string[], boost: number, lineHeight: number): string {
  const combined = rawCssBlocks.join('\n');

  // Remove unsafe CSS constructs (imports, javascript urls, expressions)
  let cleaned = combined
    .replace(/@import[^;]+;/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\s*\(\s*['"]?\s*javascript:[^)]*\)/gi, '');

  // Strip body { ... } and .download-btn* { ... } blocks from generator template
  cleaned = cleaned
    .replace(/(?:^|\s)body\s*\{[^}]*\}/gi, '')
    .replace(/\.download-btn(?::[a-z-]+)?\s*\{[^}]*\}/gi, '');

  // Remove box-shadow inside .slide and enforce crisp border-radius: 0 inside frames
  cleaned = cleaned.replace(/box-shadow\s*:[^;]+;/gi, '');

  // Ensure poem-text uses Cormorant Garamond weight 500 + --text-boost variable
  const wrapperCss = `
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body {
  width: 400px;
  height: 711px;
  margin: 0;
  padding: 0;
  background: transparent;
  font-family: 'Cormorant Garamond', serif;
  overflow: hidden;
}
${cleaned.trim()}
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
.content {
  padding: 22px 26px 28px;
}
.poem-text {
  font-style: italic;
  font-weight: 500;
  font-size: calc(13.5px * var(--text-boost));
  line-height: var(--poem-line-height);
}
.dark-overlay {
  background: linear-gradient(to bottom,
    rgba(6, 8, 20, 0.22) 0%,
    rgba(6, 8, 20, 0.62) 30%,
    rgba(6, 8, 20, 0.88) 72%,
    rgba(5, 7, 16, 0.94) 100%);
}
.light-overlay {
  background: linear-gradient(to bottom,
    rgba(240, 248, 255, 0.14) 0%,
    rgba(224, 238, 255, 0.54) 24%,
    rgba(210, 228, 252, 0.84) 52%,
    rgba(194, 218, 248, 0.94) 100%);
}
.dark .poem-text { color: #f4f7fc; }
.light .poem-text { color: #08122b; font-weight: 500; }
`.trim();

  return wrapperCss;
}

function stripDangerousDom($: cheerio.CheerioAPI): void {
  $(
    'script, noscript, iframe, object, embed, applet, link[rel="import"], base, meta[http-equiv="refresh"], .download-btn',
  ).remove();

  $('*').each((_, elem) => {
    if (elem.type !== 'tag') return;
    const attribs = elem.attribs || {};
    for (const attrName of Object.keys(attribs)) {
      const lower = attrName.toLowerCase();
      const val = (attribs[attrName] || '').trim().toLowerCase();
      if (lower.startsWith('on')) {
        $(elem).removeAttr(attrName);
      } else if (
        (lower === 'href' || lower === 'src' || lower === 'xlink:href') &&
        (val.startsWith('javascript:') ||
          val.startsWith('vbscript:') ||
          val.startsWith('data:text/html'))
      ) {
        $(elem).removeAttr(attrName);
      }
    }
  });
}

function extractPlainPoemText($poemText: cheerio.Cheerio<any>): string {
  const clone = $poemText.clone();
  const BR_SENTINEL = '\uE000';
  clone.find('br').replaceWith(BR_SENTINEL);
  // Collapse source-HTML newlines/indentation (which HTML ignores), then restore <br> breaks
  const raw = clone.text().replace(/\s+/g, ' ');
  return raw
    .split(BR_SENTINEL)
    .map((line) => line.trim())
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

async function processSlideImage(
  src: string,
  prefix: string,
  storage: StorageProvider,
): Promise<{ imageUrl: string; thumbUrl: string }> {
  const dataUriMatch = src.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);

  if (dataUriMatch) {
    const mime = dataUriMatch[1].toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(mime)) {
      throw new Error(`Unsupported embedded image MIME type: ${mime}`);
    }

    const base64Clean = dataUriMatch[2].replace(/\s+/g, '');
    const buffer = Buffer.from(base64Clean, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_DECODED_IMAGE_BYTES) {
      throw new Error('Slide image exceeds allowed size limit (10 MB max).');
    }

    // Validate image via sharp metadata & convert to optimized WebP + thumbnail
    const pipeline = sharp(buffer, { failOn: 'error' }).rotate();
    const metadata = await pipeline.metadata();
    if (!metadata.width || !metadata.height) {
      throw new Error('Invalid image payload inside slide.');
    }

    const [imageBuffer, thumbBuffer] = await Promise.all([
      pipeline
        .clone()
        .resize({
          width: 800,
          height: 1422,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 84 })
        .toBuffer(),
      pipeline
        .clone()
        .resize({
          width: 400,
          height: 711,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 72 })
        .toBuffer(),
    ]);

    const stored = await storage.saveSlideImages({
      imageBuffer,
      thumbBuffer,
      extension: 'webp',
      prefix,
    });

    return { imageUrl: stored.imageUrl, thumbUrl: stored.thumbUrl };
  }

  if (src.startsWith('/uploads/') || src.startsWith('/assets/') || src.startsWith('https://')) {
    return { imageUrl: src, thumbUrl: src };
  }

  throw new Error('Slide image must be a valid base64 image data URI or safe URL.');
}

/**
 * Parses and sanitizes an uploaded poem HTML document:
 * - Strips scripts, inline handlers, and download buttons
 * - Extracts every `.slide` in order
 * - Extracts & optimizes base64 images via Sharp + StorageProvider
 * - Extracts tone, tag, plain poem text, cleaned slide HTML, and CSS
 */
export async function ingestPoemHtml(
  rawHtml: string,
  storage: StorageProvider = storageProvider,
): Promise<IngestedPreviewResult> {
  if (!rawHtml || typeof rawHtml !== 'string') {
    throw new Error('HTML payload is required.');
  }

  const $ = cheerio.load(rawHtml);
  stripDangerousDom($);

  const rawCssBlocks: string[] = [];
  $('style').each((_, el) => {
    rawCssBlocks.push($(el).html() || '');
  });

  const slideElements = $('.slide').toArray();
  if (slideElements.length === 0) {
    throw new Error('No <div class="slide"> elements were found in the uploaded HTML.');
  }
  if (slideElements.length > MAX_SLIDES_PER_POEM) {
    throw new Error(`A poem may contain at most ${MAX_SLIDES_PER_POEM} slides.`);
  }

  const slides: Slide[] = [];

  for (let i = 0; i < slideElements.length; i++) {
    const $slide = $(slideElements[i]);
    const tone: SlideTone = $slide.hasClass('light') ? 'light' : 'dark';
    const tag = $slide.find('.tag').first().text().trim();
    const $poemText = $slide.find('.poem-text').first();
    const poemText = extractPlainPoemText($poemText);

    const $img = $slide.find('img').first();
    const rawSrc = ($img.attr('src') || '').trim();
    if (!rawSrc) {
      throw new Error(`Slide ${i + 1} is missing an <img> background.`);
    }

    const prefix = slugifyTitle(tag || `slide-${i + 1}`).slice(0, 24);
    const { imageUrl, thumbUrl } = await processSlideImage(rawSrc, prefix, storage);

    $img.attr('src', imageUrl);
    if (!$img.attr('alt')) {
      $img.attr('alt', tag || `Slide ${i + 1} artwork`);
    }

    // Remove inline id collisions if desired, or keep sanitized single slide outer HTML
    $slide.removeAttr('style');
    const cleanedSlideHtml = $.html($slide);

    const { boost, lineHeight } = computeSlideBoost(poemText);
    const slideCss = sanitizeAndPrepareSlideCss(rawCssBlocks, boost, lineHeight);

    slides.push({
      id: `slide-${Date.now()}-${i}`,
      order: i,
      imageUrl,
      thumbUrl,
      tone,
      tag,
      poemText,
      html: cleanedSlideHtml,
      css: slideCss,
    });
  }

  const firstTag = slides[0]?.tag || '';
  const suggestedTitle = toTitleCase(firstTag || 'Untitled Verse');
  const suggestedSlug = slugifyTitle(suggestedTitle);

  return {
    suggestedTitle,
    suggestedSlug,
    slides,
  };
}

/**
 * Re-sanitizes an edited slide's HTML & CSS after publishing without duplicating
 * wrapper CSS rules. Keeps tone, tag, plain poemText, and --text-boost synced.
 */
export async function sanitizeEditedSlide(
  slide: Slide,
  order: number,
  storage: StorageProvider = storageProvider,
): Promise<Slide> {
  const $ = cheerio.load(slide.html || '');
  stripDangerousDom($);

  const $slide = $('.slide').first();
  if ($slide.length === 0) {
    throw new Error(`Slide ${order + 1} HTML must contain a root <div class="slide ..."> element.`);
  }

  const tone: SlideTone = $slide.hasClass('light') ? 'light' : 'dark';
  const tag = $slide.find('.tag').first().text().trim();
  const $poemText = $slide.find('.poem-text').first();
  const poemText = extractPlainPoemText($poemText);

  const $img = $slide.find('img').first();
  let imageUrl = slide.imageUrl;
  let thumbUrl = slide.thumbUrl;

  if ($img.length > 0) {
    const rawSrc = ($img.attr('src') || '').trim();
    if (rawSrc.startsWith('data:image/')) {
      const prefix = slugifyTitle(tag || `slide-${order + 1}`).slice(0, 24);
      const uploaded = await processSlideImage(rawSrc, prefix, storage);
      imageUrl = uploaded.imageUrl;
      thumbUrl = uploaded.thumbUrl;
      $img.attr('src', imageUrl);
    } else if (
      rawSrc &&
      (rawSrc.startsWith('/uploads/') ||
        rawSrc.startsWith('/assets/') ||
        rawSrc.startsWith('https://'))
    ) {
      if (rawSrc !== imageUrl) {
        imageUrl = rawSrc;
        thumbUrl = rawSrc;
      }
    } else if (imageUrl) {
      $img.attr('src', imageUrl);
    }
  }

  $slide.removeAttr('style');
  const cleanedSlideHtml = $.html($slide);

  const { boost, lineHeight } = computeSlideBoost(poemText);
  let safeCss = (slide.css || '')
    .replace(/<\/?style[^>]*>/gi, '')
    .replace(/@import[^;]+;/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/url\s*\(\s*['"]?\s*javascript:[^)]*\)/gi, '')
    .trim();

  if (!safeCss) {
    safeCss = sanitizeAndPrepareSlideCss([], boost, lineHeight);
  } else {
    if (/--text-boost\s*:/i.test(safeCss)) {
      safeCss = safeCss.replace(
        /--text-boost\s*:\s*[^;]+;/gi,
        `--text-boost: ${boost};`,
      );
    }
    if (/--poem-line-height\s*:/i.test(safeCss)) {
      safeCss = safeCss.replace(
        /--poem-line-height\s*:\s*[^;]+;/gi,
        `--poem-line-height: ${lineHeight};`,
      );
    }
  }

  return {
    ...slide,
    order,
    imageUrl,
    thumbUrl,
    tone,
    tag,
    poemText,
    html: cleanedSlideHtml,
    css: safeCss,
  };
}
