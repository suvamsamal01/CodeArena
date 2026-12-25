'use strict';

const app = require('./app');
const { env, getConfigStatus } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let server;

async function start() {
  const status = getConfigStatus();
  if (!status.mongoConfigured) {
    console.error('[startup] Missing MONGODB_URI. Copy server/.env.example to server/.env first.');
    process.exit(1);
  }
  if (!status.jwtConfigured) {
    console.error('[startup] Missing or weak JWT_SECRET (minimum 16 chars). Check server/.env.');
    process.exit(1);
  }
  if (!status.judge0Configured) {
    console.warn('[startup] Judge0 is not configured yet. Code execution endpoints will return 503 until JUDGE0_API_URL/KEY are set.');
  }

  await connectDB();

  server = app.listen(env.port, () => {
    console.log(`[server] CodeArena API + Frontend listening on http://127.0.0.1:${env.port}`);
    console.log(`[server] Health check: http://127.0.0.1:${env.port}/api/health`);
  });
}

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch((err) => {
  console.error('[startup] Failed to start server:', err.message);
  process.exit(1);
});
