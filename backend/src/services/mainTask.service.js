const MainTask = require('../models/MainTask.model');
const SubTask = require('../models/SubTask.model');
const ApiError = require('../utils/apiError');

class MainTaskService {
  static async getMainTasks(userId, filter = {}) {
    const query = { userId };
    if (filter.projectId) {
      query.projectId = filter.projectId;
    }
    return await MainTask.find(query).sort({ createdAt: 1 });
  }

  static async getMainTaskById(userId, mainTaskId) {
    const mainTask = await MainTask.findOne({ _id: mainTaskId, userId });
    if (!mainTask) {
      throw ApiError.notFound('Main Task not found');
    }
    return mainTask;
  }

  static async createMainTask(userId, data) {
    return await MainTask.create({ ...data, userId });
  }

  static async updateMainTask(userId, mainTaskId, updateData) {
    const mainTask = await MainTask.findOneAndUpdate(
      { _id: mainTaskId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!mainTask) {
      throw ApiError.notFound('Main Task not found');
    }
    return mainTask;
  }

  static async deleteMainTask(userId, mainTaskId) {
    const mainTask = await MainTask.findOne({ _id: mainTaskId, userId });
    if (!mainTask) {
      throw ApiError.notFound('Main Task not found');
    }

    await SubTask.deleteMany({ mainTaskId, userId });
    await mainTask.deleteOne();
    return true;
  }
}

module.exports = MainTaskService;
