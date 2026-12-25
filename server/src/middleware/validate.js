'use strict';

const { validationResult } = require('express-validator');
const { ApiError } = require('./errorHandler');

function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg
    }));
    return next(new ApiError(400, 'Request validation failed', details));
  }
  return next();
}

module.exports = { validateRequest };
