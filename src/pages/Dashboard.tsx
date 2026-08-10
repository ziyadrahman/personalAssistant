import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  HourglassIcon,
  ListChecksIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  SparklesIcon,
  TimerIcon,
  TrendingUpIcon } from
'lucide-react';
import { useStore } from '../store/store';
import { AreaDot, Button, Card, cn, EmptyState, Kbd, PriorityTag, StatusTag } from '../components/ui';
import { fmtClock, fmtDuration, fmtStopwatch, nowMinutes } from '../lib/time';
import { buildSchedule } from '../lib/schedule';

import { useState } from 'react';
import { AIDailyAdvisorModal } from '../components/AIDailyAdvisorModal';

export function Dashboard() {
  const navigate = useNavigate();
  const [aiAdvisorOpen, setAiAdvisorOpen] = useState(false);
  const store = useStore();
  const {
    activeTask,
    nextTask,
    plannedTasks,
    tomorrowPlannedTasks,
    elapsedMs,
    timer,
    settings,
    dayActualStartMin,
    liveMinutesByTask,
    describe,
    dispatch
  } = store;

  const schedule = buildSchedule({
    tasks: plannedTasks,
    plannedStartMin: settings.dayStartMin,
    actualStartMin: dayActualStartMin,
    breakEveryMin: settings.breakEveryMin,
    breakLengthMin: settings.breakLengthMin,
    liveMinutesByTask,
    labelFor: (t) => describe(t).project
  });

  const completedTasks = plannedTasks.filter((t) => t.status === 'Completed');
  const plannedMin = plannedTasks.reduce((sum, t) => sum + t.estimateMin, 0);
  const completedMin = completedTasks.reduce((sum, t) => sum + Math.round(t.workedMs / 60000), 0);
  const focusMs = plannedTasks.reduce((sum, t) => sum + t.workedMs, 0) + (activeTask ? Math.max(0, elapsedMs - activeTask.workedMs) : 0);
  const remainingMin = schedule.remainingEstimateMin;
  const completionPct = plannedTasks.length ?
  Math.round(completedTasks.length / plannedTasks.length * 100) :
  0;

  const startWorking = () => {
    const target = activeTask ?? nextTask;
    if (!target) {
      navigate('/today');
      return;
    }
    if (!activeTask) dispatch({ type: 'START', id: target.id });
    navigate('/work');
  };

  const currentHour = new Date().getHours();
  const greeting = (() => {
    if (currentHour < 12) return 'Good morning';
    if (currentHour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const activeMeta = activeTask ? describe(activeTask) : null;
  const nextMeta = nextTask ? describe(nextTask) : null;
  const finishEta = activeTask ?
  nowMinutes() + Math.max(0, activeTask.estimateMin - elapsedMs / 60000) :
  null;

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 md:px-10 md:py-9">
      <header className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6">
        <div>
          <p className="text-[13px] text-ink-muted">
            {greeting}, {settings.userName}
          </p>
          <h1 className="mt-1 text-[22px] sm:text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            What should I work on right now?
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            onClick={() => setAiAdvisorOpen(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md transition-all hover:scale-[1.02]"
          >
            <SparklesIcon size={14} className="text-amber-300 animate-pulse" /> Ask AI Advisor
          </Button>
          <Button onClick={() => navigate('/today')}>Today's Plan</Button>
          <Button onClick={() => navigate('/evening')}>
            <MoonIcon size={14} /> Evening Planning
          </Button>
          <Button variant="primary" size="lg" onClick={startWorking} className="pl-4 w-full sm:w-auto justify-center">
            <PlayIcon size={15} fill="currentColor" />
            {activeTask ? 'Resume working' : 'Start Working'}
          </Button>
        </div>
      </header>

      {/* Evening Banner if >= 6PM */}
      {currentHour >= 18 && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-violet-500/30 bg-violet-500/15 p-4 text-[13px] text-violet-200 shadow-[0_0_20px_rgba(139,92,246,0.15)] backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <MoonIcon size={18} className="text-violet-400 shrink-0" />
            <div>
              <p className="font-semibold">Ready to wind down? Plan tomorrow's day.</p>
              <p className="text-[12px] opacity-90">
                {tomorrowPlannedTasks.length > 0
                  ? `You have ${tomorrowPlannedTasks.length} tasks scheduled for tomorrow.`
                  : 'Review today\'s work and pick tomorrow\'s tasks from Brain Dump.'}
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" onClick={() => navigate('/evening')} className="shrink-0 w-full sm:w-auto justify-center">
            <SparklesIcon size={13} /> {tomorrowPlannedTasks.length > 0 ? 'View Tomorrow\'s Plan' : 'Start Evening Planning'}
          </Button>
        </div>
      )}

      {/* Current + Next */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4" aria-label="Focus">
        <Card className="p-4 sm:p-6">
          {activeTask && activeMeta ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-6">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex items-center gap-2 text-[12px] text-slate-400">
                    <AreaDot color={activeMeta.areaColor} />
                    {activeMeta.area} · {activeMeta.project} · {activeMeta.mainTask}
                  </div>
                  <h2 className="truncate text-[18px] sm:text-[21px] font-semibold tracking-[-0.015em] text-slate-100">
                    {activeTask.title}
                  </h2>
                  <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-slate-400 line-clamp-2">
                    {activeTask.nextAction ? `Next action — ${activeTask.nextAction}` : activeTask.description}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <StatusTag status={activeTask.status} />
                    <PriorityTag priority={activeTask.priority} />
                    <span className="text-[12px] text-slate-400">
                      Estimated {fmtDuration(activeTask.estimateMin)}
                    </span>
                    {finishEta !== null && (
                      <span className="text-[12px] text-slate-400">· Finishes ~{fmtClock(finishEta)}</span>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-left sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-white/[0.08]">
                  <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-violet-400/80">
                    Current timer
                  </p>
                  <p className="tabular mt-1 font-mono text-[32px] sm:text-[38px] leading-none tracking-tight text-violet-200">
                    {fmtStopwatch(elapsedMs)}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-start sm:justify-end gap-2">
                    {timer.status === 'running' ? (
                      <Button size="sm" onClick={() => dispatch({ type: 'PAUSE' })}>
                        <PauseIcon size={13} /> Pause
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => dispatch({ type: 'RESUME' })}>
                        <PlayIcon size={13} /> Resume
                      </Button>
                    )}
                    <Button size="sm" variant="primary" onClick={() => navigate('/work')}>
                      Work Mode
                    </Button>
                  </div>
                </div>
              </div>
              <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full border border-white/[0.08] bg-black/40">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-purple-500 to-indigo-500 shadow-[0_0_10px_rgba(139,92,246,0.5)] transition-[width] duration-1000 ease-linear"
                  style={{
                    width: `${Math.min(100, (elapsedMs / 60000 / activeTask.estimateMin) * 100)}%`
                  }}
                />
              </div>
            </>
          ) : (
            <EmptyState
              icon={<TimerIcon size={22} className="text-violet-400/70" />}
              title="No active task."
              body="Plan your day or choose your first task."
              action={
                <div className="flex flex-wrap gap-2 justify-center">
                  <Button onClick={() => navigate('/today')}>Plan today</Button>
                  <Button variant="primary" onClick={startWorking} disabled={!nextTask}>
                    <PlayIcon size={14} fill="currentColor" /> Start Working
                  </Button>
                </div>
              }
            />
          )}
        </Card>

        <Card className="flex flex-col p-4 sm:p-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-violet-400/80">Next task</p>
          {nextTask && nextMeta ? (
            <>
              <h3 className="mt-2.5 text-[15px] sm:text-[16px] font-medium leading-snug tracking-[-0.01em] text-slate-100">
                {nextTask.title}
              </h3>
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-slate-400">
                <AreaDot color={nextMeta.areaColor} />
                {nextMeta.project} · {nextMeta.mainTask}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <PriorityTag priority={nextTask.priority} />
                <span className="text-[12px] text-slate-400">{fmtDuration(nextTask.estimateMin)}</span>
              </div>
              <p className="mt-4 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-[12px] leading-relaxed text-slate-300">
                {nextTask.nextAction || 'No next action defined yet.'}
              </p>
              <Button
                className="mt-4 sm:mt-auto w-full"
                onClick={() => {
                  dispatch({ type: 'START', id: nextTask.id });
                  navigate('/work');
                }}>
                Start this instead <ArrowRightIcon size={13} />
              </Button>
            </>
          ) : (
            <p className="mt-3 text-[13px] text-slate-400">
              Nothing queued. Add tasks to today's plan to keep the runway full.
            </p>
          )}
        </Card>
      </section>

      {/* Metrics */}
      <section className="mt-4 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 md:gap-4" aria-label="Today's numbers">
        <Metric
          icon={ListChecksIcon}
          label="Today's progress"
          value={`${completedTasks.length}/${plannedTasks.length}`}
          sub="tasks completed"
        />
        <Metric icon={ClockIcon} label="Planned hours" value={fmtDuration(plannedMin)} sub={`of ${settings.availableHours}h available`} />
        <Metric icon={CheckIcon} label="Completed hours" value={fmtDuration(completedMin)} sub="logged today" />
        <Metric icon={FlameIcon} label="Focus time" value={fmtDuration(focusMs / 60000)} sub="timer running total" />
        <Metric icon={HourglassIcon} label="Remaining time" value={fmtDuration(remainingMin)} sub="left in the plan" />
        <Metric
          icon={TrendingUpIcon}
          label="Completion"
          value={`${completionPct}%`}
          sub="of today's plan"
          progress={completionPct}
        />
        <Metric
          icon={TimerIcon}
          label="Current timer"
          value={activeTask ? fmtStopwatch(elapsedMs) : '—'}
          sub={activeTask ? (timer.status === 'running' ? 'running' : 'paused') : 'idle'}
          mono
        />
        <Card className="flex flex-col justify-between p-4 sm:p-5">
          <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-violet-400/80">Schedule</p>
          <div className="my-2">
            <p className="text-[17px] sm:text-[19px] font-medium tracking-[-0.01em] text-slate-100">
              Ends {fmtClock(schedule.projectedEndMin)}
            </p>
            <p
              className={cn(
                'mt-0.5 text-[12px]',
                schedule.driftMin > 0 ? 'text-rose-400' : 'text-emerald-400'
              )}>
              {schedule.driftMin > 0
                ? `Late by ${fmtDuration(schedule.driftMin)}`
                : schedule.driftMin < 0
                ? `Ahead by ${fmtDuration(-schedule.driftMin)}`
                : 'On schedule'}
            </p>
          </div>
          <Link
            to="/today"
            className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-slate-400 hover:text-violet-300 transition-colors">
            View today's plan <ArrowRightIcon size={12} />
          </Link>
        </Card>
      </section>

      {/* Up next list */}
      <section className="mt-4" aria-label="Queue">
        <Card className="p-2">
          <div className="flex items-center justify-between px-3 sm:px-4 py-3">
            <h2 className="text-[13px] font-medium text-slate-100">Today's queue</h2>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Press <Kbd>G</Kbd> <Kbd>T</Kbd> for full schedule
            </span>
          </div>
          {plannedTasks.length === 0 ? (
            <p className="px-4 pb-5 text-[13px] text-slate-400">
              Nothing planned yet — pick today's subtasks from Brain Dump.
            </p>
          ) : (
            <ul className="px-1 sm:px-2 pb-2">
              {schedule.blocks
                .filter((b) => b.kind === 'task')
                .map((b) => {
                  const task = plannedTasks.find((t) => t.id === b.subtaskId)!;
                  const isActive = activeTask?.id === task.id;
                  return (
                    <li key={b.id}>
                      <button
                        onClick={() => {
                          dispatch({ type: 'START', id: task.id });
                          navigate('/work');
                        }}
                        disabled={task.status === 'Completed'}
                        className={cn(
                          'flex w-full items-center gap-2 sm:gap-3 rounded-xl px-2.5 sm:px-3 py-2.5 text-left transition-all duration-150 border',
                          isActive
                            ? 'bg-violet-500/15 border-violet-500/30 text-slate-100 shadow-[0_0_12px_rgba(139,92,246,0.12)]'
                            : 'text-slate-300 border-transparent hover:bg-white/[0.04]',
                          task.status === 'Completed' && 'opacity-50'
                        )}>
                        <span className="tabular w-[75px] sm:w-[112px] shrink-0 font-mono text-[11px] sm:text-[12px] text-slate-400">
                          {fmtClock(b.startMin)}
                        </span>
                        <span
                          className={cn(
                            'flex-1 truncate text-[13px]',
                            task.status === 'Completed' ? 'text-slate-500 line-through' : 'text-slate-100'
                          )}>
                          {task.title}
                        </span>
                        <span className="truncate text-[12px] text-slate-500 hidden md:inline">{b.subtitle}</span>
                        <PriorityTag priority={task.priority} />
                        <span className="tabular w-[48px] sm:w-[52px] shrink-0 text-right text-[11px] sm:text-[12px] text-slate-400">
                          {fmtDuration(b.durationMin)}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          )}
        </Card>
      </section>
      <AIDailyAdvisorModal isOpen={aiAdvisorOpen} onClose={() => setAiAdvisorOpen(false)} />
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  sub,
  progress,
  mono
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  progress?: number;
  mono?: boolean;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-1.5 text-violet-400/80">
        <Icon size={13} />
        <p className="text-[10px] font-medium uppercase tracking-[0.08em]">{label}</p>
      </div>
      <p
        className={cn(
          'mt-2.5 text-[24px] font-semibold leading-none tracking-[-0.02em] text-slate-100',
          mono && 'tabular font-mono text-[22px] font-medium text-violet-200'
        )}>
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[12px] text-slate-400">{sub}</p>}
      {progress !== undefined && (
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 shadow-[0_0_8px_rgba(139,92,246,0.4)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </Card>
  );
}