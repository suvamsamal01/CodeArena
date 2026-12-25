'use strict';

const mongoose = require('mongoose');
const { env } = require('./env');

mongoose.set('strictQuery', true);

async function connectDB() {
  if (!env.mongoUri) {
    throw new Error(
      'MONGODB_URI is not set. Copy server/.env.example to server/.env and configure your MongoDB URI.'
    );
  }

  const conn = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 5000
  });

  console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[db] MongoDB disconnected');
  }
}

module.exports = { connectDB, disconnectDB };
