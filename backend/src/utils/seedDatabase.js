require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User.model');
const Area = require('../models/Area.model');
const Project = require('../models/Project.model');
const MainTask = require('../models/MainTask.model');
const SubTask = require('../models/SubTask.model');
const Settings = require('../models/Settings.model');
const ParkingLot = require('../models/ParkingLot.model');
const WorkSession = require('../models/WorkSession.model');
const DailyPlan = require('../models/DailyPlan.model');

const seedData = async () => {
  try {
    const connStr = process.env.MONGODB_URI;
    if (!connStr) throw new Error('MONGODB_URI missing');
    await mongoose.connect(connStr);
    console.log('[Seed] Connected to database');

    // Clean existing database records if seed requested
    await Promise.all([
      User.deleteMany({}),
      Area.deleteMany({}),
      Project.deleteMany({}),
      MainTask.deleteMany({}),
      SubTask.deleteMany({}),
      Settings.deleteMany({}),
      ParkingLot.deleteMany({}),
      WorkSession.deleteMany({}),
      DailyPlan.deleteMany({})
    ]);

    console.log('[Seed] Cleared existing data');

    // Create default user
    const user = await User.create({
      name: 'Alex Sterling',
      email: 'alex@example.com',
      password: 'password123',
      role: 'user'
    });

    console.log(`[Seed] Created User: ${user.email} (Password: password123)`);

    // Create Settings
    await Settings.create({
      userId: user._id,
      userName: 'Alex Sterling',
      dayStartMin: 540,
      availableHours: 8,
      autoStartNext: true,
      breakEveryMin: 50,
      breakLengthMin: 10,
      soundOnFinish: true
    });

    // Create Areas
    const businessArea = await Area.create({ userId: user._id, name: 'Business', color: '#5B57D1' });
    const freelanceArea = await Area.create({ userId: user._id, name: 'Freelance', color: '#2F6FB0' });
    const careerArea = await Area.create({ userId: user._id, name: 'Career', color: '#B4700F' });
    const startupArea = await Area.create({ userId: user._id, name: 'Startup', color: '#3F7D58' });
    const inboxArea = await Area.create({ userId: user._id, name: 'Inbox', color: '#8A8A85' });

    // Create Projects
    const boutiqueProj = await Project.create({ userId: user._id, areaId: businessArea._id, name: 'Boutique Website' });
    const canneryProj = await Project.create({ userId: user._id, areaId: freelanceArea._id, name: 'Cannery Culture' });
    const remoteProj = await Project.create({ userId: user._id, areaId: careerArea._id, name: 'Remote Jobs' });
    const saasProj = await Project.create({ userId: user._id, areaId: startupArea._id, name: 'SaaS' });
    const inboxProj = await Project.create({ userId: user._id, areaId: inboxArea._id, name: 'Unsorted' });

    // Create Main Tasks
    const homepageMT = await MainTask.create({ userId: user._id, projectId: boutiqueProj._id, name: 'Homepage' });
    const catalogMT = await MainTask.create({ userId: user._id, projectId: boutiqueProj._id, name: 'Catalog' });
    const paymentMT = await MainTask.create({ userId: user._id, projectId: canneryProj._id, name: 'Payment' });
    const resumeMT = await MainTask.create({ userId: user._id, projectId: remoteProj._id, name: 'Resume' });
    const inboxMT = await MainTask.create({ userId: user._id, projectId: inboxProj._id, name: 'Quick Capture' });

    // Create SubTasks
    const sub1 = await SubTask.create({
      userId: user._id,
      mainTaskId: homepageMT._id,
      title: 'Design Hero Section',
      description: 'Lay out the hero: headline, sub-headline, primary CTA and lookbook image.',
      estimateMin: 75,
      priority: 'Critical',
      status: 'In Progress',
      tags: ['design', 'figma'],
      energy: 'High',
      context: 'Deep Work',
      nextAction: 'Open Figma file and duplicate hero frame',
      plannedToday: true,
      order: 1,
      checklist: [
        { text: 'Headline copy locked', done: true },
        { text: 'Hero image cropped', done: false }
      ]
    });

    const sub2 = await SubTask.create({
      userId: user._id,
      mainTaskId: paymentMT._id,
      title: 'Razorpay Testing',
      description: 'Run sandbox test matrix: success, failure, timeout, refund.',
      estimateMin: 75,
      priority: 'Critical',
      status: 'Not Started',
      tags: ['payments', 'qa'],
      energy: 'Medium',
      context: 'Deep Work',
      nextAction: 'Trigger sandbox flow',
      plannedToday: true,
      order: 2
    });

    // Create Parking Lot item
    await ParkingLot.create({
      userId: user._id,
      title: 'Explore Stripe Subscriptions API',
      note: 'Need to research multi-tier pricing plans',
      status: 'captured'
    });

    console.log('[Seed] Seed completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  }
};

seedData();
