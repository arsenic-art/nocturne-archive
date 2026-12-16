import { Router, type Response } from 'express';
import type { ShelfItem } from '@shared/types';
import { ShelfItemModel, type ShelfItemDocument } from '../models/ShelfItem';
import { publicReadLimiter } from '../middleware/rateLimit';

export const shelfRouter = Router();

export function serializeShelfItem(doc: ShelfItemDocument): ShelfItem {
  return {
    id: String(doc._id),
    kind: doc.kind,
    title: doc.title,
    creator: doc.creator,
    year: doc.year,
    genreTag: doc.genreTag,
    statusLabel: doc.statusLabel,
    rating: doc.rating,
    accentHex: doc.accentHex,
    quote: doc.quote,
    reflection: doc.reflection,
    motif: doc.motif,
    order: doc.order,
    published: doc.published,
    createdAt: doc.createdAt.toISOString(),
  };
}

/**
 * GET /api/shelf
 * Returns published books read and games enjoyed.
 */
shelfRouter.get('/', publicReadLimiter, async (_req, res: Response, next) => {
  try {
    const docs = await ShelfItemModel.find({ published: true }).sort({
      order: 1,
      createdAt: -1,
    });
    res.json(docs.map(serializeShelfItem));
  } catch (err) {
    next(err);
  }
});
