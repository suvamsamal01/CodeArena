'use strict';

const { getConfigStatus, env } = require('../config/env');
const { callGroqAPI, SUPPORTED_AI_LANGUAGES, SUPPORTED_MODES } = require('../services/groqService');
const { asyncHandler } = require('../middleware/errorHandler');

const getStatus = asyncHandler(async (_req, res) => {
  const status = getConfigStatus();
  res.json({
    success: true,
    provider: 'Groq',
    configured: status.groqConfigured,
    model: env.groq.model,
    modes: SUPPORTED_MODES,
    languages: SUPPORTED_AI_LANGUAGES
  });
});

const handleMode = (forcedMode = null) =>
  asyncHandler(async (req, res) => {
    const {
      mode,
      language = 'javascript',
      code = '',
      message = '',
      problemContext = '',
      errorOutput = '',
      history = []
    } = req.body;

    const result = await callGroqAPI({
      mode: forcedMode || mode || 'chat',
      language,
      code,
      message,
      problemContext,
      errorOutput,
      history
    });

    res.json({
      success: true,
      ...result
    });
  });

module.exports = {
  getStatus,
  chat: handleMode('chat'),
  explain: handleMode('explain'),
  debug: handleMode('debug'),
  hint: handleMode('hint'),
  optimize: handleMode('optimize'),
  review: handleMode('review')
};
