const ParkingLot = require('../models/ParkingLot.model');
const ApiError = require('../utils/apiError');

class ParkingLotService {
  static async getParkingItems(userId, query = {}) {
    const filter = { userId };
    if (query.status) filter.status = query.status;

    return await ParkingLot.find(filter).sort({ createdAt: -1 });
  }

  static async createParkingItem(userId, data) {
    return await ParkingLot.create({ ...data, userId });
  }

  static async updateParkingItem(userId, itemId, updateData) {
    const item = await ParkingLot.findOneAndUpdate(
      { _id: itemId, userId },
      updateData,
      { new: true, runValidators: true }
    );
    if (!item) {
      throw ApiError.notFound('Parking lot item not found');
    }
    return item;
  }

  static async deleteParkingItem(userId, itemId) {
    const item = await ParkingLot.findOne({ _id: itemId, userId });
    if (!item) {
      throw ApiError.notFound('Parking lot item not found');
    }
    await item.deleteOne();
    return true;
  }
}

module.exports = ParkingLotService;
