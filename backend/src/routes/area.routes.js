const express = require('express');
const router = express.Router();
const { getAreas, getAreaById, createArea, updateArea, deleteArea } = require('../controllers/area.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createAreaSchema, updateAreaSchema } = require('../validators/area.validator');

router.use(protect);

router.route('/')
  .get(getAreas)
  .post(validate(createAreaSchema), createArea);

router.route('/:id')
  .get(getAreaById)
  .patch(validate(updateAreaSchema), updateArea)
  .delete(deleteArea);

module.exports = router;
