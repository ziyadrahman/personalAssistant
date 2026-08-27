const TimerEvent = require('../models/TimerEvent.model');
const Settings = require('../models/Settings.model');
const SubTask = require('../models/SubTask.model');
const WorkSession = require('../models/WorkSession.model');
const ApiError = require('../utils/apiError');

class TimerService {
  static async recordEvent(userId, { subtaskId, eventType, accumulatedMs, segmentStart, firstStartedAt, notes, sessionMeta }) {
    if (!subtaskId) {
      throw ApiError.badRequest('subtaskId is required for timer events');
    }
    if (!['START', 'PAUSE', 'RESUME', 'FINISH', 'SKIP'].includes(eventType)) {
      throw ApiError.badRequest('Invalid eventType');
    }

    const timestamp = new Date();
    const MAX_SINGLE_SESSION_MS = 8 * 3600 * 1000;
    let workedMs = typeof accumulatedMs === 'number' ? Math.max(0, accumulatedMs) : 0;
    if (workedMs > MAX_SINGLE_SESSION_MS && (eventType === 'PAUSE' || eventType === 'FINISH')) {
      workedMs = Math.min(workedMs, MAX_SINGLE_SESSION_MS);
    }

    // 1. Create TimerEvent record
    const event = await TimerEvent.create({
      userId,
      subtaskId,
      eventType,
      timestamp,
      workedMs
    });

    // 2. Update SubTask workedMs and status
    let subtaskStatus = 'In Progress';
    if (eventType === 'PAUSE') {
      subtaskStatus = 'Paused';
    } else if (eventType === 'FINISH') {
      subtaskStatus = 'Completed';
    }

    const updatedSubtask = await SubTask.findOneAndUpdate(
      { _id: subtaskId, userId },
      { workedMs, status: subtaskStatus, plannedToday: true },
      { new: true }
    );

    // 3. Update Settings activeTimer state
    let activeTimer = {
      subtaskId: null,
      status: 'idle',
      segmentStart: null,
      accumulatedMs: 0,
      firstStartedAt: null
    };

    if (eventType === 'START' || eventType === 'RESUME') {
      activeTimer = {
        subtaskId,
        status: 'running',
        segmentStart: segmentStart ? new Date(segmentStart) : timestamp,
        accumulatedMs: workedMs,
        firstStartedAt: firstStartedAt ? new Date(firstStartedAt) : timestamp
      };
    } else if (eventType === 'PAUSE') {
      activeTimer = {
        subtaskId,
        status: 'paused',
        segmentStart: null,
        accumulatedMs: workedMs,
        firstStartedAt: firstStartedAt ? new Date(firstStartedAt) : null
      };
    }

    const updatedSettings = await Settings.findOneAndUpdate(
      { userId },
      { activeTimer },
      { new: true, upsert: true }
    );

    // 4. Create WorkSession if sessionMeta provided or eventType is FINISH/PAUSE/SKIP
    let createdSession = null;
    if (sessionMeta && updatedSubtask) {
      const segStartMs = segmentStart ? new Date(segmentStart).getTime() : timestamp.getTime();
      const sessionMs = Math.max(0, timestamp.getTime() - segStartMs);
      const actualMin = sessionMs > 0 ? Math.max(1, Math.round(sessionMs / 60000)) : Math.max(1, Math.round(workedMs / 60000));
      const startedAt = segmentStart ? new Date(segmentStart) : new Date(timestamp.getTime() - (sessionMs || 60000));
      const defaultStatus = eventType === 'FINISH' ? 'Completed' : eventType === 'SKIP' ? 'Skipped' : 'Paused';
      
      createdSession = await WorkSession.create({
        userId,
        subtaskId,
        date: sessionMeta.date || timestamp.toISOString().split('T')[0],
        areaName: sessionMeta.areaName || '',
        projectName: sessionMeta.projectName || '',
        mainTaskName: sessionMeta.mainTaskName || '',
        subtaskName: updatedSubtask.title,
        estimateMin: updatedSubtask.estimateMin || 0,
        actualMin,
        startedAt,
        finishedAt: timestamp,
        status: sessionMeta.status || defaultStatus,
        notes: notes || ''
      });
    }

    return {
      event,
      subtask: updatedSubtask,
      activeTimer: updatedSettings.activeTimer,
      session: createdSession
    };
  }

  static async getEvents(userId, subtaskId) {
    const query = { userId };
    if (subtaskId) query.subtaskId = subtaskId;
    return await TimerEvent.find(query).sort({ timestamp: -1 });
  }
}

module.exports = TimerService;
