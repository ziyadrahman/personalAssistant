const mongoose = require('mongoose');
const WorkSession = require('../models/WorkSession.model');
const ApiError = require('../utils/apiError');

class WorkSessionService {
  static async getWorkSessions(userId, query = {}) {
    const filter = { userId };
    if (query.date) filter.date = query.date;
    if (query.subtaskId) filter.subtaskId = query.subtaskId;

    return await WorkSession.find(filter).sort({ finishedAt: -1 });
  }

  static async createWorkSession(userId, sessionData) {
    return await WorkSession.create({ ...sessionData, userId });
  }

  static async updateWorkSession(userId, sessionId, updateData) {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      throw ApiError.notFound('Work session not found');
    }
    const session = await WorkSession.findOneAndUpdate(
      { _id: sessionId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!session) {
      throw ApiError.notFound('Work session not found');
    }
    return session;
  }

  static async deleteWorkSession(userId, sessionId) {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      throw ApiError.notFound('Work session not found');
    }
    const session = await WorkSession.findOne({ _id: sessionId, userId });
    if (!session) {
      throw ApiError.notFound('Work session not found');
    }
    await session.deleteOne();
    return true;
  }
}

module.exports = WorkSessionService;
