'use strict';

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const { ApiError, asyncHandler } = require('./errorHandler');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Provide a Bearer token.');
  }
  if (!env.jwtSecret) {
    throw new ApiError(500, 'Server JWT_SECRET is not configured.');
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account not found or deactivated.');
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token || !env.jwtSecret) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) req.user = user;
  } catch {
    // Ignore invalid optional tokens
  }
  next();
});

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Forbidden: insufficient role permissions.'));
    }
    return next();
  };
}

function signToken(user) {
  if (!env.jwtSecret) {
    throw new ApiError(500, 'Server JWT_SECRET is not configured.');
  }
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}

module.exports = { authenticate, optionalAuth, authorize, signToken };
