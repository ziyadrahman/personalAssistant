const ParkingLotService = require('../services/parkingLot.service');
const ApiResponse = require('../utils/apiResponse');
const asyncWrapper = require('../utils/asyncWrapper');

const getParkingItems = asyncWrapper(async (req, res) => {
  const items = await ParkingLotService.getParkingItems(req.user._id, req.query);
  return ApiResponse.success(res, items, 'Parking lot items retrieved successfully');
});

const createParkingItem = asyncWrapper(async (req, res) => {
  const item = await ParkingLotService.createParkingItem(req.user._id, req.body);
  return ApiResponse.created(res, item, 'Parking lot item created successfully');
});

const updateParkingItem = asyncWrapper(async (req, res) => {
  const item = await ParkingLotService.updateParkingItem(req.user._id, req.params.id, req.body);
  return ApiResponse.success(res, item, 'Parking lot item updated successfully');
});

const deleteParkingItem = asyncWrapper(async (req, res) => {
  await ParkingLotService.deleteParkingItem(req.user._id, req.params.id);
  return ApiResponse.success(res, null, 'Parking lot item deleted successfully');
});

module.exports = {
  getParkingItems,
  createParkingItem,
  updateParkingItem,
  deleteParkingItem
};
