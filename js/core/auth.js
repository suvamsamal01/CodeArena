/**
 * CodeArena Frontend Auth Client
 * - Keeps users signed in across refreshes via localStorage (JWT + user profile).
 * - Fetches public Firebase config dynamically from backend `/api/auth/firebase-config`
 *   (no private credentials or hardcoded keys in frontend JavaScript).
 * - Supports both Email/Password AND Firebase Google Sign-In.
 * - Provides `requireAuth()` to protect Dashboard & coding workspace routes.
 */

import { resolveLink } from './config.js';

const TOKEN_KEY = 'codearena_auth_token';
const USER_KEY = 'codearena_auth_user';

const authListeners = new Set();

export function getAuthApiBase() {
  const { protocol, hostname, port } = window.location;
  if (port === '4173' || port === '4174' || port === '5500' || protocol === 'file:') {
    return `http://${hostname || '127.0.0.1'}:5000/api/auth`;
  }
  return '/api/auth';
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getToken() && getCurrentUser());
}

function setSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
  authListeners.forEach((fn) => fn(user));
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors
  }
  authListeners.forEach((fn) => fn(null));
}

export function onAuthChange(listener) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

/**
 * Protects authenticated routes (Dashboard, Practice, Playground).
 * Redirects signed-out users to Sign In with `?next=` so they return after login.
 */
export function requireAuth() {
  if (isAuthenticated()) return true;
  const nextUrl = encodeURIComponent(window.location.href);
  window.location.replace(`${resolveLink('pages/login.html')}?next=${nextUrl}`);
  return false;
}

export async function getFirebaseClientStatus() {
  const res = await fetch(`${getAuthApiBase()}/firebase-config`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Unable to check Firebase configuration.');
  return data;
}

let firebaseAuthInstance = null;

async function ensureFirebaseAuth() {
  if (firebaseAuthInstance) return firebaseAuthInstance;

  const status = await getFirebaseClientStatus();
  if (!status.clientConfigured || !status.config) {
    throw new Error(
      'Google Sign-In is not configured yet. Add FIREBASE_API_KEY, FIREBASE_AUTH_DOMAIN, and FIREBASE_PROJECT_ID to server/.env.'
    );
  }

  const [{ initializeApp, getApps }, authMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js')
  ]);

  const app = getApps().length ? getApps()[0] : initializeApp(status.config);
  const auth = authMod.getAuth(app);
  await authMod.setPersistence(auth, authMod.browserLocalPersistence);

  firebaseAuthInstance = { auth, authMod };
  return firebaseAuthInstance;
}

export async function signInWithGoogle() {
  try {
    const { auth, authMod } = await ensureFirebaseAuth();
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const cred = await authMod.signInWithPopup(auth, provider);
    const idToken = await cred.user.getIdToken();

    const res = await fetch(`${getAuthApiBase()}/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Google login failed (${res.status})`);
    }

    setSession(data.token, data.user);
    return data;
  } catch (err) {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      throw new Error('Google sign-in popup was closed before completing.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('Popup blocked by browser. Allow popups for this site and try again.');
    }
    if (code === 'auth/cancelled-popup-request') {
      throw new Error('Another sign-in popup is already open.');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('This domain is not authorized in Firebase Console → Authentication → Settings.');
    }
    throw new Error(err?.message || 'Google sign-in failed. Please try again.');
  }
}

export async function loginWithEmail({ email, password }) {
  const res = await fetch(`${getAuthApiBase()}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Invalid email or password.');
  setSession(data.token, data.user);
  return data;
}

export async function registerWithEmail({ name, handle, email, password }) {
  const res = await fetch(`${getAuthApiBase()}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, handle, email, password })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.details) && data.details[0]?.message ? ` (${data.details[0].message})` : '';
    throw new Error((data.message || 'Registration failed.') + detail);
  }
  setSession(data.token, data.user);
  return data;
}

export async function refreshMe() {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${getAuthApiBase()}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.status === 401) {
      clearSession();
      return null;
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.user) {
      setSession(token, data.user);
      return data.user;
    }
  } catch {
    // Keep cached session if backend is temporarily offline
  }
  return getCurrentUser();
}

export async function logout({ redirect = true } = {}) {
  const token = getToken();
  if (token) {
    fetch(`${getAuthApiBase()}/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }).catch(() => {});
  }
  if (firebaseAuthInstance) {
    try {
      await firebaseAuthInstance.authMod.signOut(firebaseAuthInstance.auth);
    } catch {
      // Ignore Firebase sign-out errors during cleanup
    }
  }
  clearSession();
  if (redirect) {
    window.location.href = resolveLink('index.html');
  }
}
