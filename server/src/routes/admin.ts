import { Router, type Response } from 'express';
import { Types } from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { resolveStoryNotes, type Poem } from '@shared/types';
import { PoemModel, type PoemDocument } from '../models/Poem';
import { LikeModel } from '../models/Like';
import { CommentModel } from '../models/Comment';
import { ShelfItemModel } from '../models/ShelfItem';
import { serializeShelfItem } from './shelf';
import {
  clearAdminCookie,
  isAdminAuthenticated,
  requireAdmin,
  setAdminCookie,
  signAdminToken,
  verifyAdminSecret,
} from '../middleware/adminAuth';
import { adminLoginLimiter } from '../middleware/rateLimit';
import { ingestPoemHtml, sanitizeEditedSlide, slugifyTitle } from '../services/ingestHtml';
import { uploadComposedSlideImage } from '../services/composeImage';
import { storageProvider } from '../services/storage';

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

export const adminRouter = Router();

const uploadHtml = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB max HTML upload
    files: 1,
  },
});

function serializeAdminPoem(doc: PoemDocument): Poem {
  const notes = resolveStoryNotes(doc.story);
  return {
    id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    slides: [...doc.slides].sort((a, b) => a.order - b.order),
    frameVariant: doc.frameVariant,
    story: notes.hasAny
      ? {
          aboutPoem: notes.aboutPoem || undefined,
          aboutImage: notes.aboutImage || undefined,
        }
      : undefined,
    likesCount: doc.likesCount,
    commentsCount: doc.commentsCount,
    published: doc.published,
    order: doc.order ?? 0,
    createdAt: doc.createdAt.toISOString(),
  };
}

async function ensureUniqueSlug(
  desiredSlug: string,
  excludePoemId?: string,
): Promise<string> {
  const base = slugifyTitle(desiredSlug);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const query: Record<string, unknown> = { slug: candidate };
    if (excludePoemId && Types.ObjectId.isValid(excludePoemId)) {
      query._id = { $ne: new Types.ObjectId(excludePoemId) };
    }
    const existing = await PoemModel.findOne(query).select('_id').lean();
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

const loginSchema = z.object({
  secret: z.string().min(1),
});

adminRouter.post('/login', adminLoginLimiter, (req, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success || !verifyAdminSecret(parsed.data.secret)) {
    res.status(401).json({ error: 'Invalid admin credentials.' });
    return;
  }

  const token = signAdminToken();
  setAdminCookie(res, token);
  res.json({ authenticated: true, token });
});

adminRouter.post('/logout', (_req, res: Response) => {
  clearAdminCookie(res);
  res.json({ authenticated: false });
});

adminRouter.get('/session', (req, res: Response) => {
  res.json({ authenticated: isAdminAuthenticated(req) });
});

// All routes below require valid admin JWT
adminRouter.use(requireAdmin);

adminRouter.get('/poems', async (_req, res: Response, next) => {
  try {
    const docs = await PoemModel.find().sort({ order: 1, createdAt: -1 });
    res.json(docs.map(serializeAdminPoem));
  } catch (err) {
    next(err);
  }
});

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(500),
});

adminRouter.patch('/poems/reorder', async (req, res: Response, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reorder payload.' });
      return;
    }

    const uniqueIds = Array.from(new Set(parsed.data.orderedIds));
    if (uniqueIds.some((id) => !Types.ObjectId.isValid(id))) {
      res.status(400).json({ error: 'Invalid poem ID in reorder list.' });
      return;
    }

    await PoemModel.bulkWrite(
      uniqueIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(id) },
          update: { $set: { order: idx } },
        },
      })),
    );

    const docs = await PoemModel.find().sort({ order: 1, createdAt: -1 });
    res.json(docs.map(serializeAdminPoem));
  } catch (err) {
    next(err);
  }
});

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max background image upload
    files: 1,
  },
});

/**
 * POST /api/admin/slides/upload-image
 * Uploads a raw background image, optimizes WebP + thumbnail via Sharp/StorageProvider,
 * and auto-detects the best-fitting mood preset from the lower half of the photo.
 */
adminRouter.post(
  '/slides/upload-image',
  uploadImage.single('image'),
  async (req, res: Response, next) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Choose an image file to upload.' });
        return;
      }

      const result = await uploadComposedSlideImage(
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname,
      );
      res.status(201).json(result);
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('Only PNG') ||
          err.message.includes('valid image') ||
          err.message.includes('Input buffer'))
      ) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  },
);

/**
 * POST /api/admin/poems/ingest-preview
 * Accepts either multipart HTML upload (`file`) or JSON `{ html }`
 * and returns sanitized slides + optimized WebP image URLs for preview before saving.
 */
adminRouter.post(
  '/poems/ingest-preview',
  uploadHtml.single('file'),
  async (req, res: Response, next) => {
    try {
      let rawHtml = '';
      if (req.file) {
        rawHtml = req.file.buffer.toString('utf8');
      } else if (typeof req.body?.html === 'string') {
        rawHtml = req.body.html;
      }

      if (!rawHtml.trim()) {
        res.status(400).json({ error: 'Upload an HTML file or paste HTML content.' });
        return;
      }

      const preview = await ingestPoemHtml(rawHtml);
      const uniqueSlug = await ensureUniqueSlug(preview.suggestedSlug);
      res.json({
        ...preview,
        suggestedSlug: uniqueSlug,
      });
    } catch (err) {
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      next(err);
    }
  },
);

const slideInputSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().min(0).optional(),
  imageUrl: z.string().min(1),
  thumbUrl: z.string().min(1),
  tone: z.enum(['dark', 'light']),
  tag: z.string().max(180).default(''),
  poemText: z.string().max(20000),
  html: z.string().min(1).max(200000),
  css: z.string().min(1).max(100000),
});

const frameEnum = z.enum([
  'obsidian-geo',
  'ink-bloom',
  'gilded-deco',
  'thorn-briar',
  'eclipse-celestial',
]);

const storyInputSchema = z
  .object({
    text: z.string().trim().max(4000).optional(),
    type: z.enum(['about-poem', 'about-image']).optional(),
    aboutPoem: z.string().trim().max(4000).optional(),
    aboutImage: z.string().trim().max(4000).optional(),
  })
  .optional()
  .nullable();

function buildStoryForSave(story: z.infer<typeof storyInputSchema>) {
  if (!story) return undefined;
  const notes = resolveStoryNotes(story);
  if (!notes.hasAny) return undefined;
  return {
    aboutPoem: notes.aboutPoem || undefined,
    aboutImage: notes.aboutImage || undefined,
  };
}

const savePoemSchema = z.object({
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().max(200).optional(),
  slides: z.array(slideInputSchema).min(1).max(20),
  frameVariant: frameEnum.default('obsidian-geo'),
  story: storyInputSchema,
  published: z.boolean().default(true),
  removedSlideUrls: z.array(z.string()).optional(),
});

function assertNoInlineBase64(slides: z.infer<typeof slideInputSchema>[]): void {
  for (const s of slides) {
    if (
      s.imageUrl.startsWith('data:') ||
      s.thumbUrl.startsWith('data:') ||
      s.imageUrl.startsWith('blob:') ||
      s.thumbUrl.startsWith('blob:') ||
      /data:image\//i.test(s.html)
    ) {
      throw new Error('Inline base64 or temporary blob image data is not permitted in saved poems.');
    }
    if (/<script/i.test(s.html)) {
      throw new Error('Script tags are not permitted in saved slide markup.');
    }
  }
}

adminRouter.post('/poems', async (req, res: Response, next) => {
  try {
    const parsed = savePoemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid poem payload.' });
      return;
    }

    const data = parsed.data;
    assertNoInlineBase64(data.slides);

    const slug = await ensureUniqueSlug(data.slug || data.title);
    const orderedSlides = data.slides.map((s, idx) => ({
      ...s,
      order: idx,
    }));

    const story = buildStoryForSave(data.story);

    const created = await PoemModel.create({
      title: data.title,
      slug,
      slides: orderedSlides,
      frameVariant: data.frameVariant,
      story,
      published: data.published,
    });

    // Clean up any slide images the admin removed during preview
    if (data.removedSlideUrls?.length) {
      await Promise.all(
        data.removedSlideUrls.map((url) => storageProvider.deleteByUrl(url)),
      );
    }

    res.status(201).json(serializeAdminPoem(created));
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('not permitted') ||
        err.message.includes('must contain a root') ||
        err.message.includes('Unsupported embedded image') ||
        err.message.includes('exceeds allowed size') ||
        err.message.includes('Invalid image'))
    ) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

const updatePoemSchema = savePoemSchema.partial();

adminRouter.put('/poems/:id', async (req, res: Response, next) => {
  try {
    const id = paramStr(req.params.id);
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid poem ID.' });
      return;
    }

    const parsed = updatePoemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
      return;
    }

    const existing = await PoemModel.findById(id);
    if (!existing) {
      res.status(404).json({ error: 'Poem not found.' });
      return;
    }

    const data = parsed.data;

    if (data.title !== undefined) existing.title = data.title;
    if (data.slug !== undefined) {
      existing.slug = await ensureUniqueSlug(data.slug, id);
    }
    if (data.frameVariant !== undefined) existing.frameVariant = data.frameVariant;
    if (data.published !== undefined) existing.published = data.published;

    if (data.story !== undefined) {
      existing.story = buildStoryForSave(data.story);
    }

    let removedSlideUrls: string[] = [];
    if (data.slides !== undefined) {
      const sanitizedSlides = await Promise.all(
        data.slides.map((s, idx) =>
          sanitizeEditedSlide({ ...s, order: idx }, idx),
        ),
      );
      assertNoInlineBase64(sanitizedSlides);

      const nextImageUrls = new Set(
        sanitizedSlides.flatMap((s) => [s.imageUrl, s.thumbUrl]),
      );
      removedSlideUrls = existing.slides
        .flatMap((s) => [s.imageUrl, s.thumbUrl])
        .filter((url) => !nextImageUrls.has(url));

      existing.slides = sanitizedSlides;
    }

    await existing.save();

    if (removedSlideUrls.length > 0) {
      await Promise.all(
        removedSlideUrls.map((url) => storageProvider.deleteByUrl(url)),
      );
    }

    res.json(serializeAdminPoem(existing));
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('not permitted') ||
        err.message.includes('must contain a root') ||
        err.message.includes('Unsupported embedded image') ||
        err.message.includes('exceeds allowed size') ||
        err.message.includes('Invalid image'))
    ) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

adminRouter.delete('/poems/:id', async (req, res: Response, next) => {
  try {
    const id = paramStr(req.params.id);
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid poem ID.' });
      return;
    }

    const deleted = await PoemModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ error: 'Poem not found.' });
      return;
    }

    await Promise.all([
      LikeModel.deleteMany({ poemId: deleted._id }),
      CommentModel.deleteMany({ poemId: deleted._id }),
      ...deleted.slides.flatMap((s) => [
        storageProvider.deleteByUrl(s.imageUrl),
        storageProvider.deleteByUrl(s.thumbUrl),
      ]),
    ]);

    res.json({ deleted: true, id: String(deleted._id) });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/comments', async (_req, res: Response, next) => {
  try {
    const docs = await CommentModel.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .populate<{ poemId?: { title?: string; slug?: string } }>('poemId', 'title slug')
      .populate<{ visitorId?: { username?: string | null; avatarId?: number } }>(
        'visitorId',
        'username avatarId',
      )
      .lean();

    res.json(
      docs.map((c) => ({
        id: String(c._id),
        poemId: c.poemId ? String((c.poemId as unknown as { _id: Types.ObjectId })._id ?? c.poemId) : '',
        poemTitle: c.poemId?.title ?? 'Unknown Poem',
        poemSlug: c.poemId?.slug ?? '',
        author: {
          username: c.visitorId?.username ?? null,
          avatarId: c.visitorId?.avatarId ?? 0,
        },
        text: c.text,
        createdAt: new Date(c.createdAt).toISOString(),
      })),
    );
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/comments/:id', async (req, res: Response, next) => {
  try {
    const id = paramStr(req.params.id);
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid comment ID.' });
      return;
    }

    const deleted = await CommentModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }

    const commentsCount = await CommentModel.countDocuments({ poemId: deleted.poemId });
    await PoemModel.updateOne({ _id: deleted.poemId }, { $set: { commentsCount } });

    res.json({ deleted: true, id: String(deleted._id) });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// Books Read & Games Enjoyed (Shelf CRUD)
// ---------------------------------------------------------------------------

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

const shelfItemSchema = z.object({
  kind: z.enum(['book', 'game']),
  title: z.string().trim().min(1).max(140),
  creator: z.string().trim().min(1).max(120),
  year: z.string().trim().max(16).default(''),
  genreTag: z.string().trim().max(80).default(''),
  statusLabel: z.string().trim().max(60).default(''),
  rating: z.number().int().min(1).max(5).default(5),
  accentHex: z
    .string()
    .trim()
    .regex(hexColorRegex, 'Accent colour must be a 6-digit hex code like #c8a46b')
    .default('#c8a46b'),
  quote: z.string().trim().max(500).default(''),
  reflection: z.string().trim().max(1000).default(''),
  motif: z
    .enum(['labyrinth', 'blade', 'hollow', 'neon', 'cathedral', 'mirror'])
    .default('cathedral'),
  order: z.number().int().min(0).default(0),
  published: z.boolean().default(true),
});

adminRouter.get('/shelf', async (_req, res: Response, next) => {
  try {
    const docs = await ShelfItemModel.find().sort({ order: 1, createdAt: -1 });
    res.json(docs.map(serializeShelfItem));
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/shelf/reorder', async (req, res: Response, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reorder payload.' });
      return;
    }

    const uniqueIds = Array.from(new Set(parsed.data.orderedIds));
    if (uniqueIds.some((id) => !Types.ObjectId.isValid(id))) {
      res.status(400).json({ error: 'Invalid shelf item ID in reorder list.' });
      return;
    }

    await ShelfItemModel.bulkWrite(
      uniqueIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: new Types.ObjectId(id) },
          update: { $set: { order: idx } },
        },
      })),
    );

    const docs = await ShelfItemModel.find().sort({ order: 1, createdAt: -1 });
    res.json(docs.map(serializeShelfItem));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/shelf', async (req, res: Response, next) => {
  try {
    const parsed = shelfItemSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid shelf item.' });
      return;
    }

    const created = await ShelfItemModel.create(parsed.data);
    res.status(201).json(serializeShelfItem(created));
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/shelf/:id', async (req, res: Response, next) => {
  try {
    const id = paramStr(req.params.id);
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid shelf item ID.' });
      return;
    }

    const parsed = shelfItemSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
      return;
    }

    const updated = await ShelfItemModel.findByIdAndUpdate(
      id,
      { $set: parsed.data },
      { new: true, runValidators: true },
    );

    if (!updated) {
      res.status(404).json({ error: 'Shelf item not found.' });
      return;
    }

    res.json(serializeShelfItem(updated));
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/shelf/:id', async (req, res: Response, next) => {
  try {
    const id = paramStr(req.params.id);
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid shelf item ID.' });
      return;
    }

    const deleted = await ShelfItemModel.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ error: 'Shelf item not found.' });
      return;
    }

    res.json({ deleted: true, id: String(deleted._id) });
  } catch (err) {
    next(err);
  }
});
