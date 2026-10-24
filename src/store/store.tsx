import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState } from
'react';
import * as seed from '../data/seed';
import { Area, MainTask, Priority, Project, Session, Settings, Subtask, Timer } from '../types';
import { isoDate, minutesFromEpoch } from '../lib/time';
import { api } from '../lib/api';

interface State {
  areas: Area[];
  projects: Project[];
  mainTasks: MainTask[];
  subtasks: Subtask[];
  sessions: Session[];
  settings: Settings;
  timer: Timer;
  /** Minutes from midnight when the first task of today actually started. */
  dayActualStartMin: number | null;
  /** Last active ISO date (yyyy-mm-dd) to detect day transitions */
  lastActiveDate: string;
  /** ISO date when evening planning was last saved */
  eveningPlanSavedDate?: string | null;
  /** Is initial API data loading */
  loading: boolean;
}

type Action =
{ type: 'SET_INITIAL_DATA'; payload: { areas: Area[]; projects: Project[]; mainTasks: MainTask[]; subtasks: Subtask[]; sessions: Session[]; settings: Settings } } |
{ type: 'START'; id: string } |
{ type: 'PAUSE' } |
{ type: 'RESUME' } |
{ type: 'FINISH'; notes?: string } |
{ type: 'SKIP' } |
{ type: 'TOGGLE_PLAN'; id: string } |
{ type: 'SET_PLAN'; ids: string[]; planned: boolean } |
{ type: 'TOGGLE_PLAN_TOMORROW'; id: string } |
{ type: 'SET_PLAN_TOMORROW'; ids: string[]; planned: boolean } |
{ type: 'MOVE_TOMORROW_ORDER'; id: string; direction: -1 | 1 } |
{ type: 'SAVE_EVENING_PLAN'; tomorrowDayStartMin?: number; tomorrowAvailableHours?: number } |
{ type: 'CHECK_DATE_ROLLOVER' } |
{ type: 'FORCE_ROLLOVER_TOMORROW' } |
{ type: 'UPDATE_SUBTASK'; id: string; patch: Partial<Subtask> } |
{ type: 'UPDATE_AREA'; id: string; patch: Partial<Area> } |
{ type: 'UPDATE_PROJECT'; id: string; patch: Partial<Project> } |
{ type: 'UPDATE_MAIN_TASK'; id: string; patch: Partial<MainTask> } |
{ type: 'ADD_AREA'; area: Area } |
{ type: 'ADD_SUBTASK'; subtask: Subtask } |
{ type: 'ADD_PROJECT'; project: Project; mainTask: MainTask } |
{ type: 'ADD_MAIN_TASK'; mainTask: MainTask } |
{ type: 'TOGGLE_CHECK'; id: string; itemId: string } |
{ type: 'MOVE_ORDER'; id: string; direction: -1 | 1 } |
{ type: 'UPDATE_SETTINGS'; patch: Partial<Settings> } |
{ type: 'UPDATE_SESSION'; id: string; patch: Partial<Session> } |
{ type: 'DELETE_SESSION'; id: string } |
{ type: 'DELETE_AREA'; id: string } |
{ type: 'DELETE_PROJECT'; id: string } |
{ type: 'DELETE_MAIN_TASK'; id: string } |
{ type: 'DELETE_SUBTASK'; id: string } |
{ type: 'RESET_DAY' };

const initialState: State = {
  areas: [],
  projects: [],
  mainTasks: [],
  subtasks: [],
  sessions: [],
  settings: seed.settings,
  timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null },
  dayActualStartMin: null,
  lastActiveDate: isoDate(),
  loading: true
};

function elapsedOf(timer: Timer, now: number): number {
  if (timer.status === 'running' && timer.segmentStart) {
    return timer.accumulatedMs + (now - timer.segmentStart);
  }
  return timer.accumulatedMs;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET_INITIAL_DATA': {
      const active = action.payload.settings?.activeTimer;
      let restoredTimer = state.timer;
      if (active && active.subtaskId && (active.status === 'running' || active.status === 'paused')) {
        const subtaskIdStr = typeof active.subtaskId === 'object' && active.subtaskId !== null ? ((active.subtaskId as any)._id || (active.subtaskId as any).id) : String(active.subtaskId);
        const subtaskExists = action.payload.subtasks.some((s) => s.id === subtaskIdStr);
        if (subtaskExists) {
          restoredTimer = {
            subtaskId: subtaskIdStr,
            status: active.status as 'running' | 'paused',
            segmentStart: active.segmentStart ? new Date(active.segmentStart).getTime() : null,
            accumulatedMs: active.accumulatedMs || 0,
            firstStartedAt: active.firstStartedAt ? new Date(active.firstStartedAt).getTime() : null
          };
        }
      }
      const sanitizedSessions = (action.payload.sessions || []).map((s) => {
        if (s.startedAt && s.finishedAt && s.startedAt > 0 && s.finishedAt >= s.startedAt) {
          const diffMs = s.finishedAt - s.startedAt;
          const diffMin = Math.round(diffMs / 60000);
          if (diffMs <= 120000 && s.actualMin > 10 && diffMin <= 2) {
            return { ...s, actualMin: Math.max(1, diffMin) };
          }
        }
        return s;
      });
      return {
        ...state,
        areas: action.payload.areas,
        projects: action.payload.projects,
        mainTasks: action.payload.mainTasks,
        subtasks: action.payload.subtasks,
        sessions: sanitizedSessions,
        settings: action.payload.settings ? { ...state.settings, ...action.payload.settings } : state.settings,
        timer: restoredTimer,
        loading: false
      };
    }
    case 'START': {
      const now = Date.now();
      let next = state;
      let sessions = state.sessions;

      // If another task was currently running, close its active work session segment first
      if (state.timer.subtaskId && state.timer.subtaskId !== action.id) {
        const prevId = state.timer.subtaskId;
        const prevTask = state.subtasks.find((s) => s.id === prevId);
        const segStart = state.timer.segmentStart ?? now;
        const sessionMs = state.timer.status === 'running' ? Math.max(0, now - segStart) : 0;
        const totalWorked = state.timer.accumulatedMs + sessionMs;

        if (prevTask && sessionMs > 0) {
          const sessionActualMin = Math.max(1, Math.round(sessionMs / 60000));
          const meta = describe(state, prevTask);
          const session: Session = {
            id: `sess-${now}`,
            subtaskId: prevId,
            date: isoDate(),
            areaName: meta.area,
            projectName: meta.project,
            mainTaskName: meta.mainTask,
            subtaskName: prevTask.title,
            estimateMin: prevTask.estimateMin,
            actualMin: sessionActualMin,
            startedAt: segStart,
            finishedAt: now,
            status: 'Paused',
            notes: 'Paused session'
          };
          sessions = [session, ...sessions];
        }

        next = {
          ...state,
          sessions,
          subtasks: state.subtasks.map((s) =>
            s.id === prevId
              ? { ...s, workedMs: totalWorked, status: s.status === 'Completed' ? s.status : 'Paused' }
              : s
          )
        };
      }

      const target = next.subtasks.find((s) => s.id === action.id);
      const targetWorkedMs = target ? target.workedMs : 0;

      return {
        ...next,
        subtasks: next.subtasks.map((s) =>
          s.id === action.id ? { ...s, status: 'In Progress', plannedToday: true } : s
        ),
        timer: {
          subtaskId: action.id,
          status: 'running',
          segmentStart: now,
          accumulatedMs: targetWorkedMs,
          firstStartedAt: state.timer.subtaskId === action.id ? state.timer.firstStartedAt ?? now : now
        },
        dayActualStartMin: state.dayActualStartMin ?? minutesFromEpoch(now)
      };
    }
    case 'PAUSE': {
      if (state.timer.status !== 'running') return state;
      const now = Date.now();
      const id = state.timer.subtaskId;
      if (!id) return state;

      const segStart = state.timer.segmentStart ?? now;
      const sessionMs = Math.max(0, now - segStart);
      const sessionActualMin = Math.max(1, Math.round(sessionMs / 60000));

      const task = state.subtasks.find((s) => s.id === id);
      let sessions = state.sessions;

      if (task) {
        const meta = describe(state, task);
        const session: Session = {
          id: `sess-${now}`,
          subtaskId: id,
          date: isoDate(),
          areaName: meta.area,
          projectName: meta.project,
          mainTaskName: meta.mainTask,
          subtaskName: task.title,
          estimateMin: task.estimateMin,
          actualMin: sessionActualMin,
          startedAt: segStart,
          finishedAt: now,
          status: 'Paused',
          notes: 'Paused session'
        };
        sessions = [session, ...sessions];
      }

      const totalWorked = (task ? task.workedMs : 0) + sessionMs;

      return {
        ...state,
        sessions,
        subtasks: state.subtasks.map((s) =>
          s.id === id ? { ...s, status: 'Paused', workedMs: totalWorked } : s
        ),
        timer: { ...state.timer, status: 'paused', accumulatedMs: totalWorked, segmentStart: null }
      };
    }
    case 'RESUME': {
      if (state.timer.status !== 'paused' || !state.timer.subtaskId) return state;
      const now = Date.now();
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          s.id === state.timer.subtaskId ? { ...s, status: 'In Progress' } : s
        ),
        timer: { ...state.timer, status: 'running', segmentStart: now }
      };
    }
    case 'FINISH': {
      const id = state.timer.subtaskId;
      if (!id) return state;
      const now = Date.now();
      const task = state.subtasks.find((s) => s.id === id);
      if (!task) return state;

      const isRunning = state.timer.status === 'running';
      const segStart = state.timer.segmentStart ?? now;
      const sessionMs = isRunning ? Math.max(0, now - segStart) : 0;
      const totalWorkedMs = task.workedMs + sessionMs;
      const meta = describe(state, task);

      let sessions = state.sessions;

      if (isRunning) {
        const sessionActualMin = Math.max(1, Math.round(sessionMs / 60000));
        const session: Session = {
          id: `sess-${now}`,
          subtaskId: id,
          date: isoDate(),
          areaName: meta.area,
          projectName: meta.project,
          mainTaskName: meta.mainTask,
          subtaskName: task.title,
          estimateMin: task.estimateMin,
          actualMin: sessionActualMin,
          startedAt: segStart,
          finishedAt: now,
          status: 'Completed',
          notes: action.notes ?? ''
        };
        sessions = [session, ...sessions];
      } else {
        const pausedSessionIdx = sessions.findIndex((s) => s.subtaskId === id && s.status === 'Paused');
        if (pausedSessionIdx !== -1) {
          sessions = sessions.map((s, idx) =>
            idx === pausedSessionIdx ? { ...s, status: 'Completed' as const, notes: action.notes || s.notes } : s
          );
        } else {
          const session: Session = {
            id: `sess-${now}`,
            subtaskId: id,
            date: isoDate(),
            areaName: meta.area,
            projectName: meta.project,
            mainTaskName: meta.mainTask,
            subtaskName: task.title,
            estimateMin: task.estimateMin,
            actualMin: Math.max(1, Math.round(totalWorkedMs / 60000)),
            startedAt: now - Math.max(60000, totalWorkedMs),
            finishedAt: now,
            status: 'Completed',
            notes: action.notes ?? ''
          };
          sessions = [session, ...sessions];
        }
      }

      const subtasks = state.subtasks.map((s) =>
        s.id === id ? { ...s, status: 'Completed' as const, workedMs: totalWorkedMs } : s
      );
      const nextTask = state.settings.autoStartNext ? findNext(subtasks, id) : null;
      if (nextTask) {
        return {
          ...state,
          subtasks: subtasks.map((s) => (s.id === nextTask.id ? { ...s, status: 'In Progress' as const } : s)),
          sessions,
          timer: {
            subtaskId: nextTask.id,
            status: 'running',
            segmentStart: now,
            accumulatedMs: nextTask.workedMs,
            firstStartedAt: now
          }
        };
      }
      return {
        ...state,
        subtasks,
        sessions,
        timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null }
      };
    }
    case 'SKIP': {
      const id = state.timer.subtaskId;
      if (!id) return state;
      const now = Date.now();
      const task = state.subtasks.find((s) => s.id === id);
      let sessions = state.sessions;
      const isRunning = state.timer.status === 'running';
      const segStart = state.timer.segmentStart ?? now;
      const sessionMs = isRunning ? Math.max(0, now - segStart) : 0;
      const totalWorkedMs = (task ? task.workedMs : 0) + sessionMs;

      if (task && sessionMs > 0) {
        const sessionActualMin = Math.max(1, Math.round(sessionMs / 60000));
        const meta = describe(state, task);
        const session: Session = {
          id: `sess-${now}`,
          subtaskId: id,
          date: isoDate(),
          areaName: meta.area,
          projectName: meta.project,
          mainTaskName: meta.mainTask,
          subtaskName: task.title,
          estimateMin: task.estimateMin,
          actualMin: sessionActualMin,
          startedAt: segStart,
          finishedAt: now,
          status: 'Skipped',
          notes: 'Skipped session'
        };
        sessions = [session, ...sessions];
      }

      const subtasks = state.subtasks.map((s) =>
        s.id === id ? { ...s, status: 'Paused' as const, workedMs: totalWorkedMs } : s
      );
      const nextTask = findNext(subtasks, id);
      if (!nextTask) {
        return {
          ...state,
          sessions,
          subtasks,
          timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null }
        };
      }
      return {
        ...state,
        sessions,
        subtasks: subtasks.map((s) => (s.id === nextTask.id ? { ...s, status: 'In Progress' as const } : s)),
        timer: {
          subtaskId: nextTask.id,
          status: 'running',
          segmentStart: now,
          accumulatedMs: nextTask.workedMs,
          firstStartedAt: now
        }
      };
    }
    case 'TOGGLE_PLAN':
      return {
        ...state,
        subtasks: state.subtasks.map((s) => (s.id === action.id ? { ...s, plannedToday: !s.plannedToday } : s))
      };
    case 'SET_PLAN':
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          action.ids.includes(s.id) ? { ...s, plannedToday: action.planned } : s
        )
      };
    case 'TOGGLE_PLAN_TOMORROW':
      return {
        ...state,
        subtasks: state.subtasks.map((s) => (s.id === action.id ? { ...s, plannedTomorrow: !s.plannedTomorrow } : s))
      };
    case 'SET_PLAN_TOMORROW':
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          action.ids.includes(s.id) ? { ...s, plannedTomorrow: action.planned } : s
        )
      };
    case 'MOVE_TOMORROW_ORDER': {
      const plannedTom = state.subtasks
        .filter((s) => s.plannedTomorrow)
        .sort((a, b) => (a.tomorrowOrder ?? a.order) - (b.tomorrowOrder ?? b.order));
      const idx = plannedTom.findIndex((s) => s.id === action.id);
      const swapIdx = idx + action.direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= plannedTom.length) return state;

      const reordered = [...plannedTom];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);

      const orderMap = new Map(reordered.map((item, index) => [item.id, index + 1]));

      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          orderMap.has(s.id) ? { ...s, tomorrowOrder: orderMap.get(s.id)! } : s
        )
      };
    }
    case 'SAVE_EVENING_PLAN': {
      const patchSettings: Partial<Settings> = {};
      if (action.tomorrowDayStartMin !== undefined) patchSettings.tomorrowDayStartMin = action.tomorrowDayStartMin;
      if (action.tomorrowAvailableHours !== undefined) patchSettings.tomorrowAvailableHours = action.tomorrowAvailableHours;
      return {
        ...state,
        settings: { ...state.settings, ...patchSettings },
        eveningPlanSavedDate: isoDate()
      };
    }
    case 'CHECK_DATE_ROLLOVER':
    case 'FORCE_ROLLOVER_TOMORROW': {
      const todayIso = isoDate();
      const needsRollover = action.type === 'FORCE_ROLLOVER_TOMORROW' || state.lastActiveDate < todayIso;
      if (!needsRollover) return state;

      const hasTomorrowPlan = state.subtasks.some((s) => s.plannedTomorrow);

      const updatedSubtasks = state.subtasks.map((s) => {
        if (hasTomorrowPlan) {
          const isTomorrowPlanned = !!s.plannedTomorrow;
          return {
            ...s,
            plannedToday: isTomorrowPlanned,
            plannedTomorrow: false,
            order: isTomorrowPlanned ? (s.tomorrowOrder ?? s.order) : s.order,
            workedMs: s.status === 'Completed' ? s.workedMs : 0,
            status: s.status === 'Completed' ? ('Completed' as const) : ('Not Started' as const)
          };
        } else {
          return {
            ...s,
            workedMs: s.status === 'Completed' ? s.workedMs : 0,
            status: s.status === 'Completed' ? ('Completed' as const) : ('Not Started' as const)
          };
        }
      });

      const nextDayStartMin = state.settings.tomorrowDayStartMin ?? state.settings.dayStartMin;
      const nextAvailableHours = state.settings.tomorrowAvailableHours ?? state.settings.availableHours;

      return {
        ...state,
        subtasks: updatedSubtasks,
        settings: {
          ...state.settings,
          dayStartMin: nextDayStartMin,
          availableHours: nextAvailableHours,
          tomorrowDayStartMin: undefined,
          tomorrowAvailableHours: undefined
        },
        timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null },
        dayActualStartMin: null,
        lastActiveDate: todayIso
      };
    }
    case 'UPDATE_SUBTASK':
      return {
        ...state,
        subtasks: state.subtasks.map((s) => (s.id === action.id ? { ...s, ...action.patch } : s))
      };
    case 'UPDATE_AREA':
      return {
        ...state,
        areas: state.areas.map((a) => (a.id === action.id ? { ...a, ...action.patch } : a)),
        projects: action.patch.id
          ? state.projects.map((p) => (p.areaId === action.id ? { ...p, areaId: action.patch.id! } : p))
          : state.projects
      };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)),
        mainTasks: action.patch.id
          ? state.mainTasks.map((m) => (m.projectId === action.id ? { ...m, projectId: action.patch.id! } : m))
          : state.mainTasks
      };
    case 'UPDATE_MAIN_TASK':
      return {
        ...state,
        mainTasks: state.mainTasks.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
        subtasks: action.patch.id
          ? state.subtasks.map((s) => (s.mainTaskId === action.id ? { ...s, mainTaskId: action.patch.id! } : s))
          : state.subtasks
      };
    case 'ADD_AREA':
      return { ...state, areas: [...state.areas, action.area] };
    case 'ADD_SUBTASK':
      return { ...state, subtasks: [action.subtask, ...state.subtasks] };
    case 'ADD_PROJECT':
      return {
        ...state,
        projects: [...state.projects, action.project],
        mainTasks: [...state.mainTasks, action.mainTask]
      };
    case 'ADD_MAIN_TASK':
      return {
        ...state,
        mainTasks: [...state.mainTasks, action.mainTask]
      };
    case 'DELETE_AREA': {
      const areaId = action.id;
      const projectIds = state.projects.filter((p) => p.areaId === areaId).map((p) => p.id);
      const mainTaskIds = state.mainTasks.filter((m) => projectIds.includes(m.projectId)).map((m) => m.id);
      return {
        ...state,
        areas: state.areas.filter((a) => a.id !== areaId),
        projects: state.projects.filter((p) => p.areaId !== areaId),
        mainTasks: state.mainTasks.filter((m) => !projectIds.includes(m.projectId)),
        subtasks: state.subtasks.filter((s) => !mainTaskIds.includes(s.mainTaskId))
      };
    }
    case 'DELETE_PROJECT': {
      const projectId = action.id;
      const mainTaskIds = state.mainTasks.filter((m) => m.projectId === projectId).map((m) => m.id);
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== projectId),
        mainTasks: state.mainTasks.filter((m) => m.projectId !== projectId),
        subtasks: state.subtasks.filter((s) => !mainTaskIds.includes(s.mainTaskId))
      };
    }
    case 'DELETE_MAIN_TASK': {
      const mainTaskId = action.id;
      return {
        ...state,
        mainTasks: state.mainTasks.filter((m) => m.id !== mainTaskId),
        subtasks: state.subtasks.filter((s) => s.mainTaskId !== mainTaskId)
      };
    }
    case 'DELETE_SUBTASK': {
      return {
        ...state,
        subtasks: state.subtasks.filter((s) => s.id !== action.id)
      };
    }
    case 'TOGGLE_CHECK':
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          s.id === action.id
            ? {
                ...s,
                checklist: s.checklist.map((c) => (c.id === action.itemId ? { ...c, done: !c.done } : c))
              }
            : s
        )
      };
    case 'MOVE_ORDER': {
      const planned = state.subtasks
        .filter((s) => s.plannedToday)
        .sort((a, b) => a.order - b.order);
      const idx = planned.findIndex((s) => s.id === action.id);
      const swapIdx = idx + action.direction;
      if (idx < 0 || swapIdx < 0 || swapIdx >= planned.length) return state;

      const reordered = [...planned];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(swapIdx, 0, moved);

      const orderMap = new Map(reordered.map((item, index) => [item.id, index + 1]));

      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
          orderMap.has(s.id) ? { ...s, order: orderMap.get(s.id)! } : s
        )
      };
    }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'UPDATE_SESSION':
      return {
        ...state,
        sessions: state.sessions.map((s) => (s.id === action.id ? { ...s, ...action.patch } : s))
      };
    case 'DELETE_SESSION':
      return {
        ...state,
        sessions: state.sessions.filter((s) => s.id !== action.id)
      };
    case 'RESET_DAY':
      return {
        ...state,
        subtasks: state.subtasks.map((s) => ({
          ...s,
          workedMs: 0,
          status: s.status === 'Completed' ? 'Completed' : 'Not Started'
        })),
        timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null },
        dayActualStartMin: null
      };
    default:
      return state;
  }
}

function findNext(subtasks: Subtask[], afterId: string): Subtask | null {
  const planned = subtasks.filter((s) => s.plannedToday).sort((a, b) => a.order - b.order);
  const idx = planned.findIndex((s) => s.id === afterId);
  for (let i = idx + 1; i < planned.length; i++) {
    if (planned[i].status !== 'Completed') return planned[i];
  }
  for (let i = 0; i < planned.length; i++) {
    if (planned[i].status !== 'Completed' && planned[i].id !== afterId) return planned[i];
  }
  return null;
}

function describe(state: State, task: Subtask) {
  const mainTask = state.mainTasks.find((m) => m.id === task.mainTaskId);
  const project = state.projects.find((p) => p.id === mainTask?.projectId);
  const area = state.areas.find((a) => a.id === project?.areaId);
  return {
    mainTask: mainTask?.name ?? '—',
    project: project?.name ?? '—',
    area: area?.name ?? '—',
    areaColor: area?.color ?? '#8A8A85',
    projectId: project?.id ?? '',
    areaId: area?.id ?? ''
  };
}

export interface Store extends State {
  now: number;
  dispatch: React.Dispatch<Action>;
  describe: (task: Subtask) => ReturnType<typeof describe>;
  plannedTasks: Subtask[];
  tomorrowPlannedTasks: Subtask[];
  activeTask: Subtask | null;
  nextTask: Subtask | null;
  elapsedMs: number;
  liveMinutesByTask: Record<string, number>;
  priorityRank: (p: Priority) => number;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, initialState);
  const [now, setNow] = useState(() => Date.now());
  const idMap = useRef<Map<string, string>>(new Map());

  const isTempId = useCallback((id: string) => !/^[0-9a-fA-F]{24}$/.test(id), []);
  const resolveId = useCallback(
    async (id: string): Promise<string> => {
      if (!id || !isTempId(id)) return id;
      if (idMap.current.has(id)) return idMap.current.get(id)!;
      const start = Date.now();
      while (!idMap.current.has(id) && Date.now() - start < 4000) {
        await new Promise((r) => setTimeout(r, 50));
      }
      return idMap.current.get(id) || id;
    },
    [isTempId]
  );

  // Initial backend load
  useEffect(() => {
    let isMounted = true;

    async function loadBackendData() {
      try {
        await api.auth.ensureAuth();

        const [areas, projects, mainTasks, subtasks, sessions, settings] = await Promise.all([
          api.areas.getAll().catch(() => []),
          api.projects.getAll().catch(() => []),
          api.mainTasks.getAll().catch(() => []),
          api.subtasks.getAll().catch(() => []),
          api.workSessions.getAll().catch(() => []),
          api.settings.get().catch(() => null)
        ]);

        if (isMounted) {
          rawDispatch({
            type: 'SET_INITIAL_DATA',
            payload: {
              areas: areas || [],
              projects: projects || [],
              mainTasks: mainTasks || [],
              subtasks: subtasks || [],
              sessions: sessions || [],
              settings: settings || state.settings
            }
          });
        }
      } catch (err) {
        console.warn('Backend server offline or unreachable. Operating in local mode.', err);
      }
    }

    loadBackendData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Enhanced Dispatch with Async Backend Operations
  const dispatch = useCallback(
    async (action: Action) => {
      rawDispatch(action);

      // Async persistence to MongoDB
      try {
        switch (action.type) {
          case 'ADD_AREA': {
            const created = await api.areas.create({
              name: action.area.name,
              color: action.area.color
            });
            if (created?.id) {
              idMap.current.set(action.area.id, created.id);
              rawDispatch({
                type: 'UPDATE_AREA',
                id: action.area.id,
                patch: { id: created.id }
              });
            }
            break;
          }
          case 'ADD_SUBTASK': {
            const mainTaskId = await resolveId(action.subtask.mainTaskId);
            const created = await api.subtasks.create({
              mainTaskId,
              title: action.subtask.title,
              description: action.subtask.description,
              estimateMin: action.subtask.estimateMin,
              priority: action.subtask.priority,
              status: action.subtask.status,
              tags: action.subtask.tags,
              deadline: action.subtask.deadline,
              energy: action.subtask.energy,
              context: action.subtask.context,
              nextAction: action.subtask.nextAction,
              checklist: action.subtask.checklist,
              plannedToday: action.subtask.plannedToday
            });
            if (created?.id) {
              idMap.current.set(action.subtask.id, created.id);
              rawDispatch({
                type: 'UPDATE_SUBTASK',
                id: action.subtask.id,
                patch: { id: created.id, mainTaskId }
              });
            }
            break;
          }
          case 'UPDATE_SUBTASK': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.subtasks.update(targetId, action.patch).catch((e) => console.warn('Failed to update subtask:', e));
            }
            break;
          }
          case 'UPDATE_AREA': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.areas.update(targetId, action.patch).catch((e) => console.warn('Failed to update area:', e));
            }
            break;
          }
          case 'UPDATE_PROJECT': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.projects.update(targetId, action.patch).catch((e) => console.warn('Failed to update project:', e));
            }
            break;
          }
          case 'UPDATE_MAIN_TASK': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.mainTasks.update(targetId, action.patch).catch((e) => console.warn('Failed to update main task:', e));
            }
            break;
          }
          case 'TOGGLE_PLAN': {
            const target = state.subtasks.find((s) => s.id === action.id);
            if (target) {
              await api.subtasks.update(action.id, { plannedToday: !target.plannedToday });
            }
            break;
          }
          case 'SET_PLAN': {
            await Promise.all(
              action.ids.map(async (id) => {
                const targetId = idMap.current.get(id) || id;
                if (!isTempId(targetId)) {
                  await api.subtasks.update(targetId, { plannedToday: action.planned }).catch((e) =>
                    console.warn('Failed to update plannedToday for subtask:', targetId, e)
                  );
                }
              })
            );
            break;
          }
          case 'TOGGLE_PLAN_TOMORROW': {
            const target = state.subtasks.find((s) => s.id === action.id);
            if (target) {
              await api.subtasks.update(action.id, { plannedTomorrow: !target.plannedTomorrow });
            }
            break;
          }
          case 'SET_PLAN_TOMORROW': {
            await Promise.all(
              action.ids.map(async (id) => {
                const targetId = idMap.current.get(id) || id;
                if (!isTempId(targetId)) {
                  await api.subtasks.update(targetId, { plannedTomorrow: action.planned }).catch((e) =>
                    console.warn('Failed to update plannedTomorrow for subtask:', targetId, e)
                  );
                }
              })
            );
            break;
          }
          case 'MOVE_TOMORROW_ORDER': {
            const reorderedTom = state.subtasks
              .filter((s) => s.plannedTomorrow)
              .sort((a, b) => (a.tomorrowOrder ?? a.order) - (b.tomorrowOrder ?? b.order));
            const idx = reorderedTom.findIndex((s) => s.id === action.id);
            const swapIdx = idx + action.direction;
            if (idx >= 0 && swapIdx >= 0 && swapIdx < reorderedTom.length) {
              const list = [...reorderedTom];
              const [moved] = list.splice(idx, 1);
              list.splice(swapIdx, 0, moved);
              await Promise.all(
                list.map((item, newIndex) =>
                  api.subtasks.update(item.id, { tomorrowOrder: newIndex + 1 })
                )
              );
            }
            break;
          }
          case 'MOVE_ORDER': {
            const reorderedToday = state.subtasks
              .filter((s) => s.plannedToday)
              .sort((a, b) => a.order - b.order);
            const idx = reorderedToday.findIndex((s) => s.id === action.id);
            const swapIdx = idx + action.direction;
            if (idx >= 0 && swapIdx >= 0 && swapIdx < reorderedToday.length) {
              const list = [...reorderedToday];
              const [moved] = list.splice(idx, 1);
              list.splice(swapIdx, 0, moved);
              await Promise.all(
                list.map((item, newIndex) =>
                  api.subtasks.update(item.id, { order: newIndex + 1 })
                )
              );
            }
            break;
          }
          case 'ADD_PROJECT': {
            const areaId = await resolveId(action.project.areaId);
            const createdProj = await api.projects.create({
              areaId,
              name: action.project.name
            });
            if (createdProj?.id) {
              idMap.current.set(action.project.id, createdProj.id);
              rawDispatch({
                type: 'UPDATE_PROJECT',
                id: action.project.id,
                patch: { id: createdProj.id, areaId }
              });
              const createdMain = await api.mainTasks.create({
                projectId: createdProj.id,
                name: action.mainTask.name
              });
              if (createdMain?.id) {
                idMap.current.set(action.mainTask.id, createdMain.id);
                rawDispatch({
                  type: 'UPDATE_MAIN_TASK',
                  id: action.mainTask.id,
                  patch: { id: createdMain.id, projectId: createdProj.id }
                });
              }
            }
            break;
          }
          case 'ADD_MAIN_TASK': {
            const projectId = await resolveId(action.mainTask.projectId);
            const createdMain = await api.mainTasks.create({
              projectId,
              name: action.mainTask.name
            });
            if (createdMain?.id) {
              idMap.current.set(action.mainTask.id, createdMain.id);
              rawDispatch({
                type: 'UPDATE_MAIN_TASK',
                id: action.mainTask.id,
                patch: { id: createdMain.id, projectId }
              });
            }
            break;
          }
          case 'DELETE_AREA': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.areas.delete(targetId).catch((e) => console.warn('Failed to delete area:', e));
            }
            break;
          }
          case 'DELETE_PROJECT': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.projects.delete(targetId).catch((e) => console.warn('Failed to delete project:', e));
            }
            break;
          }
          case 'DELETE_MAIN_TASK': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.mainTasks.delete(targetId).catch((e) => console.warn('Failed to delete main task:', e));
            }
            break;
          }
          case 'DELETE_SUBTASK': {
            const targetId = idMap.current.get(action.id) || action.id;
            if (!isTempId(targetId)) {
              await api.subtasks.delete(targetId).catch((e) => console.warn('Failed to delete subtask:', e));
            }
            break;
          }
          case 'START': {
            const prevSubtaskId = state.timer.subtaskId;
            const now = Date.now();
            if (prevSubtaskId && prevSubtaskId !== action.id) {
              const prevTask = state.subtasks.find((s) => s.id === prevSubtaskId);
              const segStart = state.timer.segmentStart ?? now;
              const sessionMs = state.timer.status === 'running' ? Math.max(0, now - segStart) : 0;
              const totalWorked = state.timer.accumulatedMs + sessionMs;
              const meta = prevTask ? describe(state, prevTask) : null;
              await api.timer.recordEvent({
                subtaskId: prevSubtaskId,
                eventType: 'PAUSE',
                accumulatedMs: totalWorked,
                segmentStart: segStart,
                firstStartedAt: state.timer.firstStartedAt,
                sessionMeta: meta ? {
                  date: isoDate(),
                  areaName: meta.area,
                  projectName: meta.project,
                  mainTaskName: meta.mainTask,
                  status: 'Paused'
                } : undefined
              }).catch((e) => console.warn('Failed to record PAUSE for previous task:', e));
            }
            const target = state.subtasks.find((s) => s.id === action.id);
            const accum = target ? target.workedMs : 0;
            const firstStartedAt = state.timer.subtaskId === action.id ? state.timer.firstStartedAt ?? now : now;
            await api.timer.recordEvent({
              subtaskId: action.id,
              eventType: 'START',
              accumulatedMs: accum,
              segmentStart: now,
              firstStartedAt
            }).catch((e) => console.warn('Failed to record START timer event:', e));
            break;
          }
          case 'PAUSE': {
            if (state.timer.subtaskId && state.timer.status === 'running') {
              const now = Date.now();
              const segStart = state.timer.segmentStart ?? now;
              const sessionMs = Math.max(0, now - segStart);
              const task = state.subtasks.find((s) => s.id === state.timer.subtaskId);
              const totalWorked = (task ? task.workedMs : 0) + sessionMs;
              const meta = task ? describe(state, task) : null;
              const res = await api.timer.recordEvent({
                subtaskId: state.timer.subtaskId,
                eventType: 'PAUSE',
                accumulatedMs: totalWorked,
                segmentStart: segStart,
                firstStartedAt: state.timer.firstStartedAt,
                sessionMeta: meta ? {
                  date: isoDate(),
                  areaName: meta.area,
                  projectName: meta.project,
                  mainTaskName: meta.mainTask,
                  status: 'Paused'
                } : undefined
              }).catch((e) => {
                console.warn('Failed to record PAUSE timer event:', e);
                return null;
              });

              if (res?.session?.id) {
                rawDispatch({
                  type: 'UPDATE_SESSION',
                  id: `sess-${now}`,
                  patch: { id: res.session.id }
                });
              }
            }
            break;
          }
          case 'RESUME': {
            if (state.timer.subtaskId) {
              const now = Date.now();
              await api.timer.recordEvent({
                subtaskId: state.timer.subtaskId,
                eventType: 'RESUME',
                accumulatedMs: state.timer.accumulatedMs,
                segmentStart: now,
                firstStartedAt: state.timer.firstStartedAt ?? now
              }).catch((e) => console.warn('Failed to record RESUME timer event:', e));
            }
            break;
          }
          case 'SKIP': {
            const id = state.timer.subtaskId;
            if (id) {
              const now = Date.now();
              const task = state.subtasks.find((s) => s.id === id);
              const isRunning = state.timer.status === 'running';
              const segStart = state.timer.segmentStart ?? now;
              const sessionMs = isRunning ? Math.max(0, now - segStart) : 0;
              const totalWorkedMs = (task ? task.workedMs : 0) + sessionMs;
              const meta = task ? describe(state, task) : null;
              const res = await api.timer.recordEvent({
                subtaskId: id,
                eventType: 'SKIP',
                accumulatedMs: totalWorkedMs,
                segmentStart: segStart,
                firstStartedAt: state.timer.firstStartedAt,
                sessionMeta: meta ? {
                  date: isoDate(),
                  areaName: meta.area,
                  projectName: meta.project,
                  mainTaskName: meta.mainTask,
                  status: 'Skipped'
                } : undefined
              }).catch((e) => {
                console.warn('Failed to record SKIP timer event:', e);
                return null;
              });

              if (res?.session?.id) {
                rawDispatch({
                  type: 'UPDATE_SESSION',
                  id: `sess-${now}`,
                  patch: { id: res.session.id }
                });
              }

              const subtasks = state.subtasks.map((s) =>
                s.id === id ? { ...s, status: 'Paused' as const, workedMs: totalWorkedMs } : s
              );
              const nextTask = findNext(subtasks, id);
              if (nextTask) {
                await api.timer.recordEvent({
                  subtaskId: nextTask.id,
                  eventType: 'START',
                  accumulatedMs: nextTask.workedMs,
                  segmentStart: now,
                  firstStartedAt: now
                }).catch((e) => console.warn('Failed to record auto START timer event for next task:', e));
              }
            }
            break;
          }
          case 'FINISH': {
            const id = state.timer.subtaskId;
            if (id) {
              const task = state.subtasks.find((s) => s.id === id);
              if (task) {
                const now = Date.now();
                const isRunning = state.timer.status === 'running';
                const segStart = state.timer.segmentStart ?? now;
                const sessionMs = isRunning ? Math.max(0, now - segStart) : 0;
                const totalMs = task.workedMs + sessionMs;
                const meta = describe(state, task);

                const res = await api.timer.recordEvent({
                  subtaskId: id,
                  eventType: 'FINISH',
                  accumulatedMs: totalMs,
                  segmentStart: segStart,
                  firstStartedAt: state.timer.firstStartedAt ?? (now - totalMs),
                  notes: action.notes ?? '',
                  sessionMeta: {
                    date: isoDate(),
                    areaName: meta.area,
                    projectName: meta.project,
                    mainTaskName: meta.mainTask,
                    status: 'Completed'
                  }
                }).catch((e) => {
                  console.warn('Failed to record FINISH timer event:', e);
                  return null;
                });

                if (res?.session?.id) {
                  rawDispatch({
                    type: 'UPDATE_SESSION',
                    id: `sess-${now}`,
                    patch: { id: res.session.id }
                  });
                }

                const subtasks = state.subtasks.map((s) =>
                  s.id === id ? { ...s, status: 'Completed' as const, workedMs: totalMs } : s
                );
                const nextTask = state.settings.autoStartNext ? findNext(subtasks, id) : null;
                if (nextTask) {
                  await api.timer.recordEvent({
                    subtaskId: nextTask.id,
                    eventType: 'START',
                    accumulatedMs: nextTask.workedMs,
                    segmentStart: now,
                    firstStartedAt: now
                  }).catch((e) => console.warn('Failed to auto start next task timer event:', e));
                }
              }
            }
            break;
          }
          case 'CHECK_DATE_ROLLOVER':
          case 'FORCE_ROLLOVER_TOMORROW': {
            const hasTomorrowPlan = state.subtasks.some((s) => s.plannedTomorrow);
            await Promise.all(
              state.subtasks.map((s) => {
                const isTomorrowPlanned = hasTomorrowPlan ? !!s.plannedTomorrow : s.plannedToday;
                const nextStatus = s.status === 'Completed' ? s.status : 'Not Started';
                const nextWorkedMs = s.status === 'Completed' ? s.workedMs : 0;
                return api.subtasks.update(s.id, {
                  plannedToday: isTomorrowPlanned,
                  plannedTomorrow: false,
                  workedMs: nextWorkedMs,
                  status: nextStatus
                }).catch((e) => console.warn(`Failed to sync rollover for subtask ${s.id}:`, e));
              })
            );
            await api.settings.update({
              lastActiveDate: isoDate()
            }).catch((e) => console.warn('Failed to update lastActiveDate on backend:', e));
            break;
          }
          case 'SAVE_EVENING_PLAN': {
            const tomorrowSubtaskIds = state.subtasks.filter((s) => s.plannedTomorrow).map((s) => s.id);
            await api.dailyPlans.save({
              date: isoDate(),
              plannedSubtaskIds: tomorrowSubtaskIds,
              isSaved: true
            });
            if (action.tomorrowDayStartMin !== undefined || action.tomorrowAvailableHours !== undefined) {
              await api.settings.update({
                tomorrowDayStartMin: action.tomorrowDayStartMin,
                tomorrowAvailableHours: action.tomorrowAvailableHours
              });
            }
            break;
          }
          case 'UPDATE_SETTINGS': {
            await api.settings.update(action.patch);
            break;
          }
          case 'UPDATE_SESSION': {
            const targetSession = state.sessions.find((s) => s.id === action.id);
            const merged = { ...(targetSession || {}), ...action.patch };
            const isMongoId = /^[0-9a-fA-F]{24}$/.test(action.id);

            let updatedInDb = false;
            if (isMongoId) {
              try {
                await api.workSessions.update(action.id, action.patch);
                updatedInDb = true;
              } catch (e) {
                console.warn('Update session failed, attempting creation fallback:', e);
              }
            }

            if (!updatedInDb && targetSession) {
              try {
                const created = await api.workSessions.create({
                  subtaskId: targetSession.subtaskId || undefined,
                  date: merged.date || isoDate(new Date(merged.startedAt || Date.now())),
                  areaName: targetSession.areaName || '',
                  projectName: targetSession.projectName || '',
                  mainTaskName: targetSession.mainTaskName || '',
                  subtaskName: targetSession.subtaskName || 'Work Session',
                  estimateMin: targetSession.estimateMin || 0,
                  actualMin: merged.actualMin || 1,
                  startedAt: new Date(merged.startedAt || Date.now()).toISOString(),
                  finishedAt: new Date(merged.finishedAt || Date.now()).toISOString(),
                  status: targetSession.status || 'Completed',
                  notes: merged.notes || ''
                });

                if (created?.id) {
                  rawDispatch({
                    type: 'UPDATE_SESSION',
                    id: action.id,
                    patch: { id: created.id }
                  });
                }
              } catch (createErr) {
                console.error('Failed to save session to DB:', createErr);
              }
            }
            break;
          }
          case 'DELETE_SESSION': {
            const isMongoId = /^[0-9a-fA-F]{24}$/.test(action.id);
            if (isMongoId) {
              await api.workSessions.delete(action.id).catch((e) => console.warn('Failed to delete work session:', e));
            }
            break;
          }
          default:
            break;
        }
      } catch (err) {
        console.error('Async API sync error:', err);
      }
    },
    [state]
  );

  useEffect(() => {
    const t = window.setInterval(() => {
      setNow(Date.now());
      if (isoDate() > state.lastActiveDate) {
        rawDispatch({ type: 'CHECK_DATE_ROLLOVER' });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [state.lastActiveDate]);

  const describeFn = useCallback((task: Subtask) => describe(state, task), [state]);

  const value = useMemo<Store>(() => {
    const plannedTasks = state.subtasks.filter((s) => s.plannedToday).sort((a, b) => a.order - b.order);
    const tomorrowPlannedTasks = state.subtasks
      .filter((s) => s.plannedTomorrow)
      .sort((a, b) => (a.tomorrowOrder ?? a.order) - (b.tomorrowOrder ?? b.order));
    const activeTask = state.timer.subtaskId
      ? state.subtasks.find((s) => s.id === state.timer.subtaskId) ?? null
      : null;
    const elapsedMs = elapsedOf(state.timer, now);
    const nextTask = activeTask
      ? findNext(state.subtasks, activeTask.id)
      : plannedTasks.find((s) => s.status !== 'Completed') ?? null;
    const liveMinutesByTask: Record<string, number> = {};
    if (activeTask) {
      liveMinutesByTask[activeTask.id] = Math.max(0, (elapsedMs - activeTask.workedMs) / 60000);
    }
    return {
      ...state,
      now,
      dispatch,
      describe: describeFn,
      plannedTasks,
      tomorrowPlannedTasks,
      activeTask,
      nextTask,
      elapsedMs,
      liveMinutesByTask,
      priorityRank: (p: Priority) => ({ Critical: 0, High: 1, Medium: 2, Low: 3 })[p]
    };
  }, [state, now, describeFn, dispatch]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}