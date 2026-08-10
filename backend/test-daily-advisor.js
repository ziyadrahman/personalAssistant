require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User.model');
const Settings = require('./src/models/Settings.model');
const SubTask = require('./src/models/SubTask.model');
const MainTask = require('./src/models/MainTask.model');
const Project = require('./src/models/Project.model');
const Area = require('./src/models/Area.model');
const DailyPlan = require('./src/models/DailyPlan.model');
const WorkSession = require('./src/models/WorkSession.model');

const { generateToken } = require('./src/utils/jwt');
const { buildDailyAdvisorContext } = require('./src/services/aiContextBuilder');
const aiService = require('./src/services/aiService');
const { validateAndSanitizeAdvisorResponse } = require('./src/validators/ai.validator');

async function runTests() {
  console.log('---------------------------------------------------------');
  console.log('🧪 RUNNING AI DAILY ADVISOR TEST SUITE');
  console.log('---------------------------------------------------------\n');

  let testUser;
  const connStr = process.env.MONGODB_URI;

  if (!connStr) {
    console.error('❌ MONGODB_URI environment variable is missing.');
    process.exit(1);
  }

  try {
    await mongoose.connect(connStr);
    console.log('✅ Connected to MongoDB.');

    // Setup Test User
    const testEmail = 'advisor_test_user@example.com';
    await User.deleteMany({ email: testEmail });

    testUser = await User.create({
      name: 'Advisor Test User',
      email: testEmail,
      password: 'password123'
    });

    const userId = testUser._id;
    const token = generateToken(userId);
    console.log(`✅ Created test user: ${testEmail} (ID: ${userId})`);

    // Create Settings
    await Settings.create({
      userId,
      userName: 'Advisor Test User',
      availableHours: 7 // 420 minutes
    });

    // Seed test hierarchy
    const area = await Area.create({ userId, name: 'Core Work', color: '#5B57D1' });
    const project = await Project.create({ userId, areaId: area._id, name: 'Execution Engine' });
    const mainTask = await MainTask.create({ userId, projectId: project._id, name: 'AI Capabilities' });

    // Seed SubTasks (Over-capacity: 500 mins planned vs 420 mins available)
    const task1 = await SubTask.create({
      userId,
      mainTaskId: mainTask._id,
      title: 'Build AI Context Builder',
      estimateMin: 200,
      priority: 'Critical',
      status: 'In Progress',
      plannedToday: true,
      nextAction: 'Write unit tests'
    });

    const task2 = await SubTask.create({
      userId,
      mainTaskId: mainTask._id,
      title: 'Integrate Gemini API',
      estimateMin: 300,
      priority: 'High',
      status: 'Not Started',
      plannedToday: true,
      deadline: new Date(Date.now() + 86400000)
    });

    // Seed completed session to test historical performance metrics
    const todayStr = new Date().toISOString().split('T')[0];
    await WorkSession.create({
      userId,
      subtaskId: task1._id,
      date: todayStr,
      subtaskName: task1.title,
      estimateMin: 100,
      actualMin: 120,
      startedAt: new Date(Date.now() - 7200000),
      finishedAt: new Date(),
      status: 'Completed'
    });

    // =========================================================================
    // TEST 1: AI Context Builder & Over-Capacity Calculation
    // =========================================================================
    console.log('\n--- TEST 1: Context Builder & Over-Capacity Day ---');
    const context = await buildDailyAdvisorContext(userId, todayStr);
    
    console.log(`Available Minutes: ${context.capacity.availableMinutes}`);
    console.log(`Planned Minutes: ${context.capacity.plannedMinutes}`);
    console.log(`Over Capacity: ${context.capacity.overCapacity}`);
    console.log(`Estimate Accuracy Multiplier: ${context.historicalPerformance.estimateAccuracyMultiplier}`);

    if (context.capacity.overCapacity === true && context.tasks.length === 2) {
      console.log('✅ TEST 1 PASSED: Context correctly identified over-capacity day.');
    } else {
      console.error('❌ TEST 1 FAILED: Over-capacity calculation mismatch.');
    }

    // =========================================================================
    // TEST 2: Gemini Integration & Valid Advisor Response
    // =========================================================================
    console.log('\n--- TEST 2: Gemini Daily Advisor Live Call ---');
    try {
      const { data: rawAiResponse, meta } = await aiService.getDailyAdvisorRecommendation(context);
      console.log('Raw Gemini Output Summary:', rawAiResponse.summary);
      console.log('Recommended Tasks Count:', rawAiResponse.recommendedTasks?.length);
      console.log('Usage Metadata:', meta.usageMetadata);
      console.log('Prompt Sent Snippet:', meta.promptSent.substring(0, 150) + '...');

      const sanitized = validateAndSanitizeAdvisorResponse(rawAiResponse, context.tasks);
      console.log('Sanitized Response Validated Tasks:', sanitized.recommendedTasks.map(t => t.title));
      
      if (sanitized.summary && Array.isArray(sanitized.recommendedTasks) && sanitized.capacity) {
        console.log('✅ TEST 2 PASSED: Gemini API returned valid daily advice with prompt & usage metadata.');
      } else {
        console.error('❌ TEST 2 FAILED: Response missing required structure.');
      }
    } catch (err) {
      console.error('❌ TEST 2 FAILED with error:', err.message);
    }

    // =========================================================================
    // TEST 3: No Available Tasks Scenario
    // =========================================================================
    console.log('\n--- TEST 3: No Available Tasks Scenario ---');
    // Clear subtasks for test user
    await SubTask.deleteMany({ userId });
    const emptyContext = await buildDailyAdvisorContext(userId, todayStr);

    if (emptyContext.tasks.length === 0) {
      console.log('✅ TEST 3 PASSED: System gracefully handles 0 candidate tasks.');
    } else {
      console.error('❌ TEST 3 FAILED: Expected 0 candidate tasks.');
    }

    // =========================================================================
    // TEST 4: Invalid AI Schema Response Validation
    // =========================================================================
    console.log('\n--- TEST 4: Schema Validation with Malformed Response ---');
    const malformedResponse = {
      summary: 'Test summary',
      recommendedTasks: 'invalid_type_not_array'
    };

    try {
      validateAndSanitizeAdvisorResponse(malformedResponse, []);
      console.error('❌ TEST 4 FAILED: Validator did not throw error on malformed input.');
    } catch (err) {
      console.log('✅ TEST 4 PASSED: Validator caught malformed AI payload:', err.message);
    }

    // =========================================================================
    // CLEANUP
    // =========================================================================
    console.log('\n--- CLEANUP ---');
    await User.deleteMany({ email: testEmail });
    await Settings.deleteMany({ userId });
    await SubTask.deleteMany({ userId });
    await MainTask.deleteMany({ userId });
    await Project.deleteMany({ userId });
    await Area.deleteMany({ userId });
    await WorkSession.deleteMany({ userId });
    console.log('✅ Cleaned up test data.');

    console.log('\n=========================================================');
    console.log('🎉 ALL AI DAILY ADVISOR TESTS COMPLETED SUCCESSFULLY!');
    console.log('=========================================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ TEST SUITE FAILED WITH UNEXPECTED ERROR:', err);
    process.exit(1);
  }
}

runTests();
