const Joi = require('joi');

const createProjectSchema = Joi.object({
  areaId: Joi.string().hex().length(24).required().messages({
    'any.required': 'Area ID is required',
    'string.length': 'Invalid Area ID format'
  }),
  name: Joi.string().trim().required().messages({
    'any.required': 'Project name is required'
  })
});

const updateProjectSchema = Joi.object({
  areaId: Joi.string().hex().length(24).optional(),
  name: Joi.string().trim().optional()
});

module.exports = {
  createProjectSchema,
  updateProjectSchema
};
