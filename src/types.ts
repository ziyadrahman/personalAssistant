export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';
export type Status = 'Not Started' | 'In Progress' | 'Paused' | 'Completed';
export type Energy = 'High' | 'Medium' | 'Low';

export interface Area {
  id: string;
  name: string;
  color: string;
}

export interface Project {
  id: string;
  areaId: string;
  name: string;
}

export interface MainTask {
  id: string;
  projectId: string;
  name: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Subtask {
  id: string;
  mainTaskId: string;
  title: string;
  description: string;
  estimateMin: number;
  priority: Priority;
  status: Status;
  tags: string[];
  deadline: string | null;
  energy: Energy;
  context: string;
  nextAction: string;
  checklist: ChecklistItem[];
  plannedToday: boolean;
  plannedTomorrow?: boolean;
  order: number;
  tomorrowOrder?: number;
  /** Accumulated worked milliseconds for the current day. */
  workedMs: number;
}

export interface Session {
  id: string;
  subtaskId: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
  areaName: string;
  projectName: string;
  mainTaskName: string;
  subtaskName: string;
  estimateMin: number;
  actualMin: number;
  /** ms epoch */
  startedAt: number;
  finishedAt: number;
  status?: 'Completed' | 'Paused' | 'Skipped' | 'In Progress';
  notes: string;
}

export type TimerStatus = 'idle' | 'running' | 'paused';

export interface Timer {
  subtaskId: string | null;
  status: TimerStatus;
  /** epoch ms when the current running segment started */
  segmentStart: number | null;
  /** ms accumulated in previous segments of this sitting */
  accumulatedMs: number;
  /** epoch ms of the very first start of this task today */
  firstStartedAt: number | null;
}

export interface ActiveTimerData {
  subtaskId: string | null;
  status: 'idle' | 'running' | 'paused';
  segmentStart?: string | number | null;
  accumulatedMs?: number;
  firstStartedAt?: string | number | null;
}

export interface Settings {
  userName: string;
  /** minutes from midnight */
  dayStartMin: number;
  availableHours: number;
  tomorrowDayStartMin?: number;
  tomorrowAvailableHours?: number;
  autoStartNext: boolean;
  breakEveryMin: number;
  breakLengthMin: number;
  soundOnFinish: boolean;
  activeTimer?: ActiveTimerData;
}

export interface AIMeta {
  model: string;
  promptSent: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

export interface RecommendedTask {
  subTaskId: string;
  title?: string;
  reason: string;
  suggestedOrder: number;
  estimatedMinutes: number;
}

export interface DailyAdvisorData {
  summary: string;
  recommendedTasks: RecommendedTask[];
  capacity: {
    availableMinutes: number;
    plannedMinutes: number;
    overCapacity: boolean;
  };
  warnings: string[];
  insights: string[];
  _meta?: AIMeta;
}

export interface RemoteJob {
  id: number;
  url: string;
  jobSlug: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
}