require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const connectDB = require('../config/db');
const User = require('../models/User.model');
const Area = require('../models/Area.model');
const Project = require('../models/Project.model');
const MainTask = require('../models/MainTask.model');
const SubTask = require('../models/SubTask.model');
const WorkSession = require('../models/WorkSession.model');
const DailyPlan = require('../models/DailyPlan.model');

async function exportClaudeContext() {
  console.log('=======================================================');
  console.log('🚀 Generating Claude Context & Goal Prioritization Data');
  console.log('=======================================================');

  let dbConnected = false;
  try {
    await connectDB();
    dbConnected = true;
  } catch (err) {
    console.warn('⚠️ Could not connect to MongoDB. Generating template context from project models.');
  }

  let areas = [];
  let projects = [];
  let mainTasks = [];
  let subTasks = [];
  let workSessions = [];
  let dailyPlans = [];

  if (dbConnected) {
    try {
      areas = await Area.find({}).lean();
      projects = await Project.find({}).lean();
      mainTasks = await MainTask.find({}).lean();
      subTasks = await SubTask.find({}).lean();
      workSessions = await WorkSession.find({}).sort({ startedAt: -1 }).limit(100).lean();
      dailyPlans = await DailyPlan.find({}).sort({ date: -1 }).limit(30).lean();
    } catch (err) {
      console.error('Error querying MongoDB collections:', err.message);
    }
  }

  // --- Analytical Calculations ---
  const totalSubtasks = subTasks.length;
  const completedSubtasks = subTasks.filter(st => st.status === 'Completed' || st.status === 'DONE');
  const openSubtasks = subTasks.filter(st => st.status !== 'Completed' && st.status !== 'DONE');
  const highPrioritySubtasks = openSubtasks.filter(st => st.priority === 'High' || st.priority === 'URGENT');

  // Work Session Analysis
  let totalWorkedMin = 0;
  const hourDistribution = {};
  workSessions.forEach(ws => {
    totalWorkedMin += ws.actualMin || 0;
    if (ws.startedAt) {
      const hour = new Date(ws.startedAt).getHours();
      hourDistribution[hour] = (hourDistribution[hour] || 0) + 1;
    }
  });

  // Find Peak Working Hours
  let peakHour = 'N/A';
  let maxSessionsInHour = 0;
  Object.entries(hourDistribution).forEach(([hour, count]) => {
    if (count > maxSessionsInHour) {
      maxSessionsInHour = count;
      const h = parseInt(hour, 10);
      const ampm = h >= 12 ? 'PM' : 'AM';
      const formatted = `${h % 12 || 12} ${ampm}`;
      peakHour = `${formatted} (${count} sessions)`;
    }
  });

  // Build Markdown Document
  const now = new Date().toISOString();
  
  let markdown = `# 🎯 User Profile, Working Patterns & Goal Prioritization Context

> **Generated on:** ${now}
> **Purpose:** Share this document with Claude to get data-backed goal prioritization, daily planning advice, and focus optimization.

---

## 1. 🏗️ Project Architecture & Data Schema Overview

This system is built on **Node.js, Express, MongoDB (Mongoose), and React / Tailwind CSS**.

### Database Entity Structure:
- **Area**: Broad life domains (e.g. Work, Personal, Health, Finance).
- **Project**: High-level goals belonging to an Area with status (*Active*, *On Hold*, *Completed*), priority, target date, and core objective.
- **MainTask**: Primary deliverables under a Project.
- **SubTask**: Actionable tasks under a MainTask with priority, status, estimate vs. worked time, energy requirement (*High*, *Medium*, *Low*), and context.
- **WorkSession**: Execution history capturing actual time spent, start/end timestamps, focus score (1-5), and energy levels.
- **DailyPlan**: Daily allocation of planned subtasks, available hours, target day start, daily goals, and blocker notes.

---

## 2. 📊 Executive Summary & Working Patterns

- **Database Connected:** ${dbConnected ? '✅ Active MongoDB Connection' : '⚠️ Offline / Structural Template'}
- **Total Areas:** ${areas.length}
- **Total Active Projects:** ${projects.filter(p => p.status === 'Active').length} / ${projects.length}
- **Total Tasks:** ${totalSubtasks} total (${completedSubtasks.length} completed, ${openSubtasks.length} open)
- **High-Priority Bottlenecks:** ${highPrioritySubtasks.length} urgent open subtasks
- **Tracked Focus Time:** ${Math.round(totalWorkedMin / 60 * 10) / 10} total hours recorded
- **Peak Focus Window:** ${peakHour}

---

## 3. 📂 Active Areas & Projects

${areas.length > 0 ? areas.map(a => {
  const areaProjects = projects.filter(p => p.areaId && p.areaId.toString() === a._id.toString());
  return `### Area: ${a.name} (Color: ${a.color || 'N/A'})
${areaProjects.length > 0 ? areaProjects.map(p => `  - **Project:** ${p.name}
    - Status: \`${p.status || 'Active'}\` | Priority: \`${p.priority || 'Medium'}\`
    - Objective: ${p.objective || 'Not specified'}
    - Target Date: ${p.targetDate ? new Date(p.targetDate).toLocaleDateString() : 'None'}`).join('\n') : '  *(No active projects)*'}`;
}).join('\n\n') : `*(No database records found. Populate projects in your task planner to see live data here)*`}

---

## 4. ⚡ High-Priority Open Tasks & Bottlenecks

${highPrioritySubtasks.length > 0 ? highPrioritySubtasks.map(st => `
- [ ] **${st.title}**
  - Priority: \`${st.priority}\` | Energy: \`${st.energy || 'Medium'}\` | Est: ${st.estimateMin || 0}m | Worked: ${Math.round((st.workedMs || 0)/60000)}m
  - Context: ${st.context || 'General'}
  - Next Action: ${st.nextAction || 'None specified'}
`).join('\n') : `*(No high-priority open subtasks currently flagged)*`}

---

## 5. 📅 Recent Daily Reflections & Blockers

${dailyPlans.length > 0 ? dailyPlans.slice(0, 7).map(dp => `
- **Date: ${dp.date}**
  - Daily Goal: ${dp.dailyGoal || 'N/A'}
  - Energy Rating: ${dp.energyRating ? `${dp.energyRating}/5` : 'N/A'}
  - Blockers / Notes: ${dp.blockers || 'None recorded'}
  - Planned Tasks Count: ${dp.plannedSubtaskIds ? dp.plannedSubtaskIds.length : 0}
`).join('\n') : `*(No daily plans recorded yet)*`}

---

## 6. 🤖 Prompt to Paste into Claude

Copy and paste the following prompt to Claude along with this document:

\`\`\`text
Hi Claude, I am sharing my personal execution system data, database schema, active projects, and working patterns above.

Based on this information:
1. Help me prioritize my top 3 goals for the coming week.
2. Identify any potential bottlenecks or burnout risks based on my open high-energy tasks and working patterns.
3. Suggest a realistic daily schedule framework aligned with my peak focus hours.
\`\`\`
`;

  const outputPath = path.join(__dirname, '../../../claude_context.md');
  fs.writeFileSync(outputPath, markdown, 'utf8');
  console.log(`\n✅ Context document generated successfully!`);
  console.log(`📄 Saved to: ${outputPath}\n`);

  if (dbConnected) {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  exportClaudeContext().catch(err => {
    console.error('Fatal error exporting context:', err);
    process.exit(1);
  });
}

module.exports = exportClaudeContext;
