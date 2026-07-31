const express = require('express');
const router = express.Router();
const { getSubTasks, getSubTaskById, createSubTask, updateSubTask, deleteSubTask } = require('../controllers/subTask.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createSubTaskSchema, updateSubTaskSchema } = require('../validators/subTask.validator');

router.use(protect);

router.route('/')
  .get(getSubTasks)
  .post(validate(createSubTaskSchema), createSubTask);

router.route('/:id')
  .get(getSubTaskById)
  .patch(validate(updateSubTaskSchema), updateSubTask)
  .delete(deleteSubTask);

module.exports = router;
