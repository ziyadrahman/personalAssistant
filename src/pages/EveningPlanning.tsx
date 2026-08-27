import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  CoffeeIcon,
  MoonIcon,
  SearchIcon,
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
import { fmtClock, fmtDuration, isoDate, parseClock, toInputClock } from '../lib/time';
import { buildSchedule } from '../lib/schedule';

import { api } from '../lib/api';

export function EveningPlanning() {
  const navigate = useNavigate();
  const store = useStore();
  const {
    subtasks,
    plannedTasks,
    tomorrowPlannedTasks,
    settings,
    describe,
    dispatch,
    priorityRank,
    areas
  } = store;

  const defaultTargetDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return isoDate(d);
  }, []);

  const [targetDateIso, setTargetDateIso] = useState<string>(defaultTargetDate);
  const isTargetToday = targetDateIso === isoDate();

  const targetPlannedTasks = isTargetToday ? plannedTasks : tomorrowPlannedTasks;
  const togglePlanAction = isTargetToday ? 'TOGGLE_PLAN' : 'TOGGLE_PLAN_TOMORROW';
  const moveOrderAction = isTargetToday ? 'MOVE_ORDER' : 'MOVE_TOMORROW_ORDER';

  const [tomorrowStartMin, setTomorrowStartMin] = useState<number>(
    isTargetToday ? settings.dayStartMin : (settings.tomorrowDayStartMin ?? settings.dayStartMin)
  );
  const [tomorrowAvailableHours, setTomorrowAvailableHours] = useState<number>(
    isTargetToday ? settings.availableHours : (settings.tomorrowAvailableHours ?? settings.availableHours)
  );

  // Unfinished today tasks
  const unfinishedToday = useMemo(
    () => plannedTasks.filter((t) => t.status !== 'Completed'),
    [plannedTasks]
  );
  const completedTodayCount = plannedTasks.filter((t) => t.status === 'Completed').length;

  // Schedule calculation for target date
  const schedule = useMemo(
    () =>
      buildSchedule({
        tasks: targetPlannedTasks,
        plannedStartMin: tomorrowStartMin,
        actualStartMin: null,
        breakEveryMin: settings.breakEveryMin,
        breakLengthMin: settings.breakLengthMin,
        liveMinutesByTask: {},
        labelFor: (t) => `${describe(t).project} · ${describe(t).mainTask}`
      }),
    [targetPlannedTasks, tomorrowStartMin, settings, describe]
  );

  const plannedMin = targetPlannedTasks.reduce((s, t) => s + t.estimateMin, 0);
  const availableMin = tomorrowAvailableHours * 60;
  const breakTotalMin =
    settings.breakLengthMin > 0
      ? Math.floor(plannedMin / settings.breakEveryMin) * settings.breakLengthMin
      : 0;
  const overBy = plannedMin + breakTotalMin - availableMin;
  const overCapacity = overBy > 0;

  // Low-priority overflow candidates
  const overflowCandidates = useMemo(() => {
    return [...targetPlannedTasks]
      .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || b.estimateMin - a.estimateMin)
      .slice(0, 3);
  }, [targetPlannedTasks, priorityRank]);

  // Search & Filter state for Brain Dump tasks selection
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | 'selected' | 'unselected'>('all');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('All');

  // Available tasks in Brain Dump (not completed)
  const brainDumpAvailable = useMemo(
    () => subtasks.filter((s) => s.status !== 'Completed'),
    [subtasks]
  );

  const filteredBrainDumpAvailable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return brainDumpAvailable.filter((t) => {
      const isSelected = isTargetToday ? !!t.plannedToday : !!t.plannedTomorrow;
      if (planFilter === 'selected' && !isSelected) return false;
      if (planFilter === 'unselected' && isSelected) return false;

      const meta = describe(t);
      if (selectedAreaFilter !== 'All' && meta.area !== selectedAreaFilter) return false;

      if (!q) return true;

      const matchTitle = t.title.toLowerCase().includes(q);
      const matchProject = meta.project.toLowerCase().includes(q);
      const matchArea = meta.area.toLowerCase().includes(q);
      const matchMainTask = meta.mainTask.toLowerCase().includes(q);
      const matchTags = t.tags ? t.tags.some((tag) => tag.toLowerCase().includes(q)) : false;
      const matchContext = t.context ? t.context.toLowerCase().includes(q) : false;

      return matchTitle || matchProject || matchArea || matchMainTask || matchTags || matchContext;
    });
  }, [brainDumpAvailable, searchQuery, planFilter, selectedAreaFilter, isTargetToday, describe]);

  const handleSelectAllFiltered = () => {
    filteredBrainDumpAvailable.forEach((t) => {
      const isSelected = isTargetToday ? !!t.plannedToday : !!t.plannedTomorrow;
      if (!isSelected) {
        dispatch({ type: togglePlanAction, id: t.id });
      }
    });
  };

  const handleDeselectAllFiltered = () => {
    filteredBrainDumpAvailable.forEach((t) => {
      const isSelected = isTargetToday ? !!t.plannedToday : !!t.plannedTomorrow;
      if (isSelected) {
        dispatch({ type: togglePlanAction, id: t.id });
      }
    });
  };

  const { tomorrowDateLabel, tomorrowDateFull } = useMemo(() => {
    if (!targetDateIso) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return {
        tomorrowDateLabel: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        tomorrowDateFull: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
      };
    }
    const [y, m, d] = targetDateIso.split('-').map((n) => parseInt(n, 10));
    const dateObj = new Date(y, m - 1, d);
    return {
      tomorrowDateLabel: dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      tomorrowDateFull: dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
    };
  }, [targetDateIso]);

  const handleSavePlan = () => {
    if (isTargetToday) {
      dispatch({
        type: 'UPDATE_SETTINGS',
        patch: { dayStartMin: tomorrowStartMin, availableHours: tomorrowAvailableHours }
      });
      api.dailyPlans.save({
        date: targetDateIso,
        plannedSubtaskIds: targetPlannedTasks.map((t) => t.id),
        isSaved: true,
        availableHours: tomorrowAvailableHours,
        dayStartMin: tomorrowStartMin
      }).catch((err) => console.error('Error saving daily plan:', err));
      navigate('/today');
    } else {
      dispatch({
        type: 'SAVE_EVENING_PLAN',
        tomorrowDayStartMin: tomorrowStartMin,
        tomorrowAvailableHours: tomorrowAvailableHours
      });
      api.dailyPlans.save({
        date: targetDateIso,
        plannedSubtaskIds: targetPlannedTasks.map((t) => t.id),
        isSaved: true,
        availableHours: tomorrowAvailableHours,
        dayStartMin: tomorrowStartMin
      }).catch((err) => console.error('Error saving daily plan:', err));
      navigate('/tomorrow');
    }
  };

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="Evening Planning"
        subtitle={`Planning for ${tomorrowDateFull} (${tomorrowDateLabel}). Wrap up today, pick tasks for tomorrow, and auto-generate your schedule.`}
        actions={
          <Button variant="primary" onClick={handleSavePlan}>
            <SparklesIcon size={14} /> Save Tomorrow's Plan ({tomorrowDateLabel})
          </Button>
        }
      />

      {/* Step 1: Today's Reflection & Wrap-up */}
      <section className="mb-6">
        <h2 className="mb-3 text-[14px] font-semibold text-ink flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px]">1</span>
          Today's Summary
        </h2>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[15px] font-medium text-ink">
                Completed {completedTodayCount} of {plannedTasks.length} planned tasks today
              </p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                {unfinishedToday.length === 0
                  ? 'All planned tasks were finished today! Outstanding job.'
                  : `${unfinishedToday.length} unfinished task(s) remaining.`}
              </p>
            </div>
            {completedTodayCount > 0 && (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                <CheckIcon size={16} />
              </span>
            )}
          </div>

          {unfinishedToday.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line pt-2">
              {unfinishedToday.map((t) => {
                const meta = describe(t);
                return (
                  <li key={t.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 text-[13px]">
                    <div className="min-w-0 flex-1">
                      <span className="font-medium text-ink">{t.title}</span>
                      <span className="ml-2 text-[11px] text-ink-muted">
                        ({meta.project} · {fmtDuration(t.estimateMin)})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityTag priority={t.priority} />
                      <button
                        onClick={() => dispatch({ type: 'TOGGLE_PLAN_TOMORROW', id: t.id })}
                        className={cn(
                          'flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12px] transition-colors',
                          t.plannedTomorrow
                            ? 'bg-accent-soft font-medium text-accent'
                            : 'bg-black/[0.04] text-ink-muted hover:text-ink'
                        )}
                      >
                        <MoonIcon size={12} />
                        {t.plannedTomorrow ? 'On Tomorrow\'s Plan' : 'Add to Tomorrow'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>

      {/* Step 2: Capacity & Tomorrow Config */}
      <section className="mb-6">
        <h2 className="mb-3 text-[14px] font-semibold text-ink flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px]">2</span>
          Tomorrow's Target Hours & Capacity ({tomorrowDateLabel})
        </h2>
        <Card className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 p-4 sm:p-5">
          <Field label="Target Plan Date">
            <input
              type="date"
              value={targetDateIso}
              onChange={(e) => setTargetDateIso(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Start Time">
            <input
              type="time"
              value={toInputClock(tomorrowStartMin)}
              onChange={(e) => setTomorrowStartMin(parseClock(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field
            label="Available Hours"
            hint={`Ends at ${fmtClock(tomorrowStartMin + tomorrowAvailableHours * 60)}`}
          >
            <Select
              value={tomorrowAvailableHours}
              onChange={(e) => setTomorrowAvailableHours(Number(e.target.value))}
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
              Planned Load
            </p>
            <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">
              {fmtDuration(plannedMin)}
            </p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              {tomorrowPlannedTasks.length} tasks planned
            </p>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
              Projected Finish
            </p>
            <p className="text-[19px] font-medium tracking-[-0.01em] text-ink">
              {fmtClock(schedule.projectedEndMin)}
            </p>
            <p
              className={cn(
                'mt-0.5 text-[12px]',
                overCapacity ? 'font-medium text-signal-critical' : 'text-signal-done'
              )}
            >
              {overCapacity ? `Over by ${fmtDuration(overBy)}` : 'Within available capacity'}
            </p>
          </div>
        </Card>

        {/* Capacity warning */}
        {overCapacity && (
          <Card className="mt-3 bg-signal-highSoft p-5 shadow-none ring-1 ring-[#f0e2c6]">
            <div className="flex items-start gap-3">
              <AlertTriangleIcon size={17} className="mt-0.5 shrink-0 text-signal-high" />
              <div className="flex-1">
                <p className="text-[13px] font-medium text-signal-high">
                  Capacity Exceeded — Tomorrow's planned load exceeds your {tomorrowAvailableHours}h capacity by{' '}
                  {fmtDuration(overBy)}.
                </p>
                <p className="mt-1 text-[12px] text-[#8c6415]">
                  Deselect lower-priority tasks to balance tomorrow's plan.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {overflowCandidates.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => dispatch({ type: togglePlanAction, id: t.id })}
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
      </section>

      {/* Step 3: Select Subtasks directly from Brain Dump */}
      <section className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-ink flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px]">3</span>
            Select Subtasks for Plan ({tomorrowDateLabel})
          </h2>
          {filteredBrainDumpAvailable.length > 0 && (
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-ink-muted hidden sm:inline">
                {filteredBrainDumpAvailable.length} of {brainDumpAvailable.length} tasks
              </span>
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="rounded-md bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent/20 transition-colors"
                title="Select all currently visible/filtered tasks"
              >
                Select All Filtered
              </button>
              <button
                type="button"
                onClick={handleDeselectAllFiltered}
                className="rounded-md bg-black/[0.04] px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-black/[0.08] transition-colors"
                title="Deselect all currently visible/filtered tasks"
              >
                Deselect All Filtered
              </button>
            </div>
          )}
        </div>

        <Card className="overflow-hidden">
          {/* Search & Filter Header Bar */}
          <div className="border-b border-line bg-canvas/40 p-3 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Search input field */}
              <div className="relative flex-1">
                <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title, project, area..."
                  className={cn(inputClass, 'bg-surface pl-9 pr-8 shadow-card ring-0 text-[13px]')}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink p-1"
                    title="Clear search"
                  >
                    <XIcon size={13} />
                  </button>
                )}
              </div>

              {/* Status Filter Buttons */}
              <div className="flex items-center gap-1 bg-surface p-1 rounded-xl border border-line shadow-card shrink-0">
                <button
                  type="button"
                  onClick={() => setPlanFilter('all')}
                  className={cn(
                    'px-2.5 py-1 text-[12px] rounded-lg transition-colors font-medium',
                    planFilter === 'all'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  All ({brainDumpAvailable.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlanFilter('selected')}
                  className={cn(
                    'px-2.5 py-1 text-[12px] rounded-lg transition-colors font-medium',
                    planFilter === 'selected'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  Selected ({brainDumpAvailable.filter((t) => (isTargetToday ? t.plannedToday : t.plannedTomorrow)).length})
                </button>
                <button
                  type="button"
                  onClick={() => setPlanFilter('unselected')}
                  className={cn(
                    'px-2.5 py-1 text-[12px] rounded-lg transition-colors font-medium',
                    planFilter === 'unselected'
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  Unselected ({brainDumpAvailable.filter((t) => !(isTargetToday ? t.plannedToday : t.plannedTomorrow)).length})
                </button>
              </div>

              {/* Area Filter */}
              {areas && areas.length > 0 && (
                <Select
                  value={selectedAreaFilter}
                  onChange={(e) => setSelectedAreaFilter(e.target.value)}
                  className="bg-surface text-[12px] shadow-card ring-0 h-[34px] sm:w-[130px] shrink-0"
                >
                  <option value="All">All Areas</option>
                  {areas.map((a) => (
                    <option key={a.id} value={a.name}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              )}
            </div>

            {(searchQuery || planFilter !== 'all' || selectedAreaFilter !== 'All') && (
              <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1 border-t border-line/60">
                <span>
                  Showing {filteredBrainDumpAvailable.length} of {brainDumpAvailable.length} tasks
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPlanFilter('all');
                    setSelectedAreaFilter('All');
                  }}
                  className="text-accent hover:underline font-medium"
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>

          <ul className="max-h-[380px] overflow-y-auto divide-y divide-line p-2">
            {filteredBrainDumpAvailable.length === 0 ? (
              <li className="px-5 py-10 text-center text-sm text-ink-muted">
                {searchQuery || planFilter !== 'all' || selectedAreaFilter !== 'All' ? (
                  <div>
                    <p className="font-medium text-ink">No tasks match your search or active filters.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setPlanFilter('all');
                        setSelectedAreaFilter('All');
                      }}
                      className="mt-2 text-[12px] text-accent hover:underline font-medium inline-block"
                    >
                      Clear search & filters
                    </button>
                  </div>
                ) : (
                  'No tasks available in Brain Dump.'
                )}
              </li>
            ) : (
              filteredBrainDumpAvailable.map((t) => {
                const meta = describe(t);
                const isSelected = isTargetToday ? !!t.plannedToday : !!t.plannedTomorrow;
                return (
                  <li key={t.id}>
                    <button
                      onClick={() => dispatch({ type: togglePlanAction, id: t.id })}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                        isSelected ? 'bg-accent-soft/70' : 'hover:bg-black/[0.03]'
                      )}
                    >
                      <div
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors',
                          isSelected
                            ? 'border-accent bg-accent text-white'
                            : 'border-lineStrong bg-surface text-transparent'
                        )}
                      >
                        <CheckIcon size={12} strokeWidth={3} />
                      </div>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-ink">{t.title}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-ink-muted">
                          <AreaDot color={meta.areaColor} />
                          {meta.area} · {meta.project} · {meta.mainTask}
                        </span>
                      </span>
                      <PriorityTag priority={t.priority} />
                      <span className="w-[52px] shrink-0 text-right text-[12px] text-ink-muted">
                        {fmtDuration(t.estimateMin)}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </Card>
      </section>

      {/* Step 4: Auto-Generated Schedule Preview & Editing */}
      <section className="mb-8">
        <h2 className="mb-3 text-[14px] font-semibold text-ink flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[11px]">4</span>
          Schedule Preview & Ordering ({tomorrowDateLabel})
        </h2>
        {targetPlannedTasks.length === 0 ? (
          <EmptyState
            title="No tasks selected for this plan yet."
            body="Select subtasks from Brain Dump above to auto-generate the schedule."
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
                const task = targetPlannedTasks.find((t) => t.id === b.subtaskId)!;
                if (!task) return null;
                const meta = describe(task);
                return (
                  <li
                    key={b.id}
                    className="group flex items-center gap-5 px-5 py-3.5 transition-colors hover:bg-black/[0.02]"
                  >
                    <span className="tabular w-[150px] shrink-0 font-mono text-[12px] text-ink">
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
                        onClick={() => dispatch({ type: moveOrderAction, id: task.id, direction: -1 })}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05] hover:text-ink"
                      >
                        <ArrowUpIcon size={13} />
                      </button>
                      <button
                        title="Move later"
                        onClick={() => dispatch({ type: moveOrderAction, id: task.id, direction: 1 })}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05] hover:text-ink"
                      >
                        <ArrowDownIcon size={13} />
                      </button>
                      <button
                        title="Remove from plan"
                        onClick={() => dispatch({ type: togglePlanAction, id: task.id })}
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
              <span>{tomorrowPlannedTasks.length} tasks scheduled for tomorrow</span>
              <span>Projected finish {fmtClock(schedule.projectedEndMin)}</span>
            </div>
          </Card>
        )}
      </section>

      <div className="flex justify-end">
        <Button variant="primary" size="lg" onClick={handleSavePlan}>
          <SparklesIcon size={16} /> Save Tomorrow's Plan
        </Button>
      </div>
    </div>
  );
}
