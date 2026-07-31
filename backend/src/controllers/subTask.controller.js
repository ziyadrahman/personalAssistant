const SubTaskService = require('../services/subTask.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getSubTasks = asyncWrapper(async (req, res) => {
  const subTasks = await SubTaskService.getSubTasks(req.user._id, req.query);
  return ApiResponse.success(res, subTasks, 'Subtasks retrieved successfully');
});

const getSubTaskById = asyncWrapper(async (req, res) => {
  const subTask = await SubTaskService.getSubTaskById(req.user._id, req.params.id);
  return ApiResponse.success(res, subTask, 'Subtask retrieved successfully');
});

const createSubTask = asyncWrapper(async (req, res) => {
  const subTask = await SubTaskService.createSubTask(req.user._id, req.body);
  return ApiResponse.created(res, subTask, 'Subtask created successfully');
});

const updateSubTask = asyncWrapper(async (req, res) => {
  const subTask = await SubTaskService.updateSubTask(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, subTask, 'Subtask updated successfully');
});

const deleteSubTask = asyncWrapper(async (req, res) => {
  await SubTaskService.deleteSubTask(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Subtask deleted successfully');
});

module.exports = {
  getSubTasks,
  getSubTaskById,
  createSubTask,
  updateSubTask,
  deleteSubTask
};
