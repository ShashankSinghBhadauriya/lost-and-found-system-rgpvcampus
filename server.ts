import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import {
  analyzeImageRequestSchema,
  extractDescriptionRequestSchema,
  smartSearchRequestSchema,
  verifyClaimRequestSchema,
} from './server/lib/aiSchemas.ts';
import {
  AiServiceError,
  analyzeImageWithGemini,
  extractDescriptionWithGroq,
  getAiAvailability,
  smartSearchWithGroq,
  verifyClaimWithGroq,
} from './server/lib/aiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number.parseInt(process.env.PORT || '3000', 10);

  app.set('trust proxy', 1);
  // Allow Google Sign-In OAuth popups to communicate back to the opener window
  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: false }));

  // Lightweight health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'campusfind-ai' });
  });

  // Expose ONLY boolean availability & model names (never secrets or key prefixes)
  app.get('/api/ai-status', (_req, res) => {
    res.json(getAiAvailability());
  });

  // 1. Gemini Image Analysis
  app.post('/api/analyze-image', async (req, res, next) => {
    try {
      const parsed = analyzeImageRequestSchema.parse(req.body);
      const result = await analyzeImageWithGemini(parsed.imageBase64, parsed.mimeType);
      res.json({
        source: 'live',
        provider: 'gemini',
        model: result.model,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // 2. Groq Natural Language Description Extraction (English + Hinglish)
  app.post('/api/extract-description', async (req, res, next) => {
    try {
      const parsed = extractDescriptionRequestSchema.parse(req.body);
      const result = await extractDescriptionWithGroq(parsed.description, parsed.hintType);
      res.json({
        source: 'live',
        provider: 'groq',
        model: result.model,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // 3. Groq Smart Search Filter Extraction
  app.post('/api/smart-search', async (req, res, next) => {
    try {
      const parsed = smartSearchRequestSchema.parse(req.body);
      const result = await smartSearchWithGroq(parsed.query);
      res.json({
        source: 'live',
        provider: 'groq',
        model: result.model,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // 4. Groq Private Ownership Verification Comparison
  app.post('/api/verify-claim', async (req, res, next) => {
    try {
      const parsed = verifyClaimRequestSchema.parse(req.body);
      const result = await verifyClaimWithGroq(
        parsed.itemTitle,
        parsed.privateVerification,
        parsed.claimantAnswer
      );
      res.json({
        source: 'live',
        provider: 'groq',
        model: result.model,
        data: result.data,
      });
    } catch (err) {
      next(err);
    }
  });

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: err.issues[0]?.message || 'Invalid request payload.',
        code: 'VALIDATION_ERROR',
      });
      return;
    }
    if (err instanceof AiServiceError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code,
        provider: err.provider,
        mode: 'unavailable',
      });
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.', code: 'INVALID_JSON' });
      return;
    }
    console.error('[CampusFind AI Server Error]', err);
    res.status(500).json({
      error: 'Unexpected server error occurred. Please try again.',
      code: 'INTERNAL_ERROR',
    });
  });

  // Serve Vite dev middleware in explicit dev mode or built dist/ in production
  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');
  const useViteDevMiddleware =
    process.env.APP_MODE === 'dev' ||
    (process.env.NODE_ENV !== 'production' && !fs.existsSync(distIndexPath));

  if (useViteDevMiddleware) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndexPath);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusFind AI server running on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start CampusFind AI server:', err);
  process.exit(1);
});
