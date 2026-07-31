const mongoose = require('mongoose');

const areaSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Area name is required'],
      trim: true
    },
    color: {
      type: String,
      default: '#5B57D1',
      trim: true
    }
  },
  {
    timestamps: true
  }
);

areaSchema.index({ userId: 1, name: 1 });

module.exports = mongoose.model('Area', areaSchema);
