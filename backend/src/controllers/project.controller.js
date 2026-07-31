const ProjectService = require('../services/project.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getProjects = asyncWrapper(async (req, res) => {
  const projects = await ProjectService.getProjects(req.user._id, req.query);
  return ApiResponse.success(res, projects, 'Projects retrieved successfully');
});

const getProjectById = asyncWrapper(async (req, res) => {
  const project = await ProjectService.getProjectById(req.user._id, req.params.id);
  return ApiResponse.success(res, project, 'Project retrieved successfully');
});

const createProject = asyncWrapper(async (req, res) => {
  const project = await ProjectService.createProject(req.user._id, req.body);
  return ApiResponse.created(res, project, 'Project created successfully');
});

const updateProject = asyncWrapper(async (req, res) => {
  const project = await ProjectService.updateProject(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, project, 'Project updated successfully');
});

const deleteProject = asyncWrapper(async (req, res) => {
  await ProjectService.deleteProject(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Project deleted successfully');
});

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject
};
