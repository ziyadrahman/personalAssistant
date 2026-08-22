const Joi = require('joi');

const createWorkSessionSchema = Joi.object({
  subtaskId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Subtask ID is required'
  }),
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required().messages({
    'string.pattern.base': 'Date must be YYYY-MM-DD'
  }),
  areaName: Joi.string().allow('').optional(),
  projectName: Joi.string().allow('').optional(),
  mainTaskName: Joi.string().allow('').optional(),
  subtaskName: Joi.string().required().messages({
    'any.required': 'Subtask name is required'
  }),
  estimateMin: Joi.number().min(0).optional(),
  actualMin: Joi.number().min(0).required().messages({
    'any.required': 'Actual minutes is required'
  }),
  startedAt: Joi.date().required(),
  finishedAt: Joi.date().required(),
  notes: Joi.string().allow('').optional()
});

const updateWorkSessionSchema = Joi.object({
  date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  areaName: Joi.string().allow('').optional(),
  projectName: Joi.string().allow('').optional(),
  mainTaskName: Joi.string().allow('').optional(),
  subtaskName: Joi.string().optional(),
  estimateMin: Joi.number().min(0).optional(),
  actualMin: Joi.number().min(0).optional(),
  startedAt: Joi.date().optional(),
  finishedAt: Joi.date().optional(),
  status: Joi.string().valid('Completed', 'Paused', 'Skipped', 'In Progress').optional(),
  notes: Joi.string().allow('').optional()
});

module.exports = {
  createWorkSessionSchema,
  updateWorkSessionSchema
};
