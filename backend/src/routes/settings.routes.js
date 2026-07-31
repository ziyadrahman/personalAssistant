const express = require('express');
const router = express.Router();
const { getSettings, updateSettings } = require('../controllers/settings.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { updateSettingsSchema } = require('../validators/settings.validator');

router.use(protect);

router.route('/')
  .get(getSettings)
  .patch(validate(updateSettingsSchema), updateSettings);

module.exports = router;
