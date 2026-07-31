const express = require('express');
const router = express.Router();
const { getDailyPlans, getDailyPlanByDate, saveDailyPlan, updateDailyPlan } = require('../controllers/dailyPlan.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { saveDailyPlanSchema, updateDailyPlanSchema } = require('../validators/dailyPlan.validator');

router.use(protect);

router.route('/')
  .get(getDailyPlans)
  .post(validate(saveDailyPlanSchema), saveDailyPlan);

router.route('/:date')
  .get(getDailyPlanByDate)
  .patch(validate(updateDailyPlanSchema), updateDailyPlan);

module.exports = router;
