const cron = require('node-cron');
const Settings = require('../models/Settings.model');
const SubTask = require('../models/SubTask.model');
const DailyPlan = require('../models/DailyPlan.model');
const pushController = require('../controllers/push.controller');

/**
 * Perform 30-minute work and planned-time check.
 */
async function checkAndNotifyUser() {
  console.log('⏰ [Cron Job] Running 30-minute planned work & timer check...');

  try {
    // 1. Retrieve Push Subscription
    const subscription = await pushController.getSubscription();
    if (!subscription) {
      console.log('ℹ️ [Cron Job] No push subscription found in DB/memory. Skipping notification check.');
      return;
    }

    // 2. Fetch User Settings
    const settings = await Settings.findOne();
    if (!settings) {
      console.log('ℹ️ [Cron Job] Settings document not found. Skipping notification check.');
      return;
    }

    // 3. Compute local date (YYYY-MM-DD) and local minutes from midnight (nowMin)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const nowMin = now.getHours() * 60 + now.getMinutes();

    // 4. Fetch planned tasks for today
    const plannedTasks = await SubTask.find({ plannedToday: true });
    if (!plannedTasks || plannedTasks.length === 0) {
      console.log('ℹ️ [Cron Job] No tasks planned for today. No notification sent.');
      return;
    }

    const uncompletedTasks = plannedTasks.filter(t => t.status !== 'Completed');

    // 5. Calculate Schedule Start & End Minutes
    const dayStartMin = settings.dayStartMin ?? 540; // Default 9:00 AM
    const totalEstimateMin = plannedTasks.reduce((sum, t) => sum + (t.estimateMin || 0), 0);
    const breakEveryMin = settings.breakEveryMin || 50;
    const breakLengthMin = settings.breakLengthMin || 10;
    const breakCount = breakEveryMin > 0 ? Math.floor(totalEstimateMin / breakEveryMin) : 0;
    const totalBreakMin = breakCount * breakLengthMin;

    const scheduleStartMin = dayStartMin;
    const scheduleEndMin = dayStartMin + totalEstimateMin + totalBreakMin;

    const isWorking = settings.activeTimer && settings.activeTimer.status === 'running';

    // 6. Check Logic
    if (isWorking) {
      // USER IS WORKING: Check for task overrun
      const subtaskId = settings.activeTimer.subtaskId;
      if (!subtaskId) return;

      const activeSubtask = await SubTask.findById(subtaskId);
      if (!activeSubtask) return;

      const segmentStartMs = settings.activeTimer.segmentStart
        ? new Date(settings.activeTimer.segmentStart).getTime()
        : Date.now();
      const currentSegmentMs = Math.max(0, Date.now() - segmentStartMs);
      const totalWorkedMs = (activeSubtask.workedMs || 0) + (settings.activeTimer.accumulatedMs || 0) + currentSegmentMs;
      const workedMin = Math.round(totalWorkedMs / 60000);
      const estimateMin = activeSubtask.estimateMin || 0;

      console.log(`📊 [Cron Job] User is working on "${activeSubtask.title}". Worked: ${workedMin}m / Planned: ${estimateMin}m`);

      if (estimateMin > 0 && workedMin > estimateMin) {
        const title = 'Task Overrun Alert';
        const body = `You have spent ${workedMin} min on "${activeSubtask.title}" (planned estimate: ${estimateMin} min).`;
        console.log(`🔔 [Cron Job] Triggering Overrun Push: ${body}`);
        await pushController.sendPushNotification(subscription, { title, body });
      } else {
        console.log('✅ [Cron Job] Current task is within planned estimate. No push sent.');
      }
    } else {
      // USER IS NOT WORKING: Check if within planned working period
      const isWithinPlannedPeriod = nowMin >= scheduleStartMin && nowMin <= scheduleEndMin;

      console.log(`📊 [Cron Job] User is NOT working. Current time: ${nowMin}m (${Math.floor(nowMin/60)}:${String(nowMin%60).padStart(2,'0')}). Schedule period: ${scheduleStartMin}m - ${scheduleEndMin}m.`);

      if (isWithinPlannedPeriod && uncompletedTasks.length > 0) {
        const title = 'Work Reminder';
        const body = `You have planned work scheduled right now, but your timer is currently stopped.`;
        console.log(`🔔 [Cron Job] Triggering Missed Work Push: ${body}`);
        await pushController.sendPushNotification(subscription, { title, body });
      } else {
        console.log('✅ [Cron Job] Not in active planned work window or all tasks completed. No push sent.');
      }
    }
  } catch (err) {
    console.error('❌ [Cron Job] Error executing planned work check:', err);
  }
}

/**
 * Initialize background job (set to 1-minute interval for testing).
 */
function initPushNotifierJob() {
  console.log('🚀 [Cron Job] Initializing Web Push Notifier Job (running every 1 minute for testing: * * * * *)...');
  cron.schedule('* * * * *', () => {
    checkAndNotifyUser();
  });
}

module.exports = {
  initPushNotifierJob,
  checkAndNotifyUser
};
