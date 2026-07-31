const mongoose = require('mongoose');

const mainTaskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
      index: true
    },
    name: {
      type: String,
      required: [true, 'Main task name is required'],
      trim: true
    }
  },
  {
    timestamps: true
  }
);

mainTaskSchema.index({ userId: 1, projectId: 1 });

module.exports = mongoose.model('MainTask', mainTaskSchema);
