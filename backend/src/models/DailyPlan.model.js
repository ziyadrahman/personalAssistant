const mongoose = require('mongoose');

const dailyPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    date: {
      type: String,
      required: [true, 'Date string (YYYY-MM-DD) is required'],
      index: true
    },
    plannedSubtaskIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubTask'
      }
    ],
    actualStartMin: {
      type: Number,
      default: null
    },
    availableHours: {
      type: Number,
      default: 8
    },
    dayStartMin: {
      type: Number,
      default: 540 // 9:00 AM
    },
    isSaved: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

dailyPlanSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyPlan', dailyPlanSchema);
