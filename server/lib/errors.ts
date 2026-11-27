import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function formatZodError(error: ZodError): {
  error: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const firstMessage = error.issues[0]?.message || 'Please check the highlighted form fields.';
  return { error: firstMessage, fieldErrors };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json(formatZodError(err));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'record';
      res.status(409).json({
        error: `A record with that ${target} already exists.`,
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'The requested record could not be found.' });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({ error: 'Related record reference is invalid.' });
      return;
    }
  }

  if (err instanceof Error && err.message.includes('File too large')) {
    res.status(413).json({ error: 'Uploaded image exceeds the 5 MB limit.' });
    return;
  }

  console.error('[Campus Lost & Found API Error]', err);
  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again shortly.',
  });
}
