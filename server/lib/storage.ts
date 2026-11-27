import crypto from 'node:crypto';
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../../src/lib/constants.ts';
import { detectImageMimeFromMagicBytes } from '../../src/lib/validation.ts';

export interface StoredFileResult {
  url: string;
  filename: string;
  mimeType: string;
  size: number;
}

/**
 * Modular storage provider interface so local disk storage can be swapped
 * cleanly for Cloudinary, AWS S3, or Google Cloud Storage in production.
 */
export interface StorageProvider {
  saveImage(buffer: Buffer, claimedMimeType: string): Promise<StoredFileResult>;
  deleteImage(url: string): Promise<void>;
}

const MIME_TO_EXT: Record<(typeof ALLOWED_IMAGE_MIME_TYPES)[number], string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function resolveUploadsDir(): string {
  const preferred = path.resolve(process.cwd(), 'public', 'uploads');
  try {
    fsSync.mkdirSync(preferred, { recursive: true });
    fsSync.accessSync(preferred, fsSync.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.join(os.tmpdir(), 'campus-lost-found-uploads');
    fsSync.mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

export const UPLOADS_DIR = resolveUploadsDir();

export class LocalDiskStorageProvider implements StorageProvider {
  private readonly baseDir: string;

  constructor(baseDir = UPLOADS_DIR) {
    this.baseDir = path.resolve(baseDir);
  }

  async saveImage(buffer: Buffer, claimedMimeType: string): Promise<StoredFileResult> {
    if (!buffer || buffer.length === 0) {
      throw new Error('Uploaded file is empty.');
    }
    if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
      throw new Error('Image exceeds the 5 MB file size limit.');
    }

    const detectedMime = detectImageMimeFromMagicBytes(buffer);
    if (!detectedMime) {
      throw new Error('Unsupported image format. Please upload a valid JPEG, PNG, or WebP image.');
    }

    if (
      claimedMimeType &&
      ALLOWED_IMAGE_MIME_TYPES.includes(claimedMimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]) &&
      claimedMimeType !== detectedMime
    ) {
      // Use the magic-byte detected MIME type rather than trusting client headers
    }

    const ext = MIME_TO_EXT[detectedMime];
    const filename = `${crypto.randomUUID()}${ext}`;

    await fs.mkdir(this.baseDir, { recursive: true });
    const destinationPath = path.resolve(this.baseDir, filename);

    if (!destinationPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid file destination path.');
    }

    await fs.writeFile(destinationPath, buffer);

    return {
      url: `/uploads/${filename}`,
      filename,
      mimeType: detectedMime,
      size: buffer.length,
    };
  }

  async deleteImage(url: string): Promise<void> {
    if (!url.startsWith('/uploads/')) {
      return;
    }
    const basename = path.basename(url);
    const targetPath = path.resolve(this.baseDir, basename);
    if (!targetPath.startsWith(this.baseDir + path.sep)) {
      return;
    }
    await fs.unlink(targetPath).catch(() => {});
  }
}

export const storageProvider: StorageProvider = new LocalDiskStorageProvider();
