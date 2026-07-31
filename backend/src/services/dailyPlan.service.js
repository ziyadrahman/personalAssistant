const DailyPlan = require('../models/DailyPlan.model');
const ApiError = require('../utils/apiError');

class DailyPlanService {
  static async getDailyPlans(userId, query = {}) {
    const filter = { userId };
    if (query.date) filter.date = query.date;

    return await DailyPlan.find(filter)
      .populate('plannedSubtaskIds')
      .sort({ date: -1 });
  }

  static async getDailyPlanByDate(userId, date) {
    const dailyPlan = await DailyPlan.findOne({ userId, date }).populate('plannedSubtaskIds');
    if (!dailyPlan) {
      throw ApiError.notFound(`No daily plan found for date ${date}`);
    }
    return dailyPlan;
  }

  static async saveDailyPlan(userId, planData) {
    const { date } = planData;
    const dailyPlan = await DailyPlan.findOneAndUpdate(
      { userId, date },
      { ...planData, userId },
      { new: true, upsert: true, runValidators: true }
    ).populate('plannedSubtaskIds');

    return dailyPlan;
  }

  static async updateDailyPlan(userId, date, updateData) {
    const dailyPlan = await DailyPlan.findOneAndUpdate(
      { userId, date },
      updateData,
      { new: true, runValidators: true }
    ).populate('plannedSubtaskIds');

    if (!dailyPlan) {
      throw ApiError.notFound(`No daily plan found for date ${date}`);
    }

    return dailyPlan;
  }
}

module.exports = DailyPlanService;
