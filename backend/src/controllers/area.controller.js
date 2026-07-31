const AreaService = require('../services/area.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getAreas = asyncWrapper(async (req, res) => {
  const areas = await AreaService.getAreas(req.user._id);
  return ApiResponse.success(res, areas, 'Areas retrieved successfully');
});

const getAreaById = asyncWrapper(async (req, res) => {
  const area = await AreaService.getAreaById(req.user._id, req.params.id);
  return ApiResponse.success(res, area, 'Area retrieved successfully');
});

const createArea = asyncWrapper(async (req, res) => {
  const area = await AreaService.createArea(req.user._id, req.body);
  return ApiResponse.created(res, area, 'Area created successfully');
});

const updateArea = asyncWrapper(async (req, res) => {
  const area = await AreaService.updateArea(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, area, 'Area updated successfully');
});

const deleteArea = asyncWrapper(async (req, res) => {
  await AreaService.deleteArea(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Area deleted successfully');
});

module.exports = {
  getAreas,
  getAreaById,
  createArea,
  updateArea,
  deleteArea
};
