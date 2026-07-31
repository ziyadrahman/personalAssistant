const mongoose = require('mongoose');
const { PARKING_STATUSES } = require('../constants');

const parkingLotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Parking lot item title is required'],
      trim: true
    },
    note: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: Object.values(PARKING_STATUSES),
      default: PARKING_STATUSES.CAPTURED
    },
    convertedToSubtaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubTask',
      default: null
    }
  },
  {
    timestamps: true
  }
);

parkingLotSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('ParkingLot', parkingLotSchema);
