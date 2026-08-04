const TimerService = require('../services/timer.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const recordTimerEvent = asyncWrapper(async (req, res) => {
  const result = await TimerService.recordEvent(req.user._id, req.body);
  return ApiResponse.success(res, result, 'Timer event recorded successfully');
});

const getTimerEvents = asyncWrapper(async (req, res) => {
  const events = await TimerService.getEvents(req.user._id, req.query.subtaskId);
  return ApiResponse.success(res, events, 'Timer events retrieved successfully');
});

module.exports = {
  recordTimerEvent,
  getTimerEvents
};
