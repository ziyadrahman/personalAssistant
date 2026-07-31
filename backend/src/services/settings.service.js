const Settings = require('../models/Settings.model');
const ApiError = require('../utils/apiError');

class SettingsService {
  static async getSettings(userId) {
    let settings = await Settings.findOne({ userId });
    if (!settings) {
      settings = await Settings.create({ userId });
    }
    return settings;
  }

  static async updateSettings(userId, updateData) {
    const settings = await Settings.findOneAndUpdate(
      { userId },
      updateData,
      { new: true, upsert: true, runValidators: true }
    );
    return settings;
  }
}

module.exports = SettingsService;
