const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const areaRoutes = require('./area.routes');
const projectRoutes = require('./project.routes');
const mainTaskRoutes = require('./mainTask.routes');
const subTaskRoutes = require('./subTask.routes');
const dailyPlanRoutes = require('./dailyPlan.routes');
const workSessionRoutes = require('./workSession.routes');
const parkingLotRoutes = require('./parkingLot.routes');
const settingsRoutes = require('./settings.routes');
const timerRoutes = require('./timer.routes');
const aiRoutes = require('./ai.routes');
const pushRoutes = require('./push.routes');
const remoteJobRoutes = require('./remoteJobs.routes');

router.use('/auth', authRoutes);
router.use('/areas', areaRoutes);
router.use('/projects', projectRoutes);
router.use('/main-tasks', mainTaskRoutes);
router.use('/subtasks', subTaskRoutes);
router.use('/daily-plans', dailyPlanRoutes);
router.use('/work-sessions', workSessionRoutes);
router.use('/parking-lot', parkingLotRoutes);
router.use('/settings', settingsRoutes);
router.use('/timer', timerRoutes);
router.use('/ai', aiRoutes);
router.use('/push', pushRoutes);
router.use('/remote-jobs', remoteJobRoutes);

module.exports = router;
