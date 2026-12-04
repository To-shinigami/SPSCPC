import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'tashinah123@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface FirebaseAppletConfig {
  projectId?: string;
}

function getFirebaseProjectId(): string | null {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) return null;
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
      return parsed.projectId;
    }
  } catch {
    return null;
  }
  return null;
}

const projectId = getFirebaseProjectId();
const adminApp = projectId
  ? getApps().length > 0
    ? getApp()
    : initializeApp({ projectId })
  : null;

interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!adminApp) {
    res.status(503).json({ error: 'Authentication service is not configured.' });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in with Google to perform this action.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.email || decoded.email_verified !== true) {
      res.status(403).json({ error: 'Verified Google account required.' });
      return;
    }
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email.toLowerCase(),
      emailVerified: true,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const ALLOWED_VIDEO_MIME: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const ALL_ALLOWED_MIME: Record<string, string> = {
  ...ALLOWED_IMAGE_MIME,
  ...ALLOWED_VIDEO_MIME,
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]{8,140}\.(jpg|png|webp|avif|mp4|webm|mov)$/;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const authReq = req as AuthenticatedRequest;
    const ext = ALL_ALLOWED_MIME[file.mimetype];
    if (!ext || !authReq.authUser?.uid) {
      cb(new Error('Unsupported file type'), '');
      return;
    }
    const safeUid = authReq.authUser.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const uniqueName = `${safeUid}_${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (ALL_ALLOWED_MIME[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, AVIF photos and MP4, WebM, MOV short videos are supported.'));
    }
  },
});

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Direct authenticated file upload for photos & short videos
  app.post(
    '/api/upload',
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message =
            err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
              ? 'File exceeds maximum size limit (10 MB for photos, 25 MB for short videos).'
              : err instanceof Error
                ? err.message
                : 'Upload failed.';
          res.status(400).json({ error: message });
          return;
        }

        const file = req.file;
        if (!file) {
          res.status(400).json({ error: 'Please choose a photo or short video to upload.' });
          return;
        }

        const isImage = Boolean(ALLOWED_IMAGE_MIME[file.mimetype]);
        const mediaType: 'image' | 'video' = isImage ? 'image' : 'video';

        if (isImage && file.size > MAX_IMAGE_BYTES) {
          fs.unlink(file.path, () => {});
          res.status(400).json({ error: 'Photo files must be 10 MB or smaller.' });
          return;
        }

        res.status(201).json({
          mediaUrl: `/uploads/${file.filename}`,
          mediaFilename: file.filename,
          mediaType,
          sizeBytes: file.size,
        });
      });
    },
  );

  // Authenticated file deletion (uploader or admin only)
  app.delete(
    '/api/upload/:filename',
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const filename = String(req.params.filename || '');
      if (!SAFE_FILENAME_REGEX.test(filename)) {
        res.status(400).json({ error: 'Invalid file reference.' });
        return;
      }

      const authUser = req.authUser;
      if (!authUser) {
        res.status(401).json({ error: 'Unauthorized.' });
        return;
      }

      const safeUidPrefix = `${authUser.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}_`;
      const isAdmin = authUser.email === ADMIN_EMAIL;
      const isOwner = filename.startsWith(safeUidPrefix);

      if (!isAdmin && !isOwner) {
        res.status(403).json({ error: 'You do not have permission to delete this file.' });
        return;
      }

      const resolvedPath = path.resolve(UPLOADS_DIR, filename);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file path.' });
        return;
      }

      fs.unlink(resolvedPath, (unlinkErr) => {
        if (unlinkErr && (unlinkErr as NodeJS.ErrnoException).code !== 'ENOENT') {
          res.status(500).json({ error: 'Failed to remove uploaded file.' });
          return;
        }
        res.json({ deleted: true });
      });
    },
  );

  // Safely serve uploaded media with nosniff header & range support for HTML5 video
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!SAFE_FILENAME_REGEX.test(filename)) {
      res.status(404).end();
      return;
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, filename);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(404).end();
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolvedPath, (err) => {
      if (err && !res.headersSent) {
        res.status(404).end();
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SPSC Photography Club server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
