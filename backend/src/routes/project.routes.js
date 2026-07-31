const express = require('express');
const router = express.Router();
const { getProjects, getProjectById, createProject, updateProject, deleteProject } = require('../controllers/project.controller');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { createProjectSchema, updateProjectSchema } = require('../validators/project.validator');

router.use(protect);

router.route('/')
  .get(getProjects)
  .post(validate(createProjectSchema), createProject);

router.route('/:id')
  .get(getProjectById)
  .patch(validate(updateProjectSchema), updateProject)
  .delete(deleteProject);

module.exports = router;
