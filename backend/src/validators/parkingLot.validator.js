const Joi = require('joi');
const { PARKING_STATUSES } = require('../constants');

const createParkingItemSchema = Joi.object({
  title: Joi.string().trim().required().messages({
    'any.required': 'Title is required'
  }),
  note: Joi.string().allow('').optional(),
  status: Joi.string().valid(...Object.values(PARKING_STATUSES)).optional()
});

const updateParkingItemSchema = Joi.object({
  title: Joi.string().trim().optional(),
  note: Joi.string().allow('').optional(),
  status: Joi.string().valid(...Object.values(PARKING_STATUSES)).optional(),
  convertedToSubtaskId: Joi.string().hex().length(24).allow(null).optional()
});

module.exports = {
  createParkingItemSchema,
  updateParkingItemSchema
};
