const express = require('express');
const router = express.Router();
const pushController = require('../controllers/push.controller');

router.get('/vapid-public-key', pushController.getVapidPublicKey);
router.post('/subscribe', pushController.subscribe);
router.post('/send-test', pushController.sendTestNotification);

module.exports = router;
