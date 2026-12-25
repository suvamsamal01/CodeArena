'use strict';

const admin = require('firebase-admin');
const { env, getConfigStatus } = require('./env');

let initialized = false;

function getFirebaseAdmin() {
  if (initialized) return admin;

  const { firebaseAdminConfigured } = getConfigStatus();
  if (!firebaseAdminConfigured) {
    throw new Error(
      'Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in server/.env.'
    );
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebase.projectId,
        clientEmail: env.firebase.clientEmail,
        privateKey: env.firebase.privateKey
      })
    });
  }

  initialized = true;
  return admin;
}

module.exports = { getFirebaseAdmin };
