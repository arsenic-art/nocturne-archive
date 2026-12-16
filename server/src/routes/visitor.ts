import { Router, type Response } from 'express';
import { z } from 'zod';
import type { UsernameCheckResult, VisitorIdentity } from '@shared/types';
import {
  normalizeUsername,
  validateUsernameFormat,
} from '@shared/constants/usernames';
import { VisitorModel } from '../models/Visitor';
import {
  attachVisitorMiddleware,
  type RequestWithVisitor,
} from '../middleware/visitor';
import { identityLimiter, publicReadLimiter } from '../middleware/rateLimit';

export const visitorRouter = Router();

/**
 * GET /api/visitor/me
 * Returns current anonymous identity bound to the visitor's cookie/token.
 */
visitorRouter.get(
  '/me',
  publicReadLimiter,
  attachVisitorMiddleware(false),
  (req: RequestWithVisitor, res: Response) => {
    const identity: VisitorIdentity = {
      username: req.visitor?.username ?? null,
      avatarId: req.visitor?.avatarId ?? 0,
    };
    res.json(identity);
  },
);

/**
 * GET /api/visitor/username-available?username=...
 */
visitorRouter.get(
  '/username-available',
  publicReadLimiter,
  attachVisitorMiddleware(false),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      const raw = typeof req.query.username === 'string' ? req.query.username : '';
      const trimmed = raw.trim();

      const formatCheck = validateUsernameFormat(trimmed);
      if (!formatCheck.valid) {
        const isReserved = formatCheck.error?.includes('reserved');
        const payload: UsernameCheckResult = {
          username: trimmed,
          available: false,
          reason: isReserved ? 'reserved' : 'invalid_format',
          message: formatCheck.error,
        };
        res.json(payload);
        return;
      }

      const normalized = normalizeUsername(trimmed);
      const existing = await VisitorModel.findOne({ normalizedUsername: normalized })
        .select('_id')
        .lean();

      if (existing && String(existing._id) === String(req.visitor?._id)) {
        res.json({
          username: trimmed,
          available: true,
          message: 'Currently bound to this device.',
        } satisfies UsernameCheckResult);
        return;
      }

      if (existing) {
        res.json({
          username: trimmed,
          available: false,
          reason: 'taken',
          message: 'That name is already claimed by another visitor.',
        } satisfies UsernameCheckResult);
        return;
      }

      res.json({
        username: trimmed,
        available: true,
        message: 'Available to claim on this device.',
      } satisfies UsernameCheckResult);
    } catch (err) {
      next(err);
    }
  },
);

const updateIdentitySchema = z.object({
  username: z.string().max(20).nullable(),
  avatarId: z.number().int().min(0).max(10),
});

/**
 * PUT /api/visitor/identity
 * Binds/updates the optional pen name & avatar for the visitor token.
 */
visitorRouter.put(
  '/identity',
  identityLimiter,
  attachVisitorMiddleware(true),
  async (req: RequestWithVisitor, res: Response, next) => {
    try {
      if (!req.visitor) {
        res.status(500).json({ error: 'Unable to establish visitor session.' });
        return;
      }

      const parsed = updateIdentitySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid identity payload.' });
        return;
      }

      const rawName = parsed.data.username ? parsed.data.username.trim() : null;

      if (!rawName) {
        req.visitor.username = null;
        req.visitor.normalizedUsername = null;
        req.visitor.avatarId = 0;
        await req.visitor.save();
        res.json({ username: null, avatarId: 0 } satisfies VisitorIdentity);
        return;
      }

      const formatCheck = validateUsernameFormat(rawName);
      if (!formatCheck.valid) {
        res.status(400).json({ error: formatCheck.error });
        return;
      }

      const normalized = normalizeUsername(rawName);
      const conflict = await VisitorModel.findOne({
        normalizedUsername: normalized,
        _id: { $ne: req.visitor._id },
      })
        .select('_id')
        .lean();

      if (conflict) {
        res.status(409).json({
          error: 'That name is already claimed by another visitor.',
        });
        return;
      }

      req.visitor.username = rawName;
      req.visitor.normalizedUsername = normalized;
      req.visitor.avatarId = Math.min(10, Math.max(1, parsed.data.avatarId || 1));

      try {
        await req.visitor.save();
      } catch (err: unknown) {
        const code = (err as { code?: number })?.code;
        if (code === 11000) {
          res.status(409).json({
            error: 'That name is already claimed by another visitor.',
          });
          return;
        }
        throw err;
      }

      res.json({
        username: req.visitor.username,
        avatarId: req.visitor.avatarId,
      } satisfies VisitorIdentity);
    } catch (err) {
      next(err);
    }
  },
);
