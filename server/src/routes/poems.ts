import { Router, type Response } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  resolveStoryNotes,
  type LikeToggleResult,
  type Poem,
  type PoemComment,
  type PoemSummary,
} from '@shared/types';
import { PoemModel, type PoemDocument } from '../models/Poem';
import { LikeModel } from '../models/Like';
import { CommentModel } from '../models/Comment';
import {
  attachVisitorMiddleware,
  type RequestWithVisitor,
} from '../middleware/visitor';
import {
  commentIpLimiter,
  commentTokenLimiter,
  likeLimiter,
  publicReadLimiter,
} from '../middleware/rateLimit';
import { sanitizeAndFilterComment } from '../utils/moderation';

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

export const poemsRouter = Router();

function serializePoem(doc: PoemDocument, likedSet?: Set<string>): Poem {
  const id = String(doc._id);
  const notes = resolveStoryNotes(doc.story);
  return {
    id,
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
    viewerHasLiked: likedSet ? likedSet.has(id) : false,
    published: doc.published,
    order: doc.order ?? 0,
    createdAt: doc.createdAt.toISOString(),
  };
}

function serializePoemSummary(
  doc: PoemDocument,
  likedSet?: Set<string>,
): PoemSummary {
  const id = String(doc._id);
  const sortedSlides = [...doc.slides].sort((a, b) => a.order - b.order);
  const first = sortedSlides[0];
  const notes = resolveStoryNotes(doc.story);
  return {
    id,
    title: doc.title,
    slug: doc.slug,
    frameVariant: doc.frameVariant,
    coverThumbUrl: first?.thumbUrl ?? '',
    coverTone: first?.tone ?? 'dark',
    slideCount: sortedSlides.length,
    hasStory: notes.hasAny,
    likesCount: doc.likesCount,
    commentsCount: doc.commentsCount,
    viewerHasLiked: likedSet ? likedSet.has(id) : false,
    published: doc.published,
    order: doc.order ?? 0,
    createdAt: doc.createdAt.toISOString(),
  };
}

async function getLikedPoemIdSet(
  visitorId: Types.ObjectId | undefined,
  poemIds: Types.ObjectId[],
): Promise<Set<string>> {
  if (!visitorId || poemIds.length === 0) return new Set();
  const likes = await LikeModel.find({
    visitorId,
    poemId: { $in: poemIds },
  })
    .select('poemId')
    .lean();
  return new Set(likes.map((l) => String(l.poemId)));
}

/**
 * GET /api/poems
 * Lightweight published poem list using thumbnails only (no HTML/CSS/base64).
 */
poemsRouter.get(
  '/',
  publicReadLimiter,
  attachVisitorMiddleware(false),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const docs = await PoemModel.find({ published: true })
        .select('-slides.html -slides.css -slides.poemText')
        .sort({ order: 1, createdAt: -1 });

      const likedSet = await getLikedPoemIdSet(
        req.visitor?._id as Types.ObjectId | undefined,
        docs.map((d) => d._id as Types.ObjectId),
      );

      const list: PoemSummary[] = docs.map((d) => serializePoemSummary(d, likedSet));
      res.json(list);
    } catch (err) {
      next(err);
    }
  },
);

/**
 * GET /api/poems/full
 * Returns published poems with cleaned slide HTML/CSS for the full-screen feed.
 */
poemsRouter.get(
  '/full',
  publicReadLimiter,
  attachVisitorMiddleware(false),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const docs = await PoemModel.find({ published: true }).sort({ order: 1, createdAt: -1 });
      const likedSet = await getLikedPoemIdSet(
        req.visitor?._id as Types.ObjectId | undefined,
        docs.map((d) => d._id as Types.ObjectId),
      );

      const list: Poem[] = docs.map((d) => serializePoem(d, likedSet));
      res.json(list);
    } catch (err) {
      next(err);
    }
  },
);

/**
 * GET /api/poems/:slug
 * Fetch single published poem by slug.
 */
poemsRouter.get(
  '/:slug',
  publicReadLimiter,
  attachVisitorMiddleware(false),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const slug = paramStr(req.params.slug).trim().toLowerCase();
      if (!slug) {
        res.status(400).json({ error: 'Invalid slug.' });
        return;
      }

      const doc = await PoemModel.findOne({ slug, published: true });
      if (!doc) {
        res.status(404).json({ error: 'Poem not found.' });
        return;
      }

      const likedSet = await getLikedPoemIdSet(
        req.visitor?._id as Types.ObjectId | undefined,
        [doc._id as Types.ObjectId],
      );

      res.json(serializePoem(doc, likedSet));
    } catch (err) {
      next(err);
    }
  },
);

/**
 * POST /api/poems/:id/like
 * Toggle anonymous visitor like (1 per visitor per poem enforced by unique index).
 */
poemsRouter.post(
  '/:id/like',
  likeLimiter,
  attachVisitorMiddleware(true),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const id = paramStr(req.params.id);
      if (!Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid poem ID.' });
        return;
      }

      const poem = await PoemModel.findOne({ _id: id, published: true });
      if (!poem || !req.visitor) {
        res.status(404).json({ error: 'Poem not found.' });
        return;
      }

      const poemObjectId = poem._id as Types.ObjectId;
      const visitorObjectId = req.visitor._id as Types.ObjectId;

      const deleted = await LikeModel.findOneAndDelete({
        poemId: poemObjectId,
        visitorId: visitorObjectId,
      });

      let liked: boolean;
      if (deleted) {
        liked = false;
      } else {
        try {
          await LikeModel.create({
            poemId: poemObjectId,
            visitorId: visitorObjectId,
          });
        } catch (err: unknown) {
          // Ignore duplicate key race if double-clicked simultaneously
          const code = (err as { code?: number })?.code;
          if (code !== 11000) throw err;
        }
        liked = true;
      }

      const likesCount = await LikeModel.countDocuments({ poemId: poemObjectId });
      await PoemModel.updateOne({ _id: poemObjectId }, { $set: { likesCount } });

      const payload: LikeToggleResult = {
        poemId: String(poemObjectId),
        likesCount,
        liked,
      };

      res.json(payload);
    } catch (err) {
      next(err);
    }
  },
);

/**
 * GET /api/poems/:id/comments
 */
poemsRouter.get(
  '/:id/comments',
  publicReadLimiter,
  async (req, res: Response, next) => {
    try {
      const id = paramStr(req.params.id);
      if (!Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid poem ID.' });
        return;
      }

      const docs = await CommentModel.find({ poemId: id })
        .sort({ createdAt: -1 })
        .limit(200)
        .populate<{ visitorId?: { username?: string | null; avatarId?: number } }>(
          'visitorId',
          'username avatarId',
        )
        .lean();

      const comments: PoemComment[] = docs.map((c) => ({
        id: String(c._id),
        poemId: String(c.poemId),
        author: {
          username: c.visitorId?.username ?? null,
          avatarId: c.visitorId?.avatarId ?? 0,
        },
        text: c.text,
        createdAt: new Date(c.createdAt).toISOString(),
      }));

      res.json(comments);
    } catch (err) {
      next(err);
    }
  },
);

const createCommentSchema = z.object({
  text: z.string().min(1).max(1000),
});

/**
 * POST /api/poems/:id/comments
 * Rate-limited per IP and per visitor token, sanitized & filtered against XSS/spam.
 */
poemsRouter.post(
  '/:id/comments',
  commentIpLimiter,
  attachVisitorMiddleware(true),
  commentTokenLimiter,
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const id = paramStr(req.params.id);
      if (!Types.ObjectId.isValid(id)) {
        res.status(400).json({ error: 'Invalid poem ID.' });
        return;
      }

      const parsed = createCommentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Comment text is required.' });
        return;
      }

      const moderation = sanitizeAndFilterComment(parsed.data.text);
      if (!moderation.ok) {
        res.status(400).json({ error: moderation.error });
        return;
      }

      const poem = await PoemModel.findOne({ _id: id, published: true });
      if (!poem || !req.visitor) {
        res.status(404).json({ error: 'Poem not found.' });
        return;
      }

      const created = await CommentModel.create({
        poemId: poem._id,
        visitorId: req.visitor._id,
        text: moderation.text,
      });

      const commentsCount = await CommentModel.countDocuments({ poemId: poem._id });
      await PoemModel.updateOne({ _id: poem._id }, { $set: { commentsCount } });

      const result: PoemComment = {
        id: String(created._id),
        poemId: String(poem._id),
        author: {
          username: req.visitor.username ?? null,
          avatarId: req.visitor.avatarId ?? 0,
        },
        text: created.text,
        createdAt: created.createdAt.toISOString(),
      };

      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);
