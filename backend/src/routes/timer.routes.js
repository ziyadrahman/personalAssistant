const express = require('express');
const router = express.Router();
const timerController = require('../controllers/timer.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/event', timerController.recordTimerEvent);
router.get('/events', timerController.getTimerEvents);

module.exports = router;
