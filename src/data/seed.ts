import { Area, MainTask, Project, Session, Settings, Subtask } from '../types';
import { isoDate } from '../lib/time';

export const areas: Area[] = [
{ id: 'a-business', name: 'Business', color: '#5B57D1' },
{ id: 'a-freelance', name: 'Freelance', color: '#2F6FB0' },
{ id: 'a-career', name: 'Career', color: '#B4700F' },
{ id: 'a-startup', name: 'Startup', color: '#3F7D58' },
{ id: 'a-inbox', name: 'Inbox', color: '#8A8A85' }];


export const projects: Project[] = [
{ id: 'p-boutique', areaId: 'a-business', name: 'Boutique Website' },
{ id: 'p-cannery', areaId: 'a-freelance', name: 'Cannery Culture' },
{ id: 'p-remote', areaId: 'a-career', name: 'Remote Jobs' },
{ id: 'p-saas', areaId: 'a-startup', name: 'SaaS' },
{ id: 'p-inbox', areaId: 'a-inbox', name: 'Unsorted' }];


export const mainTasks: MainTask[] = [
{ id: 'm-homepage', projectId: 'p-boutique', name: 'Homepage' },
{ id: 'm-catalog', projectId: 'p-boutique', name: 'Catalog' },
{ id: 'm-payment', projectId: 'p-cannery', name: 'Payment' },
{ id: 'm-handover', projectId: 'p-cannery', name: 'Handover' },
{ id: 'm-resume', projectId: 'p-remote', name: 'Resume' },
{ id: 'm-outreach', projectId: 'p-remote', name: 'Outreach' },
{ id: 'm-landing', projectId: 'p-saas', name: 'Landing Page' },
{ id: 'm-onboarding', projectId: 'p-saas', name: 'Onboarding' },
{ id: 'm-inbox', projectId: 'p-inbox', name: 'Quick Capture' }];


/** Where quick-captured tasks land until they're filed. */
export const INBOX_MAIN_TASK_ID = 'm-inbox';

let seq = 0;
const uid = () => `s-${++seq}`;

function make(p: Partial<Subtask> & Pick<Subtask, 'mainTaskId' | 'title' | 'estimateMin'>): Subtask {
  return {
    id: uid(),
    description: '',
    priority: 'Medium',
    status: 'Not Started',
    tags: [],
    deadline: null,
    energy: 'Medium',
    context: 'Deep Work',
    nextAction: '',
    checklist: [],
    plannedToday: false,
    order: seq,
    workedMs: 0,
    ...p
  };
}

export const subtasks: Subtask[] = [
make({
  mainTaskId: 'm-homepage',
  title: 'Design Hero Section',
  description:
  'Lay out the hero: headline, sub-headline, primary CTA and the lookbook image. Ship a desktop composition first, then confirm the mobile stack.',
  estimateMin: 75,
  priority: 'Critical',
  tags: ['design', 'figma'],
  deadline: isoDate(new Date(Date.now() + 86400000)),
  energy: 'High',
  context: 'Deep Work',
  nextAction: 'Open the Figma file and duplicate the hero frame',
  plannedToday: true,
  checklist: [
  { id: 'c1', text: 'Headline + sub-headline copy locked', done: false },
  { id: 'c2', text: 'Hero image cropped at 3:2', done: false },
  { id: 'c3', text: 'Primary CTA states (default / hover)', done: false },
  { id: 'c4', text: 'Mobile stack verified', done: false }]

}),
make({
  mainTaskId: 'm-homepage',
  title: 'Call Client — Homepage direction',
  description: 'Walk through the two hero directions and get a decision so build can start.',
  estimateMin: 20,
  priority: 'Critical',
  tags: ['call'],
  energy: 'Medium',
  context: 'Calls',
  nextAction: 'Dial at 10:00, share the two boards',
  plannedToday: true,
  checklist: [
  { id: 'c1', text: 'Confirm direction A or B', done: false },
  { id: 'c2', text: 'Get final logo asset', done: false }]

}),
make({
  mainTaskId: 'm-catalog',
  title: 'Build product grid component',
  description: 'Responsive 3-up grid with hover quick-view.',
  estimateMin: 90,
  priority: 'High',
  tags: ['build'],
  energy: 'High',
  context: 'Deep Work',
  nextAction: 'Scaffold ProductGrid.tsx'
}),
make({
  mainTaskId: 'm-payment',
  title: 'Razorpay Testing',
  description:
  'Run the full sandbox matrix: success, failure, timeout and refund. Log the webhook payloads for each case.',
  estimateMin: 75,
  priority: 'Critical',
  tags: ['payments', 'qa'],
  deadline: isoDate(),
  energy: 'Medium',
  context: 'Deep Work',
  nextAction: 'Trigger the sandbox success flow',
  plannedToday: true,
  checklist: [
  { id: 'c1', text: 'Success payment + webhook', done: false },
  { id: 'c2', text: 'Failed card handling', done: false },
  { id: 'c3', text: 'Refund path', done: false }]

}),
make({
  mainTaskId: 'm-payment',
  title: 'Write payment failure copy',
  estimateMin: 30,
  priority: 'Medium',
  tags: ['copy'],
  energy: 'Low',
  context: 'Shallow Work',
  nextAction: 'Draft three error states'
}),
make({
  mainTaskId: 'm-handover',
  title: 'Record walkthrough video',
  estimateMin: 45,
  priority: 'Low',
  tags: ['admin'],
  energy: 'Low',
  context: 'Shallow Work',
  nextAction: 'Open Loom and script three beats'
}),
make({
  mainTaskId: 'm-resume',
  title: 'Update Experience',
  description: 'Rewrite the last two roles around outcomes, not responsibilities. Keep to one page.',
  estimateMin: 40,
  priority: 'High',
  tags: ['career'],
  deadline: isoDate(new Date(Date.now() + 3 * 86400000)),
  energy: 'Medium',
  context: 'Deep Work',
  nextAction: 'Rewrite the 2023–2025 bullet points',
  plannedToday: true,
  checklist: [
  { id: 'c1', text: 'Quantify two outcomes per role', done: false },
  { id: 'c2', text: 'Trim to a single page', done: false }]

}),
make({
  mainTaskId: 'm-outreach',
  title: 'Shortlist 10 remote roles',
  estimateMin: 35,
  priority: 'Medium',
  tags: ['career'],
  energy: 'Low',
  context: 'Shallow Work',
  nextAction: 'Filter the board for senior + remote'
}),
make({
  mainTaskId: 'm-landing',
  title: 'Write Copy',
  description: 'Hero, three value props, and a closing CTA. Voice: direct, no hype.',
  estimateMin: 60,
  priority: 'High',
  tags: ['copy', 'launch'],
  energy: 'High',
  context: 'Deep Work',
  nextAction: 'Draft five headline options',
  plannedToday: true,
  checklist: [
  { id: 'c1', text: 'Headline chosen', done: false },
  { id: 'c2', text: 'Three value props', done: false },
  { id: 'c3', text: 'Closing CTA', done: false }]

}),
make({
  mainTaskId: 'm-landing',
  title: 'Pricing table layout',
  estimateMin: 50,
  priority: 'Medium',
  tags: ['design'],
  energy: 'Medium',
  context: 'Deep Work',
  nextAction: 'Sketch two-tier layout'
}),
make({
  mainTaskId: 'm-onboarding',
  title: 'Map the first-run flow',
  estimateMin: 55,
  priority: 'High',
  tags: ['product'],
  energy: 'High',
  context: 'Deep Work',
  nextAction: 'List the five steps to first value'
}),
make({
  mainTaskId: 'm-onboarding',
  title: 'Empty state illustrations',
  estimateMin: 40,
  priority: 'Low',
  tags: ['design'],
  energy: 'Low',
  context: 'Shallow Work',
  nextAction: 'Pick an illustration style'
})];


export const settings: Settings = {
  userName: 'Ravi',
  dayStartMin: 10 * 60,
  availableHours: 8,
  autoStartNext: true,
  breakEveryMin: 120,
  breakLengthMin: 25,
  soundOnFinish: false
};

/* ---------- Historical sessions (last 21 days) ---------- */

const historyTemplates = [
{ area: 'Business', project: 'Boutique Website', main: 'Homepage', sub: 'Design Hero Section', est: 75 },
{ area: 'Business', project: 'Boutique Website', main: 'Catalog', sub: 'Product card states', est: 60 },
{ area: 'Freelance', project: 'Cannery Culture', main: 'Payment', sub: 'Razorpay integration', est: 90 },
{ area: 'Freelance', project: 'Cannery Culture', main: 'Handover', sub: 'Client status call', est: 30 },
{ area: 'Career', project: 'Remote Jobs', main: 'Resume', sub: 'Rewrite summary', est: 40 },
{ area: 'Career', project: 'Remote Jobs', main: 'Outreach', sub: 'Send 5 applications', est: 45 },
{ area: 'Startup', project: 'SaaS', main: 'Landing Page', sub: 'Wireframe sections', est: 70 },
{ area: 'Startup', project: 'SaaS', main: 'Onboarding', sub: 'Draft welcome emails', est: 50 }];


const notesPool = [
'Flow state after the first 15 minutes.',
'Underestimated the edge cases.',
'Interrupted once, recovered quickly.',
'Cleaner than expected — reused an old pattern.',
'Ran long on review, not on the work itself.',
''];


function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export const sessions: Session[] = (() => {
  const rand = seededRandom(42);
  const out: Session[] = [];
  let n = 0;
  for (let dayOffset = 21; dayOffset >= 1; dayOffset--) {
    const d = new Date();
    d.setDate(d.getDate() - dayOffset);
    if (d.getDay() === 0) continue;
    const count = 2 + Math.floor(rand() * 3);
    let cursor = 10 * 60 + Math.floor(rand() * 70);
    for (let i = 0; i < count; i++) {
      const t = historyTemplates[Math.floor(rand() * historyTemplates.length)];
      const drift = 0.75 + rand() * 0.6;
      const actual = Math.max(10, Math.round(t.est * drift / 5) * 5);
      const start = new Date(d);
      start.setHours(Math.floor(cursor / 60), Math.round(cursor % 60), 0, 0);
      const finish = new Date(start.getTime() + actual * 60000);
      out.push({
        id: `h-${++n}`,
        subtaskId: `h-${n}`,
        date: isoDate(d),
        areaName: t.area,
        projectName: t.project,
        mainTaskName: t.main,
        subtaskName: t.sub,
        estimateMin: t.est,
        actualMin: actual,
        startedAt: start.getTime(),
        finishedAt: finish.getTime(),
        notes: notesPool[Math.floor(rand() * notesPool.length)]
      });
      cursor += actual + 10 + Math.floor(rand() * 25);
    }
  }
  return out;
})();