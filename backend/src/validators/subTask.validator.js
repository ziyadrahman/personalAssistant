const Joi = require('joi');
const { PRIORITIES, STATUSES, ENERGIES } = require('../constants');

const checklistItemSchema = Joi.object({
  _id: Joi.string().optional(),
  text: Joi.string().required(),
  done: Joi.boolean().default(false)
});

const createSubTaskSchema = Joi.object({
  mainTaskId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Main Task ID is required'
  }),
  title: Joi.string().trim().required().messages({
    'any.required': 'Subtask title is required'
  }),
  description: Joi.string().allow('').optional(),
  estimateMin: Joi.number().min(0).optional(),
  priority: Joi.string().valid(...Object.values(PRIORITIES)).optional(),
  status: Joi.string().valid(...Object.values(STATUSES)).optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  deadline: Joi.date().allow(null).optional(),
  energy: Joi.string().valid(...Object.values(ENERGIES)).optional(),
  context: Joi.string().optional(),
  nextAction: Joi.string().allow('').optional(),
  checklist: Joi.array().items(checklistItemSchema).optional(),
  plannedToday: Joi.boolean().optional(),
  plannedTomorrow: Joi.boolean().optional(),
  order: Joi.number().optional(),
  tomorrowOrder: Joi.number().optional(),
  workedMs: Joi.number().min(0).optional()
});

const updateSubTaskSchema = Joi.object({
  mainTaskId: Joi.string().hex().length(24).optional(),
  title: Joi.string().trim().optional(),
  description: Joi.string().allow('').optional(),
  estimateMin: Joi.number().min(0).optional(),
  priority: Joi.string().valid(...Object.values(PRIORITIES)).optional(),
  status: Joi.string().valid(...Object.values(STATUSES)).optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  deadline: Joi.date().allow(null).optional(),
  energy: Joi.string().valid(...Object.values(ENERGIES)).optional(),
  context: Joi.string().optional(),
  nextAction: Joi.string().allow('').optional(),
  checklist: Joi.array().items(checklistItemSchema).optional(),
  plannedToday: Joi.boolean().optional(),
  plannedTomorrow: Joi.boolean().optional(),
  order: Joi.number().optional(),
  tomorrowOrder: Joi.number().optional(),
  workedMs: Joi.number().min(0).optional()
});

module.exports = {
  createSubTaskSchema,
  updateSubTaskSchema
};
