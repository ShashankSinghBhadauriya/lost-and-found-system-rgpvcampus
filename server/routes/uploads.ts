import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import { storageProvider } from '../lib/storage.ts';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
} from '../../src/lib/constants.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_IMAGE_MIME_TYPES.includes(
        file.mimetype as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, and WebP images are permitted.', 400));
    }
  },
});

export const uploadsRouter = Router();

uploadsRouter.post('/', requireAuth, upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError('Please choose an image file to upload.', 400);
    }
    const stored = await storageProvider.saveImage(req.file.buffer, req.file.mimetype);
    res.status(201).json(stored);
  } catch (err) {
    if (err instanceof Error && !(err instanceof AppError)) {
      next(new AppError(err.message, 400));
      return;
    }
    next(err);
  }
});
