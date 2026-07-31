const Joi = require('joi');

const updateSettingsSchema = Joi.object({
  userName: Joi.string().trim().optional(),
  dayStartMin: Joi.number().min(0).max(1439).optional(),
  availableHours: Joi.number().min(0).max(24).optional(),
  tomorrowDayStartMin: Joi.number().min(0).max(1439).optional(),
  tomorrowAvailableHours: Joi.number().min(0).max(24).optional(),
  autoStartNext: Joi.boolean().optional(),
  breakEveryMin: Joi.number().min(1).optional(),
  breakLengthMin: Joi.number().min(1).optional(),
  soundOnFinish: Joi.boolean().optional()
});

module.exports = {
  updateSettingsSchema
};
