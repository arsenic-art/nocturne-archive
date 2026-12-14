import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { ENV } from '../config/env';

export interface StoredImagePair {
  imageUrl: string;
  thumbUrl: string;
  imageKey: string;
  thumbKey: string;
}

/**
 * Storage abstraction so local disk uploads can be swapped for Cloudinary or S3
 * without modifying ingestion or route handlers.
 */
export interface StorageProvider {
  saveSlideImages(params: {
    imageBuffer: Buffer;
    thumbBuffer: Buffer;
    extension: string;
    prefix?: string;
  }): Promise<StoredImagePair>;
  deleteByUrl(url: string): Promise<void>;
}

export class LocalDiskStorageProvider implements StorageProvider {
  private readonly baseDir: string;
  private readonly subFolder = 'poems';

  constructor(baseDir: string = ENV.UPLOADS_DIR) {
    this.baseDir = baseDir;
  }

  async ensureDir(): Promise<string> {
    const dir = path.join(this.baseDir, this.subFolder);
    await fs.mkdir(dir, { recursive: true });
    return dir;
  }

  async saveSlideImages(params: {
    imageBuffer: Buffer;
    thumbBuffer: Buffer;
    extension: string;
    prefix?: string;
  }): Promise<StoredImagePair> {
    const dir = await this.ensureDir();
    const ext = params.extension.replace(/^\./, '').toLowerCase() || 'webp';
    const safePrefix = (params.prefix || 'slide')
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '')
      .slice(0, 32);
    const id = `${safePrefix}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;

    const imageFilename = `${id}.${ext}`;
    const thumbFilename = `${id}-thumb.${ext}`;

    await Promise.all([
      fs.writeFile(path.join(dir, imageFilename), params.imageBuffer),
      fs.writeFile(path.join(dir, thumbFilename), params.thumbBuffer),
    ]);

    const imageKey = `${this.subFolder}/${imageFilename}`;
    const thumbKey = `${this.subFolder}/${thumbFilename}`;

    return {
      imageKey,
      thumbKey,
      imageUrl: `/uploads/${imageKey}`,
      thumbUrl: `/uploads/${thumbKey}`,
    };
  }

  async deleteByUrl(url: string): Promise<void> {
    if (!url.startsWith('/uploads/')) return;
    const rel = url.replace(/^\/uploads\//, '');
    const resolved = path.resolve(this.baseDir, rel);
    if (!resolved.startsWith(path.resolve(this.baseDir))) {
      return;
    }
    try {
      await fs.unlink(resolved);
    } catch {
      // Ignore if file was already deleted
    }
  }
}

export class CloudinaryStorageProvider implements StorageProvider {
  private readonly folder: string;

  constructor() {
    this.folder = ENV.CLOUDINARY.folder;
    cloudinary.config({
      cloud_name: ENV.CLOUDINARY.cloudName,
      api_key: ENV.CLOUDINARY.apiKey,
      api_secret: ENV.CLOUDINARY.apiSecret,
      secure: true,
    });
  }

  private uploadBuffer(
    buffer: Buffer,
    publicId: string,
    format: string,
  ): Promise<{ secure_url: string; public_id: string }> {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: this.folder,
          public_id: publicId,
          resource_type: 'image',
          format,
          overwrite: false,
        },
        (err, result) => {
          if (err || !result) {
            reject(err || new Error('Cloudinary upload failed.'));
            return;
          }
          resolve({
            secure_url: result.secure_url,
            public_id: result.public_id,
          });
        },
      );
      stream.end(buffer);
    });
  }

  async saveSlideImages(params: {
    imageBuffer: Buffer;
    thumbBuffer: Buffer;
    extension: string;
    prefix?: string;
  }): Promise<StoredImagePair> {
    const ext = params.extension.replace(/^\./, '').toLowerCase() || 'webp';
    const safePrefix = (params.prefix || 'slide')
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '')
      .slice(0, 32);
    const baseId = `${safePrefix}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}`;

    const [fullRes, thumbRes] = await Promise.all([
      this.uploadBuffer(params.imageBuffer, baseId, ext),
      this.uploadBuffer(params.thumbBuffer, `${baseId}-thumb`, ext),
    ]);

    return {
      imageUrl: fullRes.secure_url,
      thumbUrl: thumbRes.secure_url,
      imageKey: fullRes.public_id,
      thumbKey: thumbRes.public_id,
    };
  }

  async deleteByUrl(url: string): Promise<void> {
    if (!url.includes('res.cloudinary.com')) return;
    // Extract public_id from https://res.cloudinary.com/<cloud>/image/upload/(v123/)?<public_id>.<ext>
    const match = url.match(/\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+(?:\?.*)?$/i);
    if (!match?.[1]) return;
    try {
      await cloudinary.uploader.destroy(match[1], { resource_type: 'image' });
    } catch {
      // Ignore cleanup failures for already-deleted assets
    }
  }
}

export const storageProvider: StorageProvider =
  ENV.STORAGE_DRIVER === 'cloudinary'
    ? new CloudinaryStorageProvider()
    : new LocalDiskStorageProvider();
