const MainTaskService = require('../services/mainTask.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getMainTasks = asyncWrapper(async (req, res) => {
  const mainTasks = await MainTaskService.getMainTasks(req.user._id, req.query);
  return ApiResponse.success(res, mainTasks, 'Main tasks retrieved successfully');
});

const getMainTaskById = asyncWrapper(async (req, res) => {
  const mainTask = await MainTaskService.getMainTaskById(req.user._id, req.params.id);
  return ApiResponse.success(res, mainTask, 'Main task retrieved successfully');
});

const createMainTask = asyncWrapper(async (req, res) => {
  const mainTask = await MainTaskService.createMainTask(req.user._id, req.body);
  return ApiResponse.created(res, mainTask, 'Main task created successfully');
});

const updateMainTask = asyncWrapper(async (req, res) => {
  const mainTask = await MainTaskService.updateMainTask(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, mainTask, 'Main task updated successfully');
});

const deleteMainTask = asyncWrapper(async (req, res) => {
  await MainTaskService.deleteMainTask(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Main task deleted successfully');
});

module.exports = {
  getMainTasks,
  getMainTaskById,
  createMainTask,
  updateMainTask,
  deleteMainTask
};
