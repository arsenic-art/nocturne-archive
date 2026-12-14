import rateLimit from 'express-rate-limit';
import { extractRawVisitorToken, hashVisitorToken } from './visitor';

export const publicReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 240,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

export const likeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 45,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many reactions in a short time. Please pause a moment.' },
});

/**
 * Dual rate limiters for comments: per IP AND per visitor token.
 */
export const commentIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many comments from this network. Please wait a few minutes.' },
});

export const commentTokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const raw = extractRawVisitorToken(req);
    return raw ? `tok:${hashVisitorToken(raw)}` : `ip:${req.ip || 'unknown'}`;
  },
  message: { error: 'You are commenting too quickly. Please wait a few minutes.' },
});

export const identityLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many identity changes. Please try again later.' },
});

export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes.' },
});
