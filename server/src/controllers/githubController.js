'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const { env, getConfigStatus } = require('../config/env');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

// Short-lived in-memory CSRF state -> userId map (10 min TTL)
const oauthStates = new Map();

function pruneStates() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of oauthStates.entries()) {
    if (v.createdAt < cutoff) oauthStates.delete(k);
  }
}

const getStatus = asyncHandler(async (req, res) => {
  const { githubConfigured } = getConfigStatus();
  const user = await User.findById(req.user._id).select('github.id github.username github.avatarUrl github.connectedAt');
  res.json({
    success: true,
    configured: githubConfigured,
    connected: Boolean(user?.github?.id),
    github: user?.github?.id
      ? {
          username: user.github.username,
          avatarUrl: user.github.avatarUrl,
          connectedAt: user.github.connectedAt
        }
      : null
  });
});

const getConnectUrl = asyncHandler(async (req, res) => {
  const { githubConfigured } = getConfigStatus();
  if (!githubConfigured) {
    throw new ApiError(
      503,
      'GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in server/.env.'
    );
  }

  pruneStates();
  const state = crypto.randomBytes(16).toString('hex');
  oauthStates.set(state, { userId: req.user._id.toString(), createdAt: Date.now() });

  const params = new URLSearchParams({
    client_id: env.github.clientId,
    redirect_uri: env.github.callbackUrl,
    scope: 'read:user repo',
    state
  });

  res.json({
    success: true,
    url: `https://github.com/login/oauth/authorize?${params.toString()}`
  });
});

const handleCallback = asyncHandler(async (req, res) => {
  const { code, state } = req.query;
  const entry = state ? oauthStates.get(String(state)) : null;
  if (!code || !entry) {
    return res.redirect('/pages/interview.html?github=error');
  }
  oauthStates.delete(String(state));

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: env.github.clientId,
      client_secret: env.github.clientSecret,
      code: String(code),
      redirect_uri: env.github.callbackUrl
    })
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenData.access_token) {
    return res.redirect('/pages/interview.html?github=error');
  }

  const profileRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'CodeArena'
    }
  });
  const ghUser = await profileRes.json().catch(() => ({}));
  if (!profileRes.ok || !ghUser.id) {
    return res.redirect('/pages/interview.html?github=error');
  }

  await User.findByIdAndUpdate(entry.userId, {
    github: {
      id: String(ghUser.id),
      username: ghUser.login,
      avatarUrl: ghUser.avatar_url || '',
      accessToken: tokenData.access_token,
      connectedAt: new Date()
    }
  });

  return res.redirect('/pages/interview.html?github=connected');
});

const listRepos = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+github.accessToken github.id github.username');
  if (!user?.github?.accessToken) {
    throw new ApiError(400, 'GitHub account is not connected.');
  }

  const ghRes = await fetch('https://api.github.com/user/repos?sort=updated&per_page=20', {
    headers: {
      Authorization: `Bearer ${user.github.accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'CodeArena'
    }
  });
  if (!ghRes.ok) {
    throw new ApiError(502, `GitHub API error (${ghRes.status}). Reconnect your GitHub account.`);
  }

  const raw = await ghRes.json();
  const repos = (Array.isArray(raw) ? raw : []).map((r) => ({
    id: r.id,
    name: r.name,
    fullName: r.full_name,
    url: r.html_url,
    description: r.description || '',
    language: r.language || '—',
    stars: r.stargazers_count || 0,
    isPrivate: Boolean(r.private),
    updatedAt: r.updated_at
  }));

  res.json({ success: true, repos });
});

const disconnect = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    github: { id: null, username: null, avatarUrl: '', accessToken: null, connectedAt: null }
  });
  res.json({ success: true, message: 'GitHub disconnected' });
});

module.exports = { getStatus, getConnectUrl, handleCallback, listRepos, disconnect };
