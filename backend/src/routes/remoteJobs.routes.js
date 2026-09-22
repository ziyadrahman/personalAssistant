const express = require('express');
const router = express.Router();
const { getRemoteJobs } = require('../controllers/remoteJobs.controller');

router.get('/', getRemoteJobs);

module.exports = router;
