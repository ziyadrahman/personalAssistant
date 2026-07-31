const DailyPlanService = require('../services/dailyPlan.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getDailyPlans = asyncWrapper(async (req, res) => {
  const dailyPlans = await DailyPlanService.getDailyPlans(req.user._id, req.query);
  return ApiResponse.success(res, dailyPlans, 'Daily plans retrieved successfully');
});

const getDailyPlanByDate = asyncWrapper(async (req, res) => {
  const dailyPlan = await DailyPlanService.getDailyPlanByDate(req.user._id, req.params.date);
  return ApiResponse.success(res, dailyPlan, 'Daily plan retrieved successfully');
});

const saveDailyPlan = asyncWrapper(async (req, res) => {
  const dailyPlan = await DailyPlanService.saveDailyPlan(req.user._id, req.body);
  return ApiResponse.created(res, dailyPlan, 'Daily plan saved successfully');
});

const updateDailyPlan = asyncWrapper(async (req, res) => {
  const dailyPlan = await DailyPlanService.updateDailyPlan(req.user._id, req.params.date, req.body);
  return ApiResponse.success(res, dailyPlan, 'Daily plan updated successfully');
});

module.exports = {
  getDailyPlans,
  getDailyPlanByDate,
  saveDailyPlan,
  updateDailyPlan
};
