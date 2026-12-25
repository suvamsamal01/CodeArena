'use strict';

/**
 * Seeds MongoDB from the existing `data/problems/*.json` files and optionally
 * creates the initial admin user configured in `server/.env`.
 * Safe to run multiple times (uses upserts).
 */

const fs = require('fs');
const path = require('path');
const { connectDB, disconnectDB } = require('../config/db');
const { env } = require('../config/env');
const User = require('../models/User');
const Problem = require('../models/Problem');

const PROBLEMS_DIR = path.resolve(__dirname, '../../../data/problems');

async function seedProblems() {
  const indexPath = path.join(PROBLEMS_DIR, 'index.json');
  const files = JSON.parse(fs.readFileSync(indexPath, 'utf8'));

  for (const filename of files) {
    const raw = JSON.parse(fs.readFileSync(path.join(PROBLEMS_DIR, filename), 'utf8'));
    const doc = {
      code: raw.id,
      slug: raw.slug,
      title: raw.title,
      difficulty: raw.difficulty,
      points: raw.difficulty === 'Hard' ? 300 : raw.difficulty === 'Medium' ? 200 : 100,
      topics: raw.topics || [],
      targetTime: raw.targetTime || 'O(n)',
      description: raw.description,
      examples: raw.examples || [],
      constraints: raw.constraints || [],
      hint: raw.hint || '',
      starterCode: {
        javascript: raw.sandbox?.starterCode || '',
        python: '',
        cpp: '',
        java: ''
      },
      isPublished: true
    };

    await Problem.findOneAndUpdate({ code: doc.code }, { $set: doc }, { upsert: true, new: true });
    console.log(`[seed] Upserted problem: ${doc.code} ${doc.title}`);
  }
}

async function seedAdmin() {
  if (!env.seedAdmin.password || env.seedAdmin.password.length < 8) {
    console.log('[seed] Skipping admin seed (set SEED_ADMIN_PASSWORD in server/.env to create one).');
    return;
  }

  const existing = await User.findOne({ email: env.seedAdmin.email.toLowerCase() });
  if (existing) {
    console.log(`[seed] Admin already exists: ${existing.email}`);
    return;
  }

  const passwordHash = await User.hashPassword(env.seedAdmin.password);
  await User.create({
    name: 'CodeArena Admin',
    handle: env.seedAdmin.handle,
    email: env.seedAdmin.email,
    passwordHash,
    role: 'admin'
  });
  console.log(`[seed] Created admin account: ${env.seedAdmin.email}`);
}

async function run() {
  await connectDB();
  await seedProblems();
  await seedAdmin();
  await disconnectDB();
  console.log('[seed] Done.');
}

run().catch(async (err) => {
  console.error('[seed] Failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
