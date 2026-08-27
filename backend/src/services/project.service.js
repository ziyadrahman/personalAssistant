const Project = require('../models/Project.model');
const MainTask = require('../models/MainTask.model');
const SubTask = require('../models/SubTask.model');
const ApiError = require('../utils/apiError');

class ProjectService {
  static async getProjects(userId, filter = {}) {
    const query = { userId };
    if (filter.areaId) {
      query.areaId = filter.areaId;
    }
    return await Project.find(query).sort({ createdAt: 1 });
  }

  static async getProjectById(userId, projectId) {
    const project = await Project.findOne({ _id: projectId, userId });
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

    const mainTasks = await MainTask.find({ projectId, userId });
    const mainTaskIds = mainTasks.map((m) => m._id);

    await SubTask.deleteMany({ mainTaskId: { $in: mainTaskIds }, userId });
    await MainTask.deleteMany({ projectId, userId });
    await project.deleteOne();
    return true;
  }
}

module.exports = ProjectService;
