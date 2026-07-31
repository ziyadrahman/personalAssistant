const mongoose = require('mongoose');
const { PRIORITIES, STATUSES, ENERGIES } = require('../constants');

const checklistItemSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true
    },
    done: {
      type: Boolean,
      default: false
    }
  },
  { _id: true }
);

const subTaskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    mainTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MainTask',
      required: [true, 'MainTask reference is required'],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Subtask title is required'],
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    estimateMin: {
      type: Number,
      default: 0,
      min: 0
    },
    priority: {
      type: String,
      enum: Object.values(PRIORITIES),
      default: PRIORITIES.MEDIUM
    },
    status: {
      type: String,
      enum: Object.values(STATUSES),
      default: STATUSES.NOT_STARTED
    },
    tags: [
      {
        type: String,
        trim: true
      }
    ],
    deadline: {
      type: Date,
      default: null
    },
    energy: {
      type: String,
      enum: Object.values(ENERGIES),
      default: ENERGIES.MEDIUM
    },
    context: {
      type: String,
      default: 'Deep Work',
      trim: true
    },
    nextAction: {
      type: String,
      default: '',
      trim: true
    },
    checklist: [checklistItemSchema],
    plannedToday: {
      type: Boolean,
      default: false,
      index: true
    },
    plannedTomorrow: {
      type: Boolean,
      default: false,
      index: true
    },
    order: {
      type: Number,
      default: 0
    },
    tomorrowOrder: {
      type: Number,
      default: 0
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

subTaskSchema.index({ userId: 1, mainTaskId: 1 });
subTaskSchema.index({ userId: 1, plannedToday: 1, status: 1 });

module.exports = mongoose.model('SubTask', subTaskSchema);
