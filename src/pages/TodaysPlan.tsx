import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  CoffeeIcon,
  MoonIcon,
  PlayIcon,
  PlusIcon,
  SparklesIcon,
  XIcon } from
'lucide-react';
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
  Select,
  StatusTag } from
'../components/ui';
import { fmtClock, fmtDuration, nowMinutes, parseClock, toInputClock } from '../lib/time';
import { buildSchedule } from '../lib/schedule';
import { AIDailyAdvisorModal } from '../components/AIDailyAdvisorModal';

export function TodaysPlan() {
  const navigate = useNavigate();
  const {
    subtasks,
    plannedTasks,
    settings,
    dayActualStartMin,
    liveMinutesByTask,
    describe,
    dispatch,
    activeTask,
    priorityRank
  } = useStore();
  const [picker, setPicker] = useState(false);
  const [aiAdvisorOpen, setAiAdvisorOpen] = useState(false);

  const schedule = useMemo(
    () =>
    buildSchedule({
      tasks: plannedTasks,
      plannedStartMin: settings.dayStartMin,
      actualStartMin: dayActualStartMin,
      breakEveryMin: settings.breakEveryMin,
      breakLengthMin: settings.breakLengthMin,
      liveMinutesByTask,
      labelFor: (t) => `${describe(t).project} · ${describe(t).mainTask}`
    }),
    [plannedTasks, settings, dayActualStartMin, liveMinutesByTask, describe]
  );

  const plannedMin = plannedTasks.reduce((s, t) => s + t.estimateMin, 0);
  const availableMin = settings.availableHours * 60;
  const overBy = plannedMin + (settings.breakLengthMin > 0 ? Math.floor(plannedMin / settings.breakEveryMin) * settings.breakLengthMin : 0) - availableMin;
  const overCapacity = overBy > 0;

  const overflowCandidates = [...plannedTasks].
  filter((t) => t.status !== 'Completed').
  sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || b.estimateMin - a.estimateMin).
  slice(0, 3);

  const startDelay = dayActualStartMin !== null ? Math.round(dayActualStartMin - settings.dayStartMin) : 0;
  const available = subtasks.filter((s) => !s.plannedToday && s.status !== 'Completed');
  const nowMin = nowMinutes();

  const todayDateLabel = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }, []);

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title={`Today's Plan — ${todayDateLabel}`}
        subtitle="Built automatically from your estimates. Nothing here is dragged by hand."
        actions={
          <>
            <Button
              onClick={() => setAiAdvisorOpen(true)}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md transition-all hover:scale-[1.02]"
            >
              <SparklesIcon size={14} className="text-amber-300 animate-pulse" /> Ask AI Advisor
            </Button>
            <Button onClick={() => setPicker(true)}>
              <PlusIcon size={14} /> Add from Brain Dump
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const first = plannedTasks.find((t) => t.status !== 'Completed');
                if (first) {
                  dispatch({ type: 'START', id: activeTask?.id ?? first.id });
                  navigate('/work');
                }
              }}
              disabled={plannedTasks.every((t) => t.status === 'Completed')}>
              <PlayIcon size={14} fill="currentColor" /> Start Working
            </Button>
          </>
        }
      />

      {/* Top controls */}
      <Card className="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 p-4 sm:p-5">
        <Field label="Day start time">
          <input
            type="time"
            value={toInputClock(settings.dayStartMin)}
            onChange={(e) =>
            dispatch({ type: 'UPDATE_SETTINGS', patch: { dayStartMin: parseClock(e.target.value) } })
            }
            className={inputClass} />
          
        </Field>
        <Field
          label="Available hours"
          hint={`Ends at ${fmtClock(settings.dayStartMin + settings.availableHours * 60)}`}
        >
          <Select
            value={settings.availableHours}
            onChange={(e) =>
            dispatch({ type: 'UPDATE_SETTINGS', patch: { availableHours: Number(e.target.value) } })
            }>
            
            {[4, 5, 6, 7, 8, 9, 10, 12].map((h) =>
            <option key={h} value={h}>
                {h} Hours
              </option>
            )}
          </Select>
        </Field>
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
            Planned load
          </p>
          <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">{fmtDuration(plannedMin)}</p>
          <p className="mt-0.5 text-[12px] text-ink-muted">
            {plannedTasks.length} tasks · ends {fmtClock(schedule.projectedEndMin)}
          </p>
        </div>
        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
            Actual start
          </p>
          <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">
            {dayActualStartMin !== null ? fmtClock(dayActualStartMin) : 'Not started'}
          </p>
          <p
            className={cn(
              'mt-0.5 text-[12px]',
              startDelay > 0 ? 'text-signal-critical' : 'text-ink-muted'
            )}>
            
            {dayActualStartMin === null ?
            `Planned ${fmtClock(settings.dayStartMin)}` :
            startDelay > 0 ?
            `Started ${fmtDuration(startDelay)} late` :
            'Started on time'}
          </p>
        </div>
      </Card>

      {/* Drift banner */}
      {schedule.driftMin !== 0 && plannedTasks.length > 0 &&
      <div
        className={cn(
          'mb-4 flex items-center gap-3 rounded-2xl px-5 py-3.5 text-[13px]',
          schedule.driftMin > 0 ?
          'bg-signal-criticalSoft text-signal-critical' :
          'bg-signal-doneSoft text-signal-done'
        )}
        role="status">
        
          <span className="font-medium">
            {schedule.driftMin > 0 ?
          `Late by ${fmtDuration(schedule.driftMin)}` :
          `Ahead by ${fmtDuration(-schedule.driftMin)}`}
          </span>
          <span className="opacity-80">
            Updated schedule — every remaining block has been shifted automatically. New finish{' '}
            {fmtClock(schedule.projectedEndMin)} (planned {fmtClock(schedule.plannedEndMin)}).
          </span>
        </div>
      }

      {/* Capacity warning */}
      {overCapacity &&
      <Card className="mb-4 bg-signal-highSoft p-5 shadow-none ring-1 ring-[#f0e2c6]">
          <div className="flex items-start gap-3">
            <AlertTriangleIcon size={17} className="mt-0.5 shrink-0 text-signal-high" />
            <div className="flex-1">
              <p className="text-[13px] font-medium text-signal-high">
                Over Capacity — planned work exceeds your {settings.availableHours}h day by{' '}
                {fmtDuration(overBy)}.
              </p>
              <p className="mt-1 text-[12px] text-[#8c6415]">
                Move a lower-priority task to tomorrow to bring the day back inside capacity.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {overflowCandidates.map((t) =>
              <button
                key={t.id}
                onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: t.id })}
                className="inline-flex items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5 text-[12px] text-ink-soft shadow-card transition-colors hover:text-ink">
                
                    <MoonIcon size={12} className="text-ink-faint" />
                    Move “{t.title}” ({fmtDuration(t.estimateMin)}) to tomorrow
                  </button>
              )}
              </div>
            </div>
          </div>
        </Card>
      }

      {/* Timeline */}
      {plannedTasks.length === 0 ?
      <EmptyState
        title="Today is empty."
        body="Pick the subtasks you'll actually execute today. The schedule builds itself from their estimates."
        action={<Button variant="primary" onClick={() => setPicker(true)}>Choose today's tasks</Button>} /> :


      <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {schedule.blocks.map((b) => {
            if (b.kind === 'break') {
              return (
                <li
                  key={b.id}
                  className="flex items-center gap-5 bg-canvas/70 px-5 py-3 text-[12px] text-ink-muted">
                  
                    <span className="tabular w-[150px] shrink-0 font-mono">
                      {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                    </span>
                    <CoffeeIcon size={13} className="text-ink-faint" />
                    <span className="flex-1">Break</span>
                    <span>{fmtDuration(b.durationMin)}</span>
                  </li>);

            }
            const task = plannedTasks.find((t) => t.id === b.subtaskId)!;
            const meta = describe(task);
            const isActive = activeTask?.id === task.id;
            const isCurrentSlot = nowMin >= b.startMin && nowMin < b.endMin;
            return (
              <li
                key={b.id}
                className={cn(
                  'group flex items-center gap-5 px-5 py-3.5 transition-colors',
                  isActive && 'bg-accent-soft/60',
                  task.status === 'Completed' && 'opacity-60'
                )}>
                
                  <span
                  className={cn(
                    'tabular w-[150px] shrink-0 font-mono text-[12px]',
                    isCurrentSlot ? 'font-medium text-ink' : 'text-ink-muted'
                  )}>
                  
                    {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                    className={cn(
                      'truncate text-[14px] text-ink',
                      task.status === 'Completed' && 'line-through'
                    )}>
                    
                      {task.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-ink-muted">
                      <AreaDot color={meta.areaColor} />
                      {meta.area} · {meta.project} · {meta.mainTask}
                    </p>
                  </div>
                  <StatusTag status={task.status} />
                  <PriorityTag priority={task.priority} />
                  <span className="tabular w-[56px] shrink-0 text-right text-[12px] text-ink-muted">
                    {fmtDuration(b.durationMin)}
                  </span>
                  <div className="flex w-[104px] shrink-0 items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    <IconBtn
                    label="Move earlier"
                    onClick={() => dispatch({ type: 'MOVE_ORDER', id: task.id, direction: -1 })}>
                    
                      <ArrowUpIcon size={13} />
                    </IconBtn>
                    <IconBtn
                    label="Move later"
                    onClick={() => dispatch({ type: 'MOVE_ORDER', id: task.id, direction: 1 })}>
                    
                      <ArrowDownIcon size={13} />
                    </IconBtn>
                    <IconBtn
                    label="Remove from today"
                    onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: task.id })}>
                    
                      <XIcon size={13} />
                    </IconBtn>
                    {task.status !== 'Completed' &&
                  <IconBtn
                    label="Start this task"
                    onClick={() => {
                      dispatch({ type: 'START', id: task.id });
                      navigate('/work');
                    }}>
                    
                        <PlayIcon size={13} />
                      </IconBtn>
                  }
                  </div>
                </li>);

          })}
          </ul>
          <div className="flex items-center justify-between bg-canvas/70 px-5 py-3 text-[12px] text-ink-muted">
            <span>
              {plannedTasks.filter((t) => t.status === 'Completed').length} of {plannedTasks.length} done ·{' '}
              {fmtDuration(schedule.remainingEstimateMin)} of work left
            </span>
            <span>Projected finish {fmtClock(schedule.projectedEndMin)}</span>
          </div>
        </Card>
      }

      {picker && <TaskPicker tasks={available} onClose={() => setPicker(false)} />}
      <AIDailyAdvisorModal isOpen={aiAdvisorOpen} onClose={() => setAiAdvisorOpen(false)} />
    </div>);

}

function IconBtn({
  children,
  label,
  onClick




}: {children: React.ReactNode;label: string;onClick: () => void;}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-black/[0.05] hover:text-ink">
      
      {children}
    </button>);

}

function TaskPicker({ tasks, onClose }: {tasks: ReturnType<typeof useStore>['subtasks'];onClose: () => void;}) {
  const { describe, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const filtered = tasks.filter((t) => {
    const meta = describe(t);
    return `${t.title} ${meta.project} ${meta.area} ${meta.mainTask}`.
    toLowerCase().
    includes(query.trim().toLowerCase());
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/20 px-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add tasks to today">
      
      <div
        className="w-full max-w-[620px] overflow-hidden rounded-2xl bg-surface shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-medium text-ink">Add to today</h2>
            <p className="mt-0.5 text-[12px] text-ink-muted">Selected tasks are scheduled automatically.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05]">
            
            <XIcon size={15} />
          </button>
        </div>
        <div className="border-b border-line px-5 py-3">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tasks…"
            className={inputClass} />
          
        </div>
        <ul className="max-h-[400px] overflow-y-auto p-2">
          {filtered.length === 0 &&
          <li className="px-3 py-10 text-center text-sm text-ink-muted">Everything is already planned.</li>
          }
          {filtered.map((t) => {
            const meta = describe(t);
            return (
              <li key={t.id}>
                <button
                  onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: t.id })}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-black/[0.03]">
                  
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
              </li>);

          })}
        </ul>
        <div className="flex justify-end border-t border-line px-5 py-3">
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>);

}