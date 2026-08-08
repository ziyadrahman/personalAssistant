const express = require('express');
const router = express.Router();
const { getDailyAdvisor } = require('../controllers/ai.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/daily-advisor', getDailyAdvisor);

module.exports = router;
