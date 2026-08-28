const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    userName: {
      type: String,
      default: 'Alex Sterling',
      trim: true
    },
    dayStartMin: {
      type: Number,
      default: 540 // 9:00 AM
    },
    availableHours: {
      type: Number,
      default: 8
    },
    tomorrowDayStartMin: {
      type: Number,
      default: 540
    },
    tomorrowAvailableHours: {
      type: Number,
      default: 8
    },
    autoStartNext: {
      type: Boolean,
      default: true
    },
    breakEveryMin: {
      type: Number,
      default: 50
    },
    breakLengthMin: {
      type: Number,
      default: 10
    },
    soundOnFinish: {
      type: Boolean,
      default: true
    },
    activeTimer: {
      subtaskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubTask',
        default: null
      },
      status: {
        type: String,
        enum: ['idle', 'running', 'paused'],
        default: 'idle'
      },
      segmentStart: {
        type: Date,
        default: null
      },
      accumulatedMs: {
        type: Number,
        default: 0
      },
      firstStartedAt: {
        type: Date,
        default: null
      }
    },
    pushSubscription: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Settings', settingsSchema);
