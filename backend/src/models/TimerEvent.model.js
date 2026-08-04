const mongoose = require('mongoose');

const timerEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    subtaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubTask',
      required: true,
      index: true
    },
    eventType: {
      type: String,
      enum: ['START', 'PAUSE', 'RESUME', 'FINISH'],
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true
    },
    workedMs: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true
  }
);

timerEventSchema.index({ userId: 1, subtaskId: 1 });
timerEventSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('TimerEvent', timerEventSchema);
