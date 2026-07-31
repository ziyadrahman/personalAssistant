const ApiError = require('../utils/apiError');

const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const errorMessages = error.details.map((detail) => detail.message);
    return next(ApiError.badRequest('Validation Error', errorMessages));
  }

  req.body = value;
  next();
};

module.exports = validate;
