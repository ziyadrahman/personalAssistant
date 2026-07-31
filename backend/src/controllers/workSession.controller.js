const WorkSessionService = require('../services/workSession.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getWorkSessions = asyncWrapper(async (req, res) => {
  const sessions = await WorkSessionService.getWorkSessions(req.user._id, req.query);
  return ApiResponse.success(res, sessions, 'Work sessions retrieved successfully');
});

const createWorkSession = asyncWrapper(async (req, res) => {
  const session = await WorkSessionService.createWorkSession(req.user._id, req.body);
  return ApiResponse.created(res, session, 'Work session recorded successfully');
});

const updateWorkSession = asyncWrapper(async (req, res) => {
  const session = await WorkSessionService.updateWorkSession(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, session, 'Work session updated successfully');
});

const deleteWorkSession = asyncWrapper(async (req, res) => {
  await WorkSessionService.deleteWorkSession(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Work session deleted successfully');
});

module.exports = {
  getWorkSessions,
  createWorkSession,
  updateWorkSession,
  deleteWorkSession
};
