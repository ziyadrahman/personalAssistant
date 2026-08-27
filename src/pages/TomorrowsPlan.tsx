import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  CoffeeIcon,
  Edit3Icon,
  MoonIcon,
  PlayIcon,
  PlusIcon,
  SparklesIcon,
  XIcon
} from 'lucide-react';
import { useStore } from '../store/store';
import {
  AreaDot,
  Button,
  Card,
  cn,
  EmptyState,
  Field,
  inputClass,
  PageHeader,
  PriorityTag,
  Select
} from '../components/ui';
import { fmtClock, fmtDuration, parseClock, toInputClock } from '../lib/time';
import { buildSchedule } from '../lib/schedule';
import { Subtask } from '../types';

export function TomorrowsPlan() {
  const navigate = useNavigate();
  const {
    subtasks,
    tomorrowPlannedTasks,
    settings,
    describe,
    dispatch,
    priorityRank
  } = useStore();

  const [picker, setPicker] = useState(false);

  const tomorrowStartMin = settings.tomorrowDayStartMin ?? settings.dayStartMin;
  const tomorrowAvailableHours = settings.tomorrowAvailableHours ?? settings.availableHours;

  const schedule = useMemo(
    () =>
      buildSchedule({
        tasks: tomorrowPlannedTasks,
        plannedStartMin: tomorrowStartMin,
        actualStartMin: null,
        breakEveryMin: settings.breakEveryMin,
        breakLengthMin: settings.breakLengthMin,
        liveMinutesByTask: {},
        labelFor: (t) => `${describe(t).project} · ${describe(t).mainTask}`
      }),
    [tomorrowPlannedTasks, tomorrowStartMin, settings, describe]
  );

  const plannedMin = tomorrowPlannedTasks.reduce((s, t) => s + t.estimateMin, 0);
  const availableMin = tomorrowAvailableHours * 60;
  const breakTotalMin =
    settings.breakLengthMin > 0
      ? Math.floor(plannedMin / settings.breakEveryMin) * settings.breakLengthMin
      : 0;
  const overBy = plannedMin + breakTotalMin - availableMin;
  const overCapacity = overBy > 0;

  const available = subtasks.filter((s) => !s.plannedTomorrow && s.status !== 'Completed');

  const overflowCandidates = useMemo(() => {
    return [...tomorrowPlannedTasks]
      .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || b.estimateMin - a.estimateMin)
      .slice(0, 3);
  }, [tomorrowPlannedTasks, priorityRank]);

  const tomorrowDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d;
  }, []);

  const tomorrowDateLabel = useMemo(() => {
    return tomorrowDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }, [tomorrowDate]);

  const tomorrowDateFull = useMemo(() => {
    return tomorrowDate.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }, [tomorrowDate]);

  const handleForceRollover = () => {
    dispatch({ type: 'FORCE_ROLLOVER_TOMORROW' });
    navigate('/today');
  };

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title={`Tomorrow's Plan — ${tomorrowDateLabel}`}
        subtitle={`Scheduled for ${tomorrowDateFull}. Will become Today's Plan automatically on the next day.`}
        actions={
          <>
            <Button onClick={() => navigate('/evening')}>
              <Edit3Icon size={14} /> Evening Planning
            </Button>
            <Button onClick={() => setPicker(true)}>
              <PlusIcon size={14} /> Add from Brain Dump
            </Button>
            <Button variant="primary" onClick={handleForceRollover}>
              <PlayIcon size={14} fill="currentColor" /> Start Plan Now (Rollover)
            </Button>
          </>
        }
      />

      {/* Rollover Info Banner */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-accent-soft px-4 sm:px-5 py-3.5 text-[13px] text-accent">
        <div className="flex items-center gap-2">
          <MoonIcon size={16} className="shrink-0" />
          <span className="font-medium">
            This plan is scheduled for {tomorrowDateFull} ({tomorrowDateLabel}). It will automatically promote to Today's Plan at midnight.
          </span>
        </div>
        <button
          onClick={handleForceRollover}
          className="font-semibold underline hover:text-accent-hover text-[12px] shrink-0 text-left sm:text-right"
        >
          Activate Plan Today
        </button>
      </div>

      {/* Config & Capacity */}
      <Card className="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 p-4 sm:p-5">
        <Field label="Tomorrow's Day Start">
          <input
            type="time"
            value={toInputClock(tomorrowStartMin)}
            onChange={(e) =>
              dispatch({
                type: 'SAVE_EVENING_PLAN',
                tomorrowDayStartMin: parseClock(e.target.value)
              })
            }
            className={inputClass}
          />
        </Field>
        <Field
          label="Tomorrow's Available Hours"
          hint={`Ends at ${fmtClock(tomorrowStartMin + tomorrowAvailableHours * 60)}`}
        >
          <Select
            value={tomorrowAvailableHours}
            onChange={(e) =>
              dispatch({
                type: 'SAVE_EVENING_PLAN',
                tomorrowAvailableHours: Number(e.target.value)
              })
            }
          >
            {[4, 5, 6, 7, 8, 9, 10, 12].map((h) => (
              <option key={h} value={h}>
                {h} Hours
              </option>
            ))}
          </Select>
        </Field>
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
            Planned load
          </p>
          <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">{fmtDuration(plannedMin)}</p>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {tomorrowPlannedTasks.length} tasks · ends {fmtClock(schedule.projectedEndMin)}
          </p>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
            Capacity Status
          </p>
          <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">
            {overCapacity ? `Over by ${fmtDuration(overBy)}` : 'On target'}
          </p>
          <p className={cn('mt-0.5 text-[12px]', overCapacity ? 'text-signal-critical' : 'text-signal-done')}>
            {overCapacity ? `${tomorrowAvailableHours}h limit exceeded` : `Within ${tomorrowAvailableHours}h day`}
          </p>
        </div>
      </Card>

      {/* Capacity Warning */}
      {overCapacity && (
        <Card className="mb-4 bg-signal-highSoft p-5 shadow-none ring-1 ring-[#f0e2c6]">
          <div className="flex items-start gap-3">
            <AlertTriangleIcon size={17} className="mt-0.5 shrink-0 text-signal-high" />
            <div className="flex-1">
              <p className="text-[13px] font-medium text-signal-high">
                Over Capacity — Tomorrow's planned tasks exceed available capacity by {fmtDuration(overBy)}.
              </p>
              <p className="mt-1 text-[12px] text-[#8c6415]">
                Remove a lower-priority task to fit inside your available hours.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {overflowCandidates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => dispatch({ type: 'TOGGLE_PLAN_TOMORROW', id: t.id })}
                    className="inline-flex items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-[12px] text-ink-soft shadow-card transition-colors hover:text-ink"
                  >
                    <XIcon size={12} className="text-ink-faint" />
                    Remove “{t.title}” ({fmtDuration(t.estimateMin)})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Schedule Timeline */}
      {tomorrowPlannedTasks.length === 0 ? (
        <EmptyState
          title="Tomorrow's Plan is empty."
          body="Go to Evening Planning or pick tasks from Brain Dump to auto-generate tomorrow's timeline."
          action={
            <div className="flex gap-2">
              <Button variant="primary" onClick={() => navigate('/evening')}>
                <SparklesIcon size={14} /> Go to Evening Planning
              </Button>
              <Button onClick={() => setPicker(true)}>Pick Tasks</Button>
            </div>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {schedule.blocks.map((b) => {
              if (b.kind === 'break') {
                return (
                  <li
                    key={b.id}
                    className="flex items-center gap-5 bg-canvas/70 px-5 py-3 text-[12px] text-ink-muted"
                  >
                    <span className="tabular w-[150px] shrink-0 font-mono">
                      {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                    </span>
                    <CoffeeIcon size={13} className="text-ink-faint" />
                    <span className="flex-1">Break</span>
                    <span>{fmtDuration(b.durationMin)}</span>
                  </li>
                );
              }
              const task = tomorrowPlannedTasks.find((t) => t.id === b.subtaskId)!;
              const meta = describe(task);
              return (
                <li
                  key={b.id}
                  className="group flex items-center gap-5 px-5 py-3.5 transition-colors hover:bg-black/[0.02]"
                >
                  <span className="tabular w-[150px] shrink-0 font-mono text-[12px] text-ink-muted">
                    {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] text-ink">{task.title}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-ink-muted">
                      <AreaDot color={meta.areaColor} />
                      {meta.area} · {meta.project} · {meta.mainTask}
                    </p>
                  </div>
                  <PriorityTag priority={task.priority} />
                  <span className="tabular w-[56px] shrink-0 text-right text-[12px] text-ink-muted">
                    {fmtDuration(b.durationMin)}
                  </span>
                  <div className="flex w-[72px] shrink-0 items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      title="Move earlier"
                      onClick={() => dispatch({ type: 'MOVE_TOMORROW_ORDER', id: task.id, direction: -1 })}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05] hover:text-ink"
                    >
                      <ArrowUpIcon size={13} />
                    </button>
                    <button
                      title="Move later"
                      onClick={() => dispatch({ type: 'MOVE_TOMORROW_ORDER', id: task.id, direction: 1 })}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05] hover:text-ink"
                    >
                      <ArrowDownIcon size={13} />
                    </button>
                    <button
                      title="Remove from tomorrow"
                      onClick={() => dispatch({ type: 'TOGGLE_PLAN_TOMORROW', id: task.id })}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05] hover:text-ink"
                    >
                      <XIcon size={13} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between bg-canvas/70 px-5 py-3 text-[12px] text-ink-muted">
            <span>{tomorrowPlannedTasks.length} tasks queued for tomorrow</span>
            <span>Projected finish {fmtClock(schedule.projectedEndMin)}</span>
          </div>
        </Card>
      )}

      {picker && <TaskPickerTomorrow tasks={available} onClose={() => setPicker(false)} />}
    </div>
  );
}

function TaskPickerTomorrow({ tasks, onClose }: { tasks: Subtask[]; onClose: () => void }) {
  const { describe, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const filtered = tasks.filter((t) => {
    const meta = describe(t);
    return `${t.title} ${meta.project} ${meta.area} ${meta.mainTask}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/20 px-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add tasks to tomorrow's plan"
    >
      <div
        className="w-full max-w-[620px] overflow-hidden rounded-2xl bg-surface shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-medium text-ink">Add to Tomorrow's Plan</h2>
            <p className="mt-0.5 text-[12px] text-ink-muted">Selected tasks are scheduled automatically.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05]"
          >
            <XIcon size={15} />
          </button>
        </div>
        <div className="border-b border-line px-5 py-3">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tasks…"
            className={inputClass}
          />
        </div>
        <ul className="max-h-[400px] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-ink-muted">No matching tasks found.</li>
          )}
          {filtered.map((t) => {
            const meta = describe(t);
            return (
              <li key={t.id}>
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_PLAN_TOMORROW', id: t.id })}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-black/[0.03]"
                >
                  <CheckCircle2Icon size={16} className="shrink-0 text-ink-faint" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink">{t.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-ink-muted">
                      <AreaDot color={meta.areaColor} />
                      {meta.project} · {meta.mainTask}
                    </span>
                  </span>
                  <PriorityTag priority={t.priority} />
                  <span className="w-[52px] shrink-0 text-right text-[12px] text-ink-muted">
                    {fmtDuration(t.estimateMin)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-end border-t border-line px-5 py-3">
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
