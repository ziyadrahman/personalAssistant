const express = require('express');
const router = express.Router();
const { getWorkSessions, createWorkSession, updateWorkSession, deleteWorkSession } = require('../controllers/workSession.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createWorkSessionSchema, updateWorkSessionSchema } = require('../validators/workSession.validator');

router.use(protect);

router.route('/')
  .get(getWorkSessions)
  .post(validate(createWorkSessionSchema), createWorkSession);

router.route('/:id')
  .patch(validate(updateWorkSessionSchema), updateWorkSession)
  .delete(deleteWorkSession);

module.exports = router;
