import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState } from
'react';
import * as seed from '../data/seed';
import { Area, MainTask, Priority, Project, Session, Settings, Subtask, Timer } from '../types';
import { isoDate, minutesFromEpoch } from '../lib/time';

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
}

type Action =
{type: 'START';id: string;} |
{type: 'PAUSE';} |
{type: 'RESUME';} |
{type: 'FINISH';notes?: string;} |
{type: 'SKIP';} |
{type: 'TOGGLE_PLAN';id: string;} |
{type: 'SET_PLAN';ids: string[];planned: boolean;} |
{type: 'TOGGLE_PLAN_TOMORROW';id: string;} |
{type: 'SET_PLAN_TOMORROW';ids: string[];planned: boolean;} |
{type: 'MOVE_TOMORROW_ORDER';id: string;direction: -1 | 1;} |
{type: 'SAVE_EVENING_PLAN';tomorrowDayStartMin?: number;tomorrowAvailableHours?: number;} |
{type: 'CHECK_DATE_ROLLOVER';} |
{type: 'FORCE_ROLLOVER_TOMORROW';} |
{type: 'UPDATE_SUBTASK';id: string;patch: Partial<Subtask>;} |
{type: 'ADD_SUBTASK';subtask: Subtask;} |
{type: 'ADD_PROJECT';project: Project;mainTask: MainTask;} |
{type: 'TOGGLE_CHECK';id: string;itemId: string;} |
{type: 'MOVE_ORDER';id: string;direction: -1 | 1;} |
{type: 'UPDATE_SETTINGS';patch: Partial<Settings>;} |
{type: 'UPDATE_SESSION';id: string;patch: Partial<Session>;} |
{type: 'RESET_DAY';};

const initialState: State = {
  areas: seed.areas,
  projects: seed.projects,
  mainTasks: seed.mainTasks,
  subtasks: seed.subtasks,
  sessions: seed.sessions,
  settings: seed.settings,
  timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null },
  dayActualStartMin: null,
  lastActiveDate: isoDate()
};

function elapsedOf(timer: Timer, now: number): number {
  if (timer.status === 'running' && timer.segmentStart) {
    return timer.accumulatedMs + (now - timer.segmentStart);
  }
  return timer.accumulatedMs;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'START':{
        const now = Date.now();
        let next = state;
        // Bank whatever the previous task accumulated.
        if (state.timer.subtaskId && state.timer.subtaskId !== action.id) {
          const banked = elapsedOf(state.timer, now);
          next = {
            ...state,
            subtasks: state.subtasks.map((s) =>
            s.id === state.timer.subtaskId ?
            { ...s, workedMs: s.workedMs + banked, status: s.status === 'Completed' ? s.status : 'Paused' } :
            s
            )
          };
        }
        const target = next.subtasks.find((s) => s.id === action.id);
        return {
          ...next,
          subtasks: next.subtasks.map((s) =>
          s.id === action.id ? { ...s, status: 'In Progress', plannedToday: true } : s
          ),
          timer: {
            subtaskId: action.id,
            status: 'running',
            segmentStart: now,
            accumulatedMs: target ? target.workedMs : 0,
            firstStartedAt: state.timer.subtaskId === action.id ? state.timer.firstStartedAt ?? now : now
          },
          dayActualStartMin: state.dayActualStartMin ?? minutesFromEpoch(now)
        };
      }
    case 'PAUSE':{
        if (state.timer.status !== 'running') return state;
        const now = Date.now();
        const banked = elapsedOf(state.timer, now);
        return {
          ...state,
          subtasks: state.subtasks.map((s) =>
          s.id === state.timer.subtaskId ? { ...s, status: 'Paused', workedMs: banked } : s
          ),
          timer: { ...state.timer, status: 'paused', accumulatedMs: banked, segmentStart: null }
        };
      }
    case 'RESUME':{
        if (state.timer.status !== 'paused' || !state.timer.subtaskId) return state;
        return {
          ...state,
          subtasks: state.subtasks.map((s) =>
          s.id === state.timer.subtaskId ? { ...s, status: 'In Progress' } : s
          ),
          timer: { ...state.timer, status: 'running', segmentStart: Date.now() }
        };
      }
    case 'FINISH':{
        const id = state.timer.subtaskId;
        if (!id) return state;
        const now = Date.now();
        const totalMs = elapsedOf(state.timer, now);
        const task = state.subtasks.find((s) => s.id === id);
        if (!task) return state;
        const actualMin = Math.max(1, Math.round(totalMs / 60000));
        const startedAt = state.timer.firstStartedAt ?? now - totalMs;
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
          actualMin,
          startedAt,
          finishedAt: now,
          notes: action.notes ?? ''
        };
        const subtasks = state.subtasks.map((s) =>
        s.id === id ? { ...s, status: 'Completed' as const, workedMs: totalMs } : s
        );
        const nextTask = state.settings.autoStartNext ? findNext(subtasks, id) : null;
        if (nextTask) {
          return {
            ...state,
            subtasks: subtasks.map((s) => s.id === nextTask.id ? { ...s, status: 'In Progress' as const } : s),
            sessions: [session, ...state.sessions],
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
          sessions: [session, ...state.sessions],
          timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null }
        };
      }
    case 'SKIP':{
        const id = state.timer.subtaskId;
        if (!id) return state;
        const now = Date.now();
        const banked = elapsedOf(state.timer, now);
        const subtasks = state.subtasks.map((s) =>
        s.id === id ? { ...s, status: 'Paused' as const, workedMs: banked } : s
        );
        const nextTask = findNext(subtasks, id);
        if (!nextTask) {
          return {
            ...state,
            subtasks,
            timer: { subtaskId: null, status: 'idle', segmentStart: null, accumulatedMs: 0, firstStartedAt: null }
          };
        }
        return {
          ...state,
          subtasks: subtasks.map((s) => s.id === nextTask.id ? { ...s, status: 'In Progress' as const } : s),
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
        subtasks: state.subtasks.map((s) => s.id === action.id ? { ...s, plannedToday: !s.plannedToday } : s)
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
        subtasks: state.subtasks.map((s) => s.id === action.id ? { ...s, plannedTomorrow: !s.plannedTomorrow } : s)
      };
    case 'SET_PLAN_TOMORROW':
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
        action.ids.includes(s.id) ? { ...s, plannedTomorrow: action.planned } : s
        )
      };
    case 'MOVE_TOMORROW_ORDER':{
        const plannedTom = state.subtasks.
        filter((s) => s.plannedTomorrow).
        sort((a, b) => (a.tomorrowOrder ?? a.order) - (b.tomorrowOrder ?? b.order));
        const idx = plannedTom.findIndex((s) => s.id === action.id);
        const swapIdx = idx + action.direction;
        if (idx < 0 || swapIdx < 0 || swapIdx >= plannedTom.length) return state;
        const a = plannedTom[idx];
        const b = plannedTom[swapIdx];
        const orderA = a.tomorrowOrder ?? a.order;
        const orderB = b.tomorrowOrder ?? b.order;
        return {
          ...state,
          subtasks: state.subtasks.map((s) =>
          s.id === a.id ? { ...s, tomorrowOrder: orderB } : s.id === b.id ? { ...s, tomorrowOrder: orderA } : s
          )
        };
      }
    case 'SAVE_EVENING_PLAN':{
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
    case 'FORCE_ROLLOVER_TOMORROW':{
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
        subtasks: state.subtasks.map((s) => s.id === action.id ? { ...s, ...action.patch } : s)
      };
    case 'ADD_SUBTASK':
      return { ...state, subtasks: [action.subtask, ...state.subtasks] };
    case 'ADD_PROJECT':
      return {
        ...state,
        projects: [...state.projects, action.project],
        mainTasks: [...state.mainTasks, action.mainTask]
      };
    case 'TOGGLE_CHECK':
      return {
        ...state,
        subtasks: state.subtasks.map((s) =>
        s.id === action.id ?
        {
          ...s,
          checklist: s.checklist.map((c) => c.id === action.itemId ? { ...c, done: !c.done } : c)
        } :
        s
        )
      };
    case 'MOVE_ORDER':{
        const planned = state.subtasks.
        filter((s) => s.plannedToday).
        sort((a, b) => a.order - b.order);
        const idx = planned.findIndex((s) => s.id === action.id);
        const swapIdx = idx + action.direction;
        if (idx < 0 || swapIdx < 0 || swapIdx >= planned.length) return state;
        const a = planned[idx];
        const b = planned[swapIdx];
        return {
          ...state,
          subtasks: state.subtasks.map((s) =>
          s.id === a.id ? { ...s, order: b.order } : s.id === b.id ? { ...s, order: a.order } : s
          )
        };
      }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'UPDATE_SESSION':
      return {
        ...state,
        sessions: state.sessions.map((s) => s.id === action.id ? { ...s, ...action.patch } : s)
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

export function StoreProvider({ children }: {children: React.ReactNode;}) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => {
      setNow(Date.now());
      if (isoDate() > state.lastActiveDate) {
        dispatch({ type: 'CHECK_DATE_ROLLOVER' });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [state.lastActiveDate]);

  const describeFn = useCallback((task: Subtask) => describe(state, task), [state]);

  const value = useMemo<Store>(() => {
    const plannedTasks = state.subtasks.filter((s) => s.plannedToday).sort((a, b) => a.order - b.order);
    const tomorrowPlannedTasks = state.subtasks.
    filter((s) => s.plannedTomorrow).
    sort((a, b) => (a.tomorrowOrder ?? a.order) - (b.tomorrowOrder ?? b.order));
    const activeTask = state.timer.subtaskId ?
    state.subtasks.find((s) => s.id === state.timer.subtaskId) ?? null :
    null;
    const elapsedMs = elapsedOf(state.timer, now);
    const nextTask = activeTask ?
    findNext(state.subtasks, activeTask.id) :
    plannedTasks.find((s) => s.status !== 'Completed') ?? null;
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
  }, [state, now, describeFn]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}