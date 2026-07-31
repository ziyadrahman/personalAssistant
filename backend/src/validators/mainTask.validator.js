const Joi = require('joi');

const createMainTaskSchema = Joi.object({
  projectId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Project ID is required',
    'string.length': 'Invalid Project ID format'
  }),
  name: Joi.string().trim().required().messages({
    'any.required': 'Main Task name is required'
  })
});

const updateMainTaskSchema = Joi.object({
  projectId: Joi.string().hex().length(24).optional(),
  name: Joi.string().trim().optional()
});

module.exports = {
  createMainTaskSchema,
  updateMainTaskSchema
};
