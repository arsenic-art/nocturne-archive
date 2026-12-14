import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ENV } from '../config/env';
import { VisitorModel, type VisitorDocument } from '../models/Visitor';

export const VISITOR_COOKIE_NAME = 'nq_visitor_token';
const TOKEN_HEX_REGEX = /^[a-f0-9]{64}$/i;
const TWO_YEARS_MS = 1000 * 60 * 60 * 24 * 365 * 2;

export function hashVisitorToken(rawToken: string): string {
  return crypto
    .createHmac('sha256', ENV.VISITOR_TOKEN_PEPPER)
    .update(rawToken)
    .digest('hex');
}

export function extractRawVisitorToken(req: Request): string | null {
  const fromCookie = req.cookies?.[VISITOR_COOKIE_NAME];
  if (typeof fromCookie === 'string' && TOKEN_HEX_REGEX.test(fromCookie.trim())) {
    return fromCookie.trim().toLowerCase();
  }

  const fromHeader = req.get('x-visitor-token');
  if (typeof fromHeader === 'string' && TOKEN_HEX_REGEX.test(fromHeader.trim())) {
    return fromHeader.trim().toLowerCase();
  }

  return null;
}

export function setVisitorCookie(res: Response, rawToken: string): void {
  res.cookie(VISITOR_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: ENV.COOKIE_SAME_SITE,
    secure: ENV.COOKIE_SECURE,
    maxAge: TWO_YEARS_MS,
    path: '/',
  });
  // Mirror header so frontend can also persist a backup token in localStorage
  res.setHeader('x-visitor-token', rawToken);
}

/**
 * Resolves the visitor document if a valid token is present.
 * When `createIfMissing` is true, creates a new cryptographic token + Visitor record
 * on first interaction and sets the httpOnly cookie.
 */
export async function resolveVisitor(
  req: Request,
  res: Response,
  options: { createIfMissing: boolean },
): Promise<{ visitor: VisitorDocument | null; tokenHash: string | null }> {
  let rawToken = extractRawVisitorToken(req);
  let mintedNew = false;

  if (!rawToken) {
    if (!options.createIfMissing) {
      return { visitor: null, tokenHash: null };
    }
    rawToken = crypto.randomBytes(32).toString('hex');
    mintedNew = true;
  }

  const tokenHash = hashVisitorToken(rawToken);

  if (mintedNew) {
    setVisitorCookie(res, rawToken);
    const created = await VisitorModel.create({
      tokenHash,
      username: null,
      normalizedUsername: null,
      avatarId: 0,
    });
    return { visitor: created, tokenHash };
  }

  // Ensure cookie is synced if request arrived via localStorage mirror header
  if (!req.cookies?.[VISITOR_COOKIE_NAME]) {
    setVisitorCookie(res, rawToken);
  }

  if (options.createIfMissing) {
    const visitor = await VisitorModel.findOneAndUpdate(
      { tokenHash },
      {
        $setOnInsert: {
          tokenHash,
          username: null,
          normalizedUsername: null,
          avatarId: 0,
        },
      },
      { upsert: true, new: true },
    );
    return { visitor, tokenHash };
  }

  const existing = await VisitorModel.findOne({ tokenHash });
  return { visitor: existing, tokenHash };
}

export interface RequestWithVisitor extends Request {
  visitor?: VisitorDocument | null;
  visitorTokenHash?: string | null;
}

export function attachVisitorMiddleware(createIfMissing: boolean) {
  return async (req: RequestWithVisitor, res: Response, next: NextFunction) => {
    try {
      const { visitor, tokenHash } = await resolveVisitor(req, res, {
        createIfMissing,
      });
      req.visitor = visitor;
      req.visitorTokenHash = tokenHash;
      next();
    } catch (err) {
      next(err);
    }
  };
}
