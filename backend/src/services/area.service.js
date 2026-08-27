const Area = require('../models/Area.model');
const Project = require('../models/Project.model');
const MainTask = require('../models/MainTask.model');
const SubTask = require('../models/SubTask.model');
const ApiError = require('../utils/apiError');

class AreaService {
  static async getAreas(userId) {
    return await Area.find({ userId }).sort({ createdAt: 1 });
  }

  static async getAreaById(userId, areaId) {
    const area = await Area.findOne({ _id: areaId, userId });
    if (!area) {
      throw ApiError.notFound('Area not found');
    }
    return area;
  }

  static async createArea(userId, data) {
    return await Area.create({ ...data, userId });
  }

  static async updateArea(userId, areaId, updateData) {
    const area = await Area.findOneAndUpdate(
      { _id: areaId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!area) {
      throw ApiError.notFound('Area not found');
    }
    return area;
  }

  static async deleteArea(userId, areaId) {
    const area = await Area.findOne({ _id: areaId, userId });
    if (!area) {
      throw ApiError.notFound('Area not found');
    }

    const projects = await Project.find({ areaId, userId });
    const projectIds = projects.map((p) => p._id);

    const mainTasks = await MainTask.find({ projectId: { $in: projectIds }, userId });
    const mainTaskIds = mainTasks.map((m) => m._id);

    await SubTask.deleteMany({ mainTaskId: { $in: mainTaskIds }, userId });
    await MainTask.deleteMany({ projectId: { $in: projectIds }, userId });
    await Project.deleteMany({ areaId, userId });
    await area.deleteOne();
    return true;
  }
}

module.exports = AreaService;
