const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    areaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Area',
      required: [true, 'Area reference is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true
    }
  },
  {
    timestamps: true
  }
);

projectSchema.index({ userId: 1, areaId: 1 });

module.exports = mongoose.model('Project', projectSchema);
