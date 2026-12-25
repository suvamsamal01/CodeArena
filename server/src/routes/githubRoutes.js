'use strict';

const express = require('express');
const { getStatus, getConnectUrl, handleCallback, listRepos, disconnect } = require('../controllers/githubController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/callback', handleCallback);
router.get('/status', authenticate, getStatus);
router.get('/connect', authenticate, getConnectUrl);
router.get('/repos', authenticate, listRepos);
router.post('/disconnect', authenticate, disconnect);

module.exports = router;
