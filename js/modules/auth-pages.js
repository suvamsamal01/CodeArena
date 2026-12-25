/**
 * Shared controller for Sign In (`pages/login.html`) and Sign Up (`pages/signup.html`).
 * Handles both Email/Password auth and Firebase Google Sign-In cleanly.
 */

import {
  isAuthenticated,
  loginWithEmail,
  registerWithEmail,
  signInWithGoogle,
  getFirebaseClientStatus
} from '../core/auth.js';
import { resolveLink } from '../core/config.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { showToast } from '../components/toast.js';

function getSafeNextUrl() {
  const raw = new URLSearchParams(window.location.search).get('next');
  if (raw) {
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.origin === window.location.origin) {
        return parsed.href;
      }
    } catch {
      // Fallback to dashboard
    }
  }
  return resolveLink('pages/dashboard.html');
}

function showAuthError(el, message) {
  if (!el) return;
  el.textContent = message;
  el.hidden = !message;
}

async function initAuthPage() {
  initModalSystem();
  const page = document.body.dataset.page; // 'login' | 'signup'
  await Promise.all([renderNavbar(page), renderFooter()]);

  if (isAuthenticated()) {
    window.location.replace(getSafeNextUrl());
    return;
  }

  const googleBtn = document.getElementById('google-signin-btn');
  const errorBox = document.getElementById('auth-error');
  const statusHint = document.getElementById('firebase-status-hint');
  const form = document.getElementById('auth-form');
  const submitBtn = document.getElementById('auth-submit-btn');

  // Check backend Firebase readiness
  if (statusHint) {
    getFirebaseClientStatus()
      .then((status) => {
        if (status.configured) {
          statusHint.textContent = '';
          statusHint.hidden = true;
        } else {
          statusHint.textContent =
            'To enable Google Sign-In, set the Firebase variables in server/.env and start the Node.js backend.';
          statusHint.hidden = false;
        }
      })
      .catch(() => {
        statusHint.textContent = 'Start the CodeArena backend on port 5000 to sign in.';
        statusHint.hidden = false;
      });
  }

  googleBtn?.addEventListener('click', async () => {
    showAuthError(errorBox, '');
    const originalText = googleBtn.querySelector('span')?.textContent || 'Continue with Google';
    googleBtn.disabled = true;
    if (googleBtn.querySelector('span')) {
      googleBtn.querySelector('span').textContent = 'Connecting to Google...';
    }

    try {
      const data = await signInWithGoogle();
      showToast(data.isNewUser ? 'Welcome to CodeArena! Account created.' : 'Signed in with Google.', 'success');
      window.location.replace(getSafeNextUrl());
    } catch (err) {
      showAuthError(errorBox, err.message);
    } finally {
      googleBtn.disabled = false;
      if (googleBtn.querySelector('span')) {
        googleBtn.querySelector('span').textContent = originalText;
      }
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showAuthError(errorBox, '');
    const defaultLabel = submitBtn?.textContent || 'Continue';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Please wait...';
    }

    try {
      if (page === 'signup') {
        const name = document.getElementById('auth-name')?.value.trim();
        const handle = document.getElementById('auth-handle')?.value.trim();
        const email = document.getElementById('auth-email')?.value.trim();
        const password = document.getElementById('auth-password')?.value;
        await registerWithEmail({ name, handle, email, password });
        showToast('Account created successfully!', 'success');
      } else {
        const email = document.getElementById('auth-email')?.value.trim();
        const password = document.getElementById('auth-password')?.value;
        await loginWithEmail({ email, password });
        showToast('Signed in successfully!', 'success');
      }
      window.location.replace(getSafeNextUrl());
    } catch (err) {
      showAuthError(errorBox, err.message);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultLabel;
      }
    }
  });
}

initAuthPage();
