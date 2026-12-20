import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { ENV } from '../config/env';
import { ingestPoemHtml, sanitizeEditedSlide } from '../services/ingestHtml';
import { detectMoodFromImageBuffer } from '../services/composeImage';
import { buildComposedSlide, MOOD_PRESET_LIST } from '@shared/utils/composeSlide';
import { LocalDiskStorageProvider } from '../services/storage';
import { sanitizeAndFilterComment } from '../utils/moderation';
import {
  isReservedUsername,
  normalizeUsername,
  validateUsernameFormat,
} from '@shared/constants/usernames';
import { hashVisitorToken } from '../middleware/visitor';
import { signAdminToken, verifyAdminSecret } from '../middleware/adminAuth';

test('ingests real samples/poem.html, converts base64 to WebP + thumb, and strips scripts/buttons', async () => {
  const localStorage = new LocalDiskStorageProvider();
  const samplePath = path.join(ENV.REPO_ROOT, 'samples', 'poem.html');
  const rawHtml = await fs.readFile(samplePath, 'utf8');

  const preview = await ingestPoemHtml(rawHtml, localStorage);

  try {
    assert.equal(preview.suggestedTitle, 'In Love With Missing Someone');
    assert.equal(preview.suggestedSlug, 'in-love-with-missing-someone');
    assert.equal(preview.slides.length, 1);

    const slide = preview.slides[0];
    assert.equal(slide.tone, 'light');
    assert.equal(slide.tag, 'in love with missing someone');
    assert.match(slide.imageUrl, /^\/uploads\/poems\/.+\.webp$/);
    assert.match(slide.thumbUrl, /^\/uploads\/poems\/.+-thumb\.webp$/);

    // Ensure no inline base64 or dangerous HTML chrome remains
    assert.equal(slide.html.includes('data:image/'), false);
    assert.equal(/<script/i.test(slide.html), false);
    assert.equal(slide.html.includes('download-btn'), false);
    assert.equal(/onclick=/i.test(slide.html), false);

    // Ensure CSS removes page body chrome & adds --text-boost
    assert.equal(slide.css.includes('--text-boost:'), true);
    assert.equal(slide.css.includes('.download-btn'), false);

    // Verify exact stanza breaks preserved
    assert.match(
      slide.poemText,
      /^i crave to hold hands\ni crave to spend\njust a little time with you\n\nthough we haven't met/,
    );

    // Verify generated WebP & thumb files actually exist on disk
    const fullDiskPath = path.join(ENV.UPLOADS_DIR, slide.imageUrl.replace(/^\/uploads\//, ''));
    const thumbDiskPath = path.join(ENV.UPLOADS_DIR, slide.thumbUrl.replace(/^\/uploads\//, ''));
    const [fullStat, thumbStat] = await Promise.all([
      fs.stat(fullDiskPath),
      fs.stat(thumbDiskPath),
    ]);
    assert.ok(fullStat.size > 0);
    assert.ok(thumbStat.size > 0);
    assert.ok(thumbStat.size < fullStat.size);
  } finally {
    for (const s of preview.slides) {
      await localStorage.deleteByUrl(s.imageUrl);
      await localStorage.deleteByUrl(s.thumbUrl);
    }
  }
});

test('strips XSS vectors and supports multi-slide HTML documents in order', async () => {
  const maliciousHtml = `<!DOCTYPE html>
  <html><head><style>.slide { width: 400px; height: 711px; box-shadow: 0 30px 80px #000; }</style>
  <script>alert('xss')</script></head>
  <body>
    <div class="slide dark" onmouseover="alert(1)">
      <img src="/assets/poems/moon-cathedral.svg" onerror="alert(2)">
      <div class="content">
        <span class="tag">First Plate</span>
        <div class="poem-text">line one<br>line two</div>
      </div>
    </div>
    <div class="slide light">
      <img src="/assets/poems/sky-tree.svg">
      <div class="content">
        <span class="tag">Second Plate</span>
        <div class="poem-text">line three<br><br>line four</div>
      </div>
    </div>
    <button class="download-btn" onclick="downloadSlide()">Download</button>
    <a href="javascript:alert(3)">bad</a>
  </body></html>`;

  const result = await ingestPoemHtml(maliciousHtml);
  assert.equal(result.slides.length, 2);
  assert.equal(result.slides[0].tone, 'dark');
  assert.equal(result.slides[1].tone, 'light');
  assert.equal(result.slides[0].order, 0);
  assert.equal(result.slides[1].order, 1);
  assert.equal(result.slides[0].poemText, 'line one\nline two');
  assert.equal(result.slides[1].poemText, 'line three\n\nline four');

  for (const s of result.slides) {
    assert.equal(/<script/i.test(s.html), false);
    assert.equal(/onmouseover|onerror|onclick/i.test(s.html), false);
    assert.equal(/javascript:/i.test(s.html), false);
  }
});

test('normalizes and blocks reserved usernames & lookalikes', () => {
  assert.equal(normalizeUsername('P_1_y_u_5_h'), 'piyush');
  assert.equal(isReservedUsername('piyush'), true);
  assert.equal(isReservedUsername('p1yush'), true);
  assert.equal(isReservedUsername('P_I_Y_U_S_H'), true);
  assert.equal(isReservedUsername('adm1n'), true);
  assert.equal(isReservedUsername('0wn3r'), true);
  assert.equal(isReservedUsername('m0d3rat0r'), true);
  assert.equal(isReservedUsername('5taff'), true);
  assert.equal(isReservedUsername('an0nym0u5'), true);

  assert.equal(validateUsernameFormat('midnight_owl').valid, true);
  assert.equal(validateUsernameFormat('ab').valid, false);
  assert.equal(validateUsernameFormat('bad name!').valid, false);
});

test('sanitizes XSS tags and filters spam/profanity in comments', () => {
  const htmlInjection = sanitizeAndFilterComment('<b>Beautiful</b> <script>alert(1)</script>verse!');
  assert.equal(htmlInjection.ok, true);
  assert.equal(htmlInjection.text, 'Beautiful alert(1)verse!');

  const multiLinks = sanitizeAndFilterComment('Check https://spam.com and http://scam.net');
  assert.equal(multiLinks.ok, false);

  const profanity = sanitizeAndFilterComment('What a load of shit');
  assert.equal(profanity.ok, false);

  const legitimate = sanitizeAndFilterComment('Still thinking about the lantern lines.');
  assert.equal(legitimate.ok, true);
});

test('hashes visitor tokens deterministically and validates admin JWT/secret', () => {
  const h1 = hashVisitorToken('a'.repeat(64));
  const h2 = hashVisitorToken('a'.repeat(64));
  assert.equal(h1, h2);
  assert.notEqual(h1, 'a'.repeat(64));
  assert.equal(h1.length, 64);

  assert.equal(verifyAdminSecret(ENV.ADMIN_SECRET), true);
  assert.equal(verifyAdminSecret('wrong-secret'), false);
  assert.ok(signAdminToken().split('.').length === 3);
});

test('re-sanitizes edited slide HTML/CSS without duplicating wrapper rules', async () => {
  const initial = await ingestPoemHtml(`
    <div class="slide dark">
      <img src="/assets/poems/moon-cathedral.svg" alt="moon">
      <div class="content">
        <span class="tag">Original Tag</span>
        <div class="poem-text">one<br>two</div>
      </div>
    </div>
  `);

  const baseSlide = initial.slides[0];
  const editedInput = {
    ...baseSlide,
    html: `<div class="slide light" onclick="alert(1)">
      <img src="/assets/poems/moon-cathedral.svg" alt="moon">
      <script>alert('xss')</script>
      <a href="javascript:alert(2)">nope</a>
      <button class="download-btn">Download</button>
      <div class="content">
        <span class="tag">Revised Tag</span>
        <div class="poem-text">${Array.from({ length: 20 }, (_, i) => `verse ${i + 1}`).join('<br>')}</div>
      </div>
    </div>`,
    css: `${baseSlide.css}\n</style><script>bad()</script>\n.poem-text { letter-spacing: 0.4px; }`,
  };

  const pass1 = await sanitizeEditedSlide(editedInput, 0);
  const pass2 = await sanitizeEditedSlide(pass1, 0);

  assert.equal(pass1.tone, 'light');
  assert.equal(pass1.tag, 'Revised Tag');
  assert.match(pass1.poemText, /^verse 1\nverse 2/);
  assert.equal(/<script/i.test(pass1.html), false);
  assert.equal(/onclick=/i.test(pass1.html), false);
  assert.equal(/javascript:/i.test(pass1.html), false);
  assert.equal(pass1.html.includes('download-btn'), false);
  assert.equal(/<\/?style/i.test(pass1.css), false);
  assert.equal(pass1.css.includes('--poem-line-height: 1.64;'), true);

  // Repeated saves must not duplicate wrapper CSS declarations
  const boostCount1 = (pass1.css.match(/--text-boost\s*:/gi) || []).length;
  const boostCount2 = (pass2.css.match(/--text-boost\s*:/gi) || []).length;
  assert.equal(boostCount1, 1);
  assert.equal(boostCount2, 1);
  assert.equal(pass2.css, pass1.css);
});

test('composes safe slide HTML/CSS across all moods and auto-detects image mood', async () => {
  for (const mood of MOOD_PRESET_LIST) {
    const out = buildComposedSlide({
      id: `test-${mood}`,
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.webp',
      tag: 'Echo <script>',
      poemText: 'first line\nsecond <b>line</b>\n\nthird stanza',
      mood,
      overlayStrength: 'balanced',
      verticalAlign: 'bottom',
      textAlign: 'left',
      focalPoint: 'center',
    });

    assert.equal(out.html.includes('<script>'), false);
    assert.equal(out.html.includes('&lt;script&gt;'), true);
    assert.equal(out.html.includes('<b>'), false);
    assert.equal(out.css.includes('--text-boost:'), true);

    const sanitized = await sanitizeEditedSlide(
      {
        id: `test-${mood}`,
        order: 0,
        imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.webp',
        thumbUrl: 'https://res.cloudinary.com/demo/image/upload/sample.webp',
        ...out,
      },
      0,
    );
    assert.equal(sanitized.poemText, 'first line\nsecond <b>line</b>\n\nthird stanza');
  }

  const lightImg = await sharp({
    create: { width: 80, height: 142, channels: 3, background: { r: 225, g: 235, b: 245 } },
  }).png().toBuffer();
  const darkImg = await sharp({
    create: { width: 80, height: 142, channels: 3, background: { r: 12, g: 14, b: 24 } },
  }).png().toBuffer();
  const warmImg = await sharp({
    create: { width: 80, height: 142, channels: 3, background: { r: 150, g: 95, b: 60 } },
  }).png().toBuffer();

  assert.equal((await detectMoodFromImageBuffer(lightImg)).suggestedMood, 'light');
  assert.equal((await detectMoodFromImageBuffer(darkImg)).suggestedMood, 'dark');
  const warmMood = (await detectMoodFromImageBuffer(warmImg)).suggestedMood;
  assert.ok(warmMood === 'dusk' || warmMood === 'ember');
});
