const express = require('express');
const router = express.Router();
const { getMainTasks, getMainTaskById, createMainTask, updateMainTask, deleteMainTask } = require('../controllers/mainTask.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createMainTaskSchema, updateMainTaskSchema } = require('../validators/mainTask.validator');

router.use(protect);

router.route('/')
  .get(getMainTasks)
  .post(validate(createMainTaskSchema), createMainTask);

router.route('/:id')
  .get(getMainTaskById)
  .patch(validate(updateMainTaskSchema), updateMainTask)
  .delete(deleteMainTask);

module.exports = router;
