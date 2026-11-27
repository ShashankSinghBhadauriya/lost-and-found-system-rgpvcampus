import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ensureDatabaseSchema, prisma } from './server/lib/prisma.ts';
import { ensureDummyDataSeeded } from './server/lib/seedData.ts';
import { authenticateOptional, csrfGuard } from './server/lib/auth.ts';
import { errorHandler } from './server/lib/errors.ts';
import { UPLOADS_DIR } from './server/lib/storage.ts';
import { authRouter } from './server/routes/auth.ts';
import { itemsRouter } from './server/routes/items.ts';
import { claimsRouter } from './server/routes/claims.ts';
import { messagesRouter } from './server/routes/messages.ts';
import { notificationsRouter } from './server/routes/notifications.ts';
import { uploadsRouter } from './server/routes/uploads.ts';
import { adminRouter } from './server/routes/admin.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Automatically initialize SQLite tables and seed dummy data with zero env vars
  await ensureDatabaseSchema(prisma);
  await ensureDummyDataSeeded(prisma);

  const app = express();
  const PORT = Number.parseInt(process.env.PORT || '3000', 10);

  app.set('trust proxy', 1);

  // Core middleware
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  // Safe local uploads serving with path confinement & nosniff header
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.get('/uploads/:filename', (req, res, next) => {
    const safeName = path.basename(req.params.filename);
    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Uploaded file not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved, (err) => {
      if (err) next(err);
    });
  });

  // API authentication context + CSRF protection on mutations
  app.use('/api', authenticateOptional);
  app.use('/api', csrfGuard);

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'campus-lost-and-found' });
  });

  // Domain API routers
  app.use('/api/auth', authRouter);
  app.use('/api/items', itemsRouter);
  app.use('/api/claims', claimsRouter);
  app.use('/api/messages', messagesRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/uploads', uploadsRouter);
  app.use('/api/admin', adminRouter);

  // Unknown API route 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Centralized safe error handler
  app.use(errorHandler);

  // Frontend serving: serve built dist/ automatically when present (zero NODE_ENV required),
  // and use Vite middleware only in explicit dev mode or when dist/ has not been built yet.
  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const useViteDevMiddleware =
    process.env.APP_MODE === 'dev' ||
    (process.env.NODE_ENV !== 'production' && !fs.existsSync(distIndexPath));

  if (useViteDevMiddleware) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Lost & Found server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
