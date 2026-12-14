import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env';

export const ADMIN_COOKIE_NAME = 'nq_admin_token';

interface AdminTokenPayload {
  role: 'admin';
  iat?: number;
  exp?: number;
}

export function verifyAdminSecret(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(ENV.ADMIN_SECRET).digest();
  return crypto.timingSafeEqual(a, b);
}

export function signAdminToken(): string {
  return jwt.sign({ role: 'admin' } satisfies AdminTokenPayload, ENV.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function setAdminCookie(res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: ENV.COOKIE_SAME_SITE,
    secure: ENV.COOKIE_SECURE,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

export function clearAdminCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: ENV.COOKIE_SAME_SITE,
    secure: ENV.COOKIE_SECURE,
    path: '/',
  });
}

export function extractAdminJwt(req: Request): string | null {
  const fromCookie = req.cookies?.[ADMIN_COOKIE_NAME];
  if (typeof fromCookie === 'string' && fromCookie.length > 0) {
    return fromCookie;
  }
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export function isAdminAuthenticated(req: Request): boolean {
  const token = extractAdminJwt(req);
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, ENV.JWT_SECRET) as AdminTokenPayload;
    return decoded?.role === 'admin';
  } catch {
    return false;
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ error: 'Unauthorized: valid admin session required.' });
    return;
  }
  next();
}
