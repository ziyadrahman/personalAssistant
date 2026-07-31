const Project = require('../models/Project.model');
const MainTask = require('../models/MainTask.model');
const ApiError = require('../utils/apiError');

class ProjectService {
  static async getProjects(userId, filter = {}) {
    const query = { userId };
    if (filter.areaId) {
      query.areaId = filter.areaId;
    }
    return await Project.find(query).populate('areaId', 'name color').sort({ createdAt: 1 });
  }

  static async getProjectById(userId, projectId) {
    const project = await Project.findOne({ _id: projectId, userId }).populate('areaId', 'name color');
    if (!project) {
      throw ApiError.notFound('Project not found');
    }
    return project;
  }

  static async createProject(userId, data) {
    return await Project.create({ ...data, userId });
  }

  static async updateProject(userId, projectId, updateData) {
    const project = await Project.findOneAndUpdate(
      { _id: projectId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!project) {
      throw ApiError.notFound('Project not found');
    }
    return project;
  }

  static async deleteProject(userId, projectId) {
    const project = await Project.findOne({ _id: projectId, userId });
    if (!project) {
      throw ApiError.notFound('Project not found');
    }

    const mainTaskCount = await MainTask.countDocuments({ projectId, userId });
    if (mainTaskCount > 0) {
      throw ApiError.badRequest(`Cannot delete project. It contains ${mainTaskCount} main task(s).`);
    }

    await project.deleteOne();
    return true;
  }
}

module.exports = ProjectService;
