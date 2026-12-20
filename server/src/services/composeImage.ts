import sharp from 'sharp';
import { MOOD_PRESETS, type SlideMoodPreset } from '@shared/utils/composeSlide';
import type { SlideTone } from '@shared/types';
import { storageProvider, type StorageProvider } from './storage';
import { slugifyTitle } from './ingestHtml';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

export interface MoodDetectionResult {
  suggestedMood: SlideMoodPreset;
  suggestedTone: SlideTone;
  avgLuminance: number;
  reason: string;
}

export interface UploadedComposedImage extends MoodDetectionResult {
  imageUrl: string;
  thumbUrl: string;
}

/**
 * Inspects the lower half of an image (where poem text usually sits) to suggest
 * the best-fitting mood preset based on average luminance and warm/cool tint.
 */
export async function detectMoodFromImageBuffer(
  buffer: Buffer,
): Promise<MoodDetectionResult> {
  const sample = await sharp(buffer)
    .rotate()
    .resize({ width: 64, height: 114, fit: 'cover' })
    .extract({ left: 0, top: 48, width: 64, height: 66 })
    .removeAlpha()
    .raw()
    .toBuffer();

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  const pixels = sample.length / 3;

  for (let i = 0; i < sample.length; i += 3) {
    sumR += sample[i];
    sumG += sample[i + 1];
    sumB += sample[i + 2];
  }

  const avgR = pixels > 0 ? sumR / pixels : 20;
  const avgG = pixels > 0 ? sumG / pixels : 20;
  const avgB = pixels > 0 ? sumB / pixels : 28;
  const lum = (0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB) / 255;
  const avgLuminance = Number(lum.toFixed(3));

  let suggestedMood: SlideMoodPreset = 'dark';
  let reason = 'deep shadow tones';

  if (lum >= 0.56) {
    suggestedMood = 'light';
    reason = 'bright lower backdrop';
  } else if (avgR - avgB >= 24 && lum >= 0.18) {
    suggestedMood = avgR - avgG >= 36 ? 'ember' : 'dusk';
    reason = avgR - avgG >= 36 ? 'warm crimson/ember glow' : 'warm twilight tones';
  } else if (avgB - avgR >= 18 && lum >= 0.16) {
    suggestedMood = 'mist';
    reason = 'cool indigo/blue tint';
  } else if (lum < 0.24) {
    suggestedMood = 'dark';
    reason = 'low-light obsidian backdrop';
  }

  return {
    suggestedMood,
    suggestedTone: MOOD_PRESETS[suggestedMood].baseTone,
    avgLuminance,
    reason,
  };
}

export async function uploadComposedSlideImage(
  buffer: Buffer,
  mimeType: string,
  originalName = 'poem-bg',
  storage: StorageProvider = storageProvider,
): Promise<UploadedComposedImage> {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType.toLowerCase())) {
    throw new Error('Only PNG, JPEG, WebP, or GIF background images are allowed.');
  }

  const pipeline = sharp(buffer, { failOn: 'error' }).rotate();
  const metadata = await pipeline.metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error('Uploaded file is not a valid image.');
  }

  const baseName = originalName.replace(/\.[^.]+$/, '');
  const prefix = slugifyTitle(baseName || 'compose').slice(0, 24);

  const [imageBuffer, thumbBuffer, mood] = await Promise.all([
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
    detectMoodFromImageBuffer(buffer),
  ]);

  const stored = await storage.saveSlideImages({
    imageBuffer,
    thumbBuffer,
    extension: 'webp',
    prefix,
  });

  return {
    imageUrl: stored.imageUrl,
    thumbUrl: stored.thumbUrl,
    ...mood,
  };
}
