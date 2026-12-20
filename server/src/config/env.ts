import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(SERVER_ROOT, '..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const isProd = process.env.NODE_ENV === 'production';

function getRequiredOrDevDefault(key: string, devDefault: string): string {
  const value = process.env[key]?.trim();
  if (value) return value;
  if (isProd) {
    throw new Error(`Missing required environment variable in production: ${key}`);
  }
  return devDefault;
}

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
const cloudKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
const cloudSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
const hasCloudinary = Boolean(cloudName && cloudKey && cloudSecret);

const rawDriver = process.env.STORAGE_DRIVER?.trim().toLowerCase();
const storageDriver: 'local' | 'cloudinary' =
  rawDriver === 'cloudinary' || (!rawDriver && hasCloudinary)
    ? 'cloudinary'
    : 'local';

if (storageDriver === 'cloudinary' && !hasCloudinary) {
  throw new Error(
    'STORAGE_DRIVER is set to cloudinary, but CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET is missing.',
  );
}

const crossSiteCookies =
  process.env.CROSS_SITE_COOKIES?.trim().toLowerCase() === 'true';

export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: isProd,
  PORT: Number(process.env.PORT || 5000),
  MONGODB_URI: getRequiredOrDevDefault(
    'MONGODB_URI',
    'mongodb://127.0.0.1:27017/nocturne_gallery',
  ),
  CLIENT_ORIGINS: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  ADMIN_SECRET: getRequiredOrDevDefault(
    'ADMIN_SECRET',
    'dev-admin-secret-change-me',
  ),
  JWT_SECRET: getRequiredOrDevDefault(
    'JWT_SECRET',
    'dev-jwt-secret-change-me-32-chars',
  ),
  VISITOR_TOKEN_PEPPER: getRequiredOrDevDefault(
    'VISITOR_TOKEN_PEPPER',
    'dev-visitor-pepper-change-me',
  ),
  STORAGE_DRIVER: storageDriver,
  CLOUDINARY: {
    cloudName,
    apiKey: cloudKey,
    apiSecret: cloudSecret,
    folder: process.env.CLOUDINARY_FOLDER?.trim() || 'nocturne-gallery/poems',
  },
  COOKIE_SAME_SITE: (crossSiteCookies ? 'none' : 'lax') as 'lax' | 'none',
  COOKIE_SECURE: isProd || crossSiteCookies,
  PUBLIC_SERVER_URL: (process.env.PUBLIC_SERVER_URL || 'http://localhost:5000').replace(
    /\/+$/,
    '',
  ),
  SERVER_ROOT,
  REPO_ROOT,
  UPLOADS_DIR: path.join(SERVER_ROOT, 'uploads'),
} as const;
