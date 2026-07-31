const SubTask = require('../models/SubTask.model');
const ApiError = require('../utils/apiError');

class SubTaskService {
  static async getSubTasks(userId, filter = {}) {
    const query = { userId };
    if (filter.mainTaskId) query.mainTaskId = filter.mainTaskId;
    if (filter.status) query.status = filter.status;
    if (filter.priority) query.priority = filter.priority;
    if (filter.plannedToday !== undefined) query.plannedToday = filter.plannedToday === 'true';
    if (filter.plannedTomorrow !== undefined) query.plannedTomorrow = filter.plannedTomorrow === 'true';

    return await SubTask.find(query).sort({ order: 1, createdAt: 1 });
  }

  static async getSubTaskById(userId, subTaskId) {
    const subTask = await SubTask.findOne({ _id: subTaskId, userId });
    if (!subTask) {
      throw ApiError.notFound('Subtask not found');
    }
    return subTask;
  }

  static async createSubTask(userId, data) {
    return await SubTask.create({ ...data, userId });
  }

  static async updateSubTask(userId, subTaskId, updateData) {
    const subTask = await SubTask.findOneAndUpdate(
      { _id: subTaskId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!subTask) {
      throw ApiError.notFound('Subtask not found');
    }
    return subTask;
  }

  static async deleteSubTask(userId, subTaskId) {
    const subTask = await SubTask.findOne({ _id: subTaskId, userId });
    if (!subTask) {
      throw ApiError.notFound('Subtask not found');
    }
    await subTask.deleteOne();
    return true;
  }
}

module.exports = SubTaskService;
