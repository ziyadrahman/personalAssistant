const Area = require('../models/Area.model');
const Project = require('../models/Project.model');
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

    // Check if projects belong to this area
    const projectCount = await Project.countDocuments({ areaId, userId });
    if (projectCount > 0) {
      throw ApiError.badRequest(`Cannot delete area. It contains ${projectCount} project(s).`);
    }

    await area.deleteOne();
    return true;
  }
}

module.exports = AreaService;
