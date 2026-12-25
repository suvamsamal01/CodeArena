'use strict';

const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseOrigins = (raw) =>
  String(raw || 'http://127.0.0.1:4173,http://localhost:4173,http://127.0.0.1:5000,http://localhost:5000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 200,
  judge0: {
    apiUrl: (process.env.JUDGE0_API_URL || 'http://127.0.0.1:2358').replace(/\/+$/, ''),
    cpuTimeLimit: Number(process.env.JUDGE0_CPU_TIME_LIMIT) || 2.0,
    memoryLimitKb: Number(process.env.JUDGE0_MEMORY_LIMIT_KB) || 128000,
    timeoutMs: Number(process.env.JUDGE0_TIMEOUT_MS) || 15000
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
    apiUrl: (process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
    model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
    timeoutMs: Number(process.env.GROQ_TIMEOUT_MS) || 30000
  },
  firebase: {
    // Public client config returned by GET /api/auth/firebase-config
    apiKey: process.env.FIREBASE_API_KEY || '',
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.FIREBASE_APP_ID || '',
    // Private Admin SDK credentials — NEVER expose to frontend
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    callbackUrl: process.env.GITHUB_CALLBACK_URL || 'http://127.0.0.1:5000/api/github/callback'
  },
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL || 'admin@codearena.local',
    password: process.env.SEED_ADMIN_PASSWORD || '',
    handle: process.env.SEED_ADMIN_HANDLE || 'codearena_admin'
  }
};

function getConfigStatus() {
  return {
    mongoConfigured: Boolean(env.mongoUri),
    jwtConfigured: Boolean(env.jwtSecret && env.jwtSecret.length >= 16),
    judge0Configured: Boolean(env.judge0.apiUrl),
    groqConfigured: Boolean(env.groq.apiKey),
    firebaseClientConfigured: Boolean(env.firebase.apiKey && env.firebase.authDomain && env.firebase.projectId),
    firebaseAdminConfigured: Boolean(env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey),
    githubConfigured: Boolean(env.github.clientId && env.github.clientSecret),
    aiProvider: 'Groq'
  };
}

module.exports = { env, getConfigStatus };
