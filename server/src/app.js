import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

import { generalLimiter } from './middleware/rateLimiter.js';
import { sanitizeInput } from './middleware/sanitizeInput.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import refreshmentRoutes from './routes/refreshmentRoutes.js';
import deskRoutes from './routes/deskRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import achievementRoutes from './routes/achievementRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import ragRoutes from './routes/ragRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Disable weak ETag generation so dynamic API responses never return cached 304 states
app.set('etag', false);

// Trust Render / reverse-proxy headers so express-rate-limit tracks real client IPs
app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));

const configuredOrigins = (process.env.CLIENT_URL || 'https://aws-sbg-aimt-api.duckdns.org,http://localhost:5174')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([
  ...configuredOrigins,
  'https://aws-sbg-aimt-api.duckdns.org',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:5050',
  'http://127.0.0.1:5050'
]));

const corsOptions = {
  origin: function (origin, callback) {
    const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
    if (!origin || allowedOrigins.includes(cleanOrigin) || /\.vercel\.app$/.test(cleanOrigin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'x-device-id',
    'X-Device-Id',
    'x-admin-session-id',
    'X-Admin-Session-Id',
    'x-desk-session-id',
    'X-Desk-Session-Id',
    'x-request-id',
    'X-Request-Id'
  ],
  exposedHeaders: [
    'RateLimit-Limit',
    'RateLimit-Remaining',
    'RateLimit-Reset',
    'Retry-After'
  ]
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(sanitizeInput);
app.use(cookieParser());
app.use(compression({ threshold: 1024 }));

const isSensitiveApiPath = (reqPath) => {
  if (
    reqPath === '/admin' ||
    reqPath.startsWith('/admin/') ||
    reqPath.startsWith('/uploads/') ||
    reqPath === '/attendance' ||
    reqPath.startsWith('/attendance/') ||
    reqPath === '/refreshment' ||
    reqPath.startsWith('/refreshment/') ||
    reqPath === '/desk' ||
    reqPath.startsWith('/desk/') ||
    reqPath === '/reports' ||
    reqPath.startsWith('/reports/') ||
    reqPath === '/dashboard/stats' ||
    reqPath === '/dashboard/recent-activity'
  ) {
    return true;
  }

  // Admin sub-routes across resource routers (e.g., /events/admin/..., /certificates/admin/..., /quizzes/admin/...)
  if (/^\/[^/]+\/admin(?:\/|$)/.test(reqPath)) {
    return true;
  }

  // Registration & QR pass endpoints under /events
  if (
    /^\/events\/registration(?:\/|$)/.test(reqPath) ||
    /^\/events\/[^/]+\/register(?:\/|$)/.test(reqPath) ||
    /^\/events\/[^/]+\/registration\/(?:pass|status)$/.test(reqPath)
  ) {
    return true;
  }

  // Student quiz registration and live attempt endpoints
  if (
    /^\/quizzes\/attempt(?:\/|$)/.test(reqPath) ||
    /^\/quizzes\/[^/]+\/start$/.test(reqPath)
  ) {
    return true;
  }

  // Certificate lookup & streaming file endpoints
  if (
    reqPath === '/certificates/lookup' ||
    /^\/certificates\/[^/]+\/(?:preview|download)$/.test(reqPath)
  ) {
    return true;
  }

  return false;
};

// API response-time telemetry & strict no-store cache headers on sensitive endpoints
app.use('/api/', (req, res, next) => {
  const startNs = process.hrtime.bigint();
  if (isSensitiveApiPath(req.path)) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    if (process.env.NODE_ENV !== 'test' && !process.env.NODE_TEST_CONTEXT && durationMs >= 400) {
      console.warn(`[Perf] Slow API ${req.method} ${req.originalUrl} -> ${res.statusCode} in ${durationMs.toFixed(1)}ms`);
    }
  });
  next();
});

// Keep generic 15-min API limiter off auth login/logout endpoints so per-device lockout, 409 slot checks & instant logout release stay authoritative
app.use('/api/', (req, res, next) => {
  const cleanPath = req.path.replace(/\/+$/, '');
  if (
    req.method === 'HEAD' ||
    cleanPath === '/admin/login' ||
    cleanPath === '/desk/login' ||
    cleanPath === '/admin/logout' ||
    cleanPath === '/desk/logout'
  ) {
    return next();
  }
  return generalLimiter(req, res, next);
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'AWS Student Builder Group AIMT Engine',
    version: '1.0.0'
  });
});

// Mount Routes
app.use('/api/admin', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/refreshment', refreshmentRoutes);
app.use('/api/desk', deskRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/achievements', achievementRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/rag', ragRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/reports', reportRoutes);

// 404 for unmatched API
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.originalUrl}' not found.`
  });
});

// Serve frontend if built
const clientDistPath = path.join(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.url.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use(errorHandler);

export { app };
export default app;