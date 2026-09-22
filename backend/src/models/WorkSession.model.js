const mongoose = require('mongoose');

const workSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    subtaskId: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
      index: true
    },
    date: {
      type: String,
      required: [true, 'Session date (YYYY-MM-DD) is required'],
      index: true
    },
    areaName: {
      type: String,
      default: ''
    },
    projectName: {
      type: String,
      default: ''
    },
    mainTaskName: {
      type: String,
      default: ''
    },
    subtaskName: {
      type: String,
      required: true
    },
    estimateMin: {
      type: Number,
      default: 0
    },
    actualMin: {
      type: Number,
      required: true,
      min: 0
    },
    startedAt: {
      type: Date,
      required: true
    },
    finishedAt: {
      type: Date,
      required: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ['Completed', 'Paused', 'Skipped', 'In Progress'],
      default: 'Completed'
    },
    focusScore: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    energyLevel: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium'
    }
  },
  {
    timestamps: true
  }
);

workSessionSchema.index({ userId: 1, date: 1 });
workSessionSchema.index({ userId: 1, subtaskId: 1 });

module.exports = mongoose.model('WorkSession', workSessionSchema);
