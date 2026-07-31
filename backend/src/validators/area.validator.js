const Joi = require('joi');

const createAreaSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    'any.required': 'Area name is required'
  }),
  color: Joi.string().trim().optional()
});

const updateAreaSchema = Joi.object({
  name: Joi.string().trim().optional(),
  color: Joi.string().trim().optional()
});

module.exports = {
  createAreaSchema,
  updateAreaSchema
};
