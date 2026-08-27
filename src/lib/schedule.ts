import { Subtask } from '../types';

export interface Block {
  kind: 'task' | 'break';
  id: string;
  title: string;
  subtitle?: string;
  startMin: number;
  endMin: number;
  durationMin: number;
  status?: Subtask['status'];
  priority?: Subtask['priority'];
  subtaskId?: string;
}

export interface ScheduleInput {
  tasks: Subtask[];
  /** Planned day start, minutes from midnight. */
  plannedStartMin: number;
  /** Real start of the day, minutes from midnight. Null if the day hasn't started. */
  actualStartMin: number | null;
  breakEveryMin: number;
  breakLengthMin: number;
  /** Live worked minutes for the currently running task. */
  liveMinutesByTask: Record<string, number>;
  labelFor: (t: Subtask) => string;
}

export interface ScheduleResult {
  blocks: Block[];
  /** Minutes the day has slipped versus the original plan. */
  driftMin: number;
  plannedEndMin: number;
  projectedEndMin: number;
  totalEstimateMin: number;
  remainingEstimateMin: number;
  completedMin: number;
}

/**
 * Builds the day's timeline purely from estimates + real elapsed time.
 * Completed work consumes its ACTUAL duration, in-progress work consumes
 * max(estimate, elapsed), everything after simply shifts. No manual dragging.
 */
export function buildSchedule(input: ScheduleInput): ScheduleResult {
  const {
    tasks,
    plannedStartMin,
    actualStartMin,
    breakEveryMin,
    breakLengthMin,
    liveMinutesByTask,
    labelFor
  } = input;

  const blocks: Block[] = [];
  let cursor = actualStartMin ?? plannedStartMin;
  let sinceBreak = 0;
  let breakCount = 0;
  let completedMin = 0;
  let remainingEstimateMin = 0;
  let totalEstimateMin = 0;

  tasks.forEach((t) => {
    totalEstimateMin += t.estimateMin;
    const worked = Math.round((liveMinutesByTask[t.id] ?? 0) + t.workedMs / 60000);
    let duration = t.estimateMin;

    if (t.status === 'Completed') {
      duration = Math.max(1, worked || t.estimateMin);
      completedMin += duration;
    } else if (t.status === 'In Progress') {
      duration = Math.max(t.estimateMin, worked);
      remainingEstimateMin += Math.max(0, duration - worked);
    } else if (t.status === 'Paused') {
      const workedMin = Math.round(t.workedMs / 60000);
      const remainingForTask = workedMin < t.estimateMin ? Math.max(1, t.estimateMin - workedMin) : t.estimateMin;
      duration = Math.min(t.estimateMin, remainingForTask);
      remainingEstimateMin += duration;
    } else {
      remainingEstimateMin += duration;
      if (sinceBreak >= breakEveryMin && breakLengthMin > 0) {
        blocks.push({
          kind: 'break',
          id: `break-${++breakCount}`,
          title: 'Break',
          startMin: cursor,
          endMin: cursor + breakLengthMin,
          durationMin: breakLengthMin
        });
        cursor += breakLengthMin;
        sinceBreak = 0;
      }
    }

    blocks.push({
      kind: 'task',
      id: t.id,
      subtaskId: t.id,
      title: t.title,
      subtitle: labelFor(t),
      startMin: cursor,
      endMin: cursor + duration,
      durationMin: duration,
      status: t.status,
      priority: t.priority
    });
    cursor += duration;
    sinceBreak += duration;
  });

  // Original, undisturbed plan end (estimates only, from the planned start).
  let plannedCursor = plannedStartMin;
  let plannedSinceBreak = 0;
  tasks.forEach((t) => {
    if (plannedSinceBreak >= breakEveryMin && breakLengthMin > 0) {
      plannedCursor += breakLengthMin;
      plannedSinceBreak = 0;
    }
    plannedCursor += t.estimateMin;
    plannedSinceBreak += t.estimateMin;
  });

  return {
    blocks,
    driftMin: Math.round(cursor - plannedCursor),
    plannedEndMin: plannedCursor,
    projectedEndMin: cursor,
    totalEstimateMin,
    remainingEstimateMin,
    completedMin
  };
}