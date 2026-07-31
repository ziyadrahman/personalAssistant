const Joi = require('joi');

const saveDailyPlanSchema = Joi.object({
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
    'string.pattern.base': 'Date must be formatted as YYYY-MM-DD',
    'any.required': 'Date is required'
  }),
  plannedSubtaskIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  actualStartMin: Joi.number().allow(null).optional(),
  availableHours: Joi.number().min(0).optional(),
  dayStartMin: Joi.number().min(0).optional(),
  isSaved: Joi.boolean().optional()
});

const updateDailyPlanSchema = Joi.object({
  plannedSubtaskIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  actualStartMin: Joi.number().allow(null).optional(),
  availableHours: Joi.number().min(0).optional(),
  dayStartMin: Joi.number().min(0).optional(),
  isSaved: Joi.boolean().optional()
});

module.exports = {
  saveDailyPlanSchema,
  updateDailyPlanSchema
};
