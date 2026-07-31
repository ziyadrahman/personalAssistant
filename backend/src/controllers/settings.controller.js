const SettingsService = require('../services/settings.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getSettings = asyncWrapper(async (req, res) => {
  const settings = await SettingsService.getSettings(req.user._id);
  return ApiResponse.success(res, settings, 'Settings retrieved successfully');
});

const updateSettings = asyncWrapper(async (req, res) => {
  const settings = await SettingsService.updateSettings(req.user._id, req.body);
  return ApiResponse.success(res, settings, 'Settings updated successfully');
});

module.exports = {
  getSettings,
  updateSettings
};
