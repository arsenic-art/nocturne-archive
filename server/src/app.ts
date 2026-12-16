import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { ENV } from './config/env';
import { poemsRouter } from './routes/poems';
import { visitorRouter } from './routes/visitor';
import { adminRouter } from './routes/admin';
import { shelfRouter } from './routes/shelf';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers + CSP allowing Google Fonts for sandboxed slide iframes
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://res.cloudinary.com',
            ...ENV.CLIENT_ORIGINS,
          ],
          connectSrc: ["'self'", ...ENV.CLIENT_ORIGINS],
          frameSrc: ["'self'"],
          objectSrc: ["'none'"],
        },
      },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow same-origin/server tools (no Origin) and configured client origins
        if (!origin || ENV.CLIENT_ORIGINS.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      exposedHeaders: ['x-visitor-token'],
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // Serve optimized uploaded WebP images & thumbnails
  app.use(
    '/uploads',
    express.static(ENV.UPLOADS_DIR, {
      maxAge: ENV.IS_PROD ? '30d' : '1h',
      immutable: ENV.IS_PROD,
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nocturne-gallery-api' });
  });

  app.use('/api/poems', poemsRouter);
  app.use('/api/shelf', shelfRouter);
  app.use('/api/visitor', visitorRouter);
  app.use('/api/admin', adminRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[API Error]', err);
    if (err instanceof Error && err.message === 'Origin not allowed by CORS') {
      res.status(403).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
