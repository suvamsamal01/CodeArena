'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { env, getConfigStatus } = require('./config/env');
const { SUPPORTED_LANGUAGES } = require('./config/judge0');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const problemRoutes = require('./routes/problemRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const contestRoutes = require('./routes/contestRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const aiRoutes = require('./routes/aiRoutes');
const engagementRoutes = require('./routes/engagementRoutes');
const githubRoutes = require('./routes/githubRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const learningRoutes = require('./routes/learningRoutes');
const communityRoutes = require('./routes/communityRoutes');

const app = express();

// Security headers (CSP disabled so CDN fonts / Monaco / Firebase load cleanly;
// allow-popups lets Firebase Google Sign-In popup communicate back to the opener)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }
  })
);

// Strict CORS configuration
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true
  })
);

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));
app.use(morgan(env.isProd ? 'combined' : 'dev'));
app.use('/api', apiLimiter);

// Health & config status endpoint (never exposes secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CodeArena API',
    status: 'ok',
    timestamp: new Date().toISOString(),
    config: getConfigStatus(),
    languages: Object.values(SUPPORTED_LANGUAGES)
  });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/problems', problemRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/contests', contestRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/engagement', engagementRoutes);
app.use('/api/github', githubRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/community', communityRoutes);
app.use('/api', analyticsRoutes);

// Serve existing CodeArena frontend directly from root when running the backend
const frontendRoot = path.resolve(__dirname, '../..');
app.use(express.static(frontendRoot));

// Unknown API routes -> 404 JSON
app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
