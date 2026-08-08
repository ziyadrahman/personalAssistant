const SubTask = require('../models/SubTask.model');
const MainTask = require('../models/MainTask.model');
const Project = require('../models/Project.model');
const Area = require('../models/Area.model');
const DailyPlan = require('../models/DailyPlan.model');
const WorkSession = require('../models/WorkSession.model');
const Settings = require('../models/Settings.model');

/**
 * Builds a compact context summary for Gemini Daily Advisor.
 * Avoids sending raw unaggregated database records.
 *
 * @param {string|ObjectId} userId - The authenticated user ID.
 * @param {string} [targetDateStr] - Date string (YYYY-MM-DD), defaults to today.
 * @returns {Promise<Object>} Compact AI context payload
 */
async function buildDailyAdvisorContext(userId, targetDateStr) {
  const dateStr = targetDateStr || new Date().toISOString().split('T')[0];

  // 1. Fetch User Settings & Today's Daily Plan
  const [settings, dailyPlan] = await Promise.all([
    Settings.findOne({ userId }).lean(),
    DailyPlan.findOne({ userId, date: dateStr }).lean()
  ]);

  const availableHours = dailyPlan?.availableHours ?? settings?.availableHours ?? 8;
  const availableMinutes = Math.round(availableHours * 60);

  // 2. Fetch candidate subtasks:
  // - Tasks planned for today
  // - Unfinished High/Critical priority tasks
  // - Unfinished tasks with deadlines
  const plannedIds = (dailyPlan?.plannedSubtaskIds || []).map(id => id.toString());

  const subTasks = await SubTask.find({
    userId,
    $or: [
      { plannedToday: true },
      { _id: { $in: plannedIds } },
      { status: { $ne: 'Completed' }, priority: { $in: ['Critical', 'High'] } },
      { status: { $ne: 'Completed' }, deadline: { $ne: null } }
    ]
  }).lean();

  // Deduplicate subtasks by _id
  const subTaskMap = new Map();
  subTasks.forEach(st => {
    subTaskMap.set(st._id.toString(), st);
  });
  const candidateSubTasks = Array.from(subTaskMap.values());

  // 3. Resolve parent hierarchy (MainTask -> Project -> Area) efficiently
  const mainTaskIds = [...new Set(candidateSubTasks.map(st => st.mainTaskId?.toString()).filter(Boolean))];
  const mainTasks = await MainTask.find({ _id: { $in: mainTaskIds } }).lean();
  const mainTaskMap = new Map(mainTasks.map(mt => [mt._id.toString(), mt]));

  const projectIds = [...new Set(mainTasks.map(mt => mt.projectId?.toString()).filter(Boolean))];
  const projects = await Project.find({ _id: { $in: projectIds } }).lean();
  const projectMap = new Map(projects.map(p => [p._id.toString(), p]));

  const areaIds = [...new Set(projects.map(p => p.areaId?.toString()).filter(Boolean))];
  const areas = await Area.find({ _id: { $in: areaIds } }).lean();
  const areaMap = new Map(areas.map(a => [a._id.toString(), a]));

  // Build task representations
  let totalPlannedMinutes = 0;
  const formattedTasks = candidateSubTasks.map(st => {
    const stId = st._id.toString();
    const isPlannedToday = Boolean(st.plannedToday || plannedIds.includes(stId));
    
    if (isPlannedToday && st.status !== 'Completed') {
      totalPlannedMinutes += st.estimateMin || 0;
    }

    const mainTask = mainTaskMap.get(st.mainTaskId?.toString());
    const project = mainTask ? projectMap.get(mainTask.projectId?.toString()) : null;
    const area = project ? areaMap.get(project.areaId?.toString()) : null;

    const parentPath = [
      area?.name || 'General',
      project?.name || 'No Project',
      mainTask?.name || 'No Main Task'
    ].join(' > ');

    return {
      id: stId,
      title: st.title,
      description: st.description || '',
      priority: st.priority,
      status: st.status,
      estimateMin: st.estimateMin || 0,
      workedMin: Math.round((st.workedMs || 0) / 60000),
      deadline: st.deadline ? new Date(st.deadline).toISOString().split('T')[0] : null,
      energy: st.energy || 'Medium',
      context: st.context || 'Deep Work',
      nextAction: st.nextAction || '',
      plannedToday: isPlannedToday,
      hierarchy: parentPath
    };
  });

  // 4. Calculate Historical Performance (last 14 days)
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const cutoffDateStr = fourteenDaysAgo.toISOString().split('T')[0];

  const workSessions = await WorkSession.find({
    userId,
    date: { $gte: cutoffDateStr }
  }).lean();

  let totalEstimated = 0;
  let totalActual = 0;
  let completedSessionCount = 0;
  const daysWorkedSet = new Set();

  workSessions.forEach(ws => {
    daysWorkedSet.add(ws.date);
    if (ws.status === 'Completed') {
      completedSessionCount++;
      if (ws.estimateMin > 0) {
        totalEstimated += ws.estimateMin;
        totalActual += ws.actualMin;
      }
    }
  });

  const uniqueDaysCount = daysWorkedSet.size || 1;
  const totalActualAllSessions = workSessions.reduce((acc, ws) => acc + (ws.actualMin || 0), 0);

  // estimateAccuracyRatio > 1.0 means user tends to take longer than estimated
  const estimateAccuracyRatio = totalEstimated > 0 ? Number((totalActual / totalEstimated).toFixed(2)) : 1.0;
  const avgProductiveMinPerDay = Math.round(totalActualAllSessions / uniqueDaysCount);

  // 5. Assemble compact context payload
  return {
    targetDate: dateStr,
    capacity: {
      availableMinutes,
      plannedMinutes: totalPlannedMinutes,
      overCapacity: totalPlannedMinutes > availableMinutes
    },
    historicalPerformance: {
      past14DaysProductiveSessionsCount: completedSessionCount,
      averageProductiveMinutesPerDay: avgProductiveMinPerDay,
      estimateAccuracyMultiplier: estimateAccuracyRatio,
      performanceNote: estimateAccuracyRatio > 1.15
        ? `Tends to underestimate tasks by approximately ${Math.round((estimateAccuracyRatio - 1) * 100)}%.`
        : estimateAccuracyRatio < 0.85
        ? `Tends to overestimate tasks by approximately ${Math.round((1 - estimateAccuracyRatio) * 100)}%.`
        : 'Task estimates are generally accurate.'
    },
    tasks: formattedTasks
  };
}

module.exports = { buildDailyAdvisorContext };
