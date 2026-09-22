# 🎯 User Profile, Working Patterns & Goal Prioritization Context

> **Generated on:** 2026-09-19T18:20:54.710Z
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

- **Database Connected:** ✅ Active MongoDB Connection
- **Total Areas:** 10
- **Total Active Projects:** 0 / 21
- **Total Tasks:** 103 total (72 completed, 31 open)
- **High-Priority Bottlenecks:** 4 urgent open subtasks
- **Tracked Focus Time:** 43.8 total hours recorded
- **Peak Focus Window:** 7 PM (10 sessions)

---

## 3. 📂 Active Areas & Projects

### Area: Business (Color: #5B57D1)
  - **Project:** Boutique Website
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** test
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** Tech Brand
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Freelance (Color: #2F6FB0)
  - **Project:** Sales
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** Cannery Culture
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** Sales
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** HOK
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** Marketing
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Career (Color: #B4700F)
  - **Project:** Remote Jobs
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** Job Search
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** UAE Job Search
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Inbox (Color: #8A8A85)
  - **Project:** Unsorted
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** planning with Claude
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Personal Brand (Color: #2aea50)
  - **Project:** Codenzic Contents
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** WorkFromAnywhere
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None
  - **Project:** personal content
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Saffron (Color: #8B5CF6)
  - **Project:** Operations ease- DRIP Matrix -I
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Core Work (Color: #5B57D1)
  - **Project:** Execution Engine
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Core Work (Color: #5B57D1)
  - **Project:** Execution Engine
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Core Work (Color: #5B57D1)
  - **Project:** Execution Engine
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

### Area: Productivity (Color: #8B5CF6)
  - **Project:** AI Tool Development
    - Status: `Active` | Priority: `Medium`
    - Objective: Not specified
    - Target Date: None

---

## 4. ⚡ High-Priority Open Tasks & Bottlenecks


- [ ] **Integrate Gemini API**
  - Priority: `High` | Energy: `Medium` | Est: 300m | Worked: 0m
  - Context: Deep Work
  - Next Action: None specified


- [ ] **Integrate Gemini API**
  - Priority: `High` | Energy: `Medium` | Est: 300m | Worked: 0m
  - Context: Deep Work
  - Next Action: None specified


- [ ] **Integrate Gemini API**
  - Priority: `High` | Energy: `Medium` | Est: 300m | Worked: 0m
  - Context: Deep Work
  - Next Action: None specified


- [ ] **create ai video**
  - Priority: `High` | Energy: `Medium` | Est: 30m | Worked: 0m
  - Context: Deep Work
  - Next Action: None specified


---

## 5. 📅 Recent Daily Reflections & Blockers


- **Date: 2026-09-15**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 6


- **Date: 2026-09-14**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 6


- **Date: 2026-09-05**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 8


- **Date: 2026-09-03**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 9


- **Date: 2026-09-02**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 9


- **Date: 2026-08-02**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 0


- **Date: 2026-08-01**
  - Daily Goal: N/A
  - Energy Rating: N/A
  - Blockers / Notes: None recorded
  - Planned Tasks Count: 5


---

## 6. 🤖 Prompt to Paste into Claude

Copy and paste the following prompt to Claude along with this document:

```text
Hi Claude, I am sharing my personal execution system data, database schema, active projects, and working patterns above.

Based on this information:
1. Help me prioritize my top 3 goals for the coming week.
2. Identify any potential bottlenecks or burnout risks based on my open high-energy tasks and working patterns.
3. Suggest a realistic daily schedule framework aligned with my peak focus hours.
```
