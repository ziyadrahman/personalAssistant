import React, { useMemo, useState } from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ColumnsIcon,
  FolderPlusIcon,
  LayersIcon,
  ListIcon,
  PlusIcon,
  SearchIcon,
  SunIcon } from
'lucide-react';
import { useStore } from '../store/store';
import { Priority, Status, Subtask } from '../types';
import {
  AreaDot,
  Button,
  Card,
  Chip,
  cn,
  EmptyState,
  inputClass,
  PageHeader,
  PriorityTag,
  Select,
  StatusTag } from
'../components/ui';
import { NewAreaDialog, NewProjectDialog, NewTaskDialog, QuickCapture } from '../components/TaskDialogs';
import { TaskDrawer } from '../components/TaskDrawer';
import { fmtDate, fmtDuration } from '../lib/time';
import { INBOX_MAIN_TASK_ID } from '../data/seed';

const statuses: Status[] = ['Not Started', 'In Progress', 'Paused', 'Completed'];

export function BrainDump() {
  const { subtasks, areas, projects, mainTasks, describe, dispatch, priorityRank } = useStore();
  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [query, setQuery] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [capture, setCapture] = useState('');
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [newArea, setNewArea] = useState(false);
  const [newTask, setNewTask] = useState(false);
  const [newProject, setNewProject] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subtasks.filter((t) => {
      const meta = describe(t);
      if (areaFilter !== 'All' && meta.areaId !== areaFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return `${t.title} ${t.description} ${t.nextAction} ${t.tags.join(' ')} ${meta.project} ${meta.mainTask}`.
      toLowerCase().
      includes(q);
    });
  }, [subtasks, query, areaFilter, priorityFilter, statusFilter, describe]);

  const grouped = useMemo(() => {
    return areas.
    map((area) => ({
      area,
      projects: projects.
      filter((p) => p.areaId === area.id).
      map((project) => ({
        project,
        mains: mainTasks.
        filter((m) => m.projectId === project.id).
        map((main) => ({
          main,
          tasks: filtered.
          filter((t) => t.mainTaskId === main.id).
          sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
        })).
        filter((m) => m.tasks.length > 0)
      })).
      filter((p) => p.mains.length > 0)
    })).
    filter((a) => a.projects.length > 0);
  }, [areas, projects, mainTasks, filtered, priorityRank]);

  const openTask = openTaskId ? subtasks.find((t) => t.id === openTaskId) ?? null : null;

  const quickCapture = () => {
    if (!capture.trim()) return;
    dispatch({
      type: 'ADD_SUBTASK',
      subtask: {
        id: `s-${Date.now()}`,
        mainTaskId: mainTasks.find((m) => m.name === 'Quick Capture')?.id || mainTasks[0]?.id || INBOX_MAIN_TASK_ID,
        title: capture.trim(),
        description: '',
        estimateMin: 30,
        priority: 'Medium',
        status: 'Not Started',
        tags: [],
        deadline: null,
        energy: 'Medium',
        context: 'Deep Work',
        nextAction: '',
        checklist: [],
        plannedToday: false,
        order: subtasks.length + 1,
        workedMs: 0
      }
    });
    setCapture('');
  };

  const filtersActive =
  query || areaFilter !== 'All' || priorityFilter !== 'All' || statusFilter !== 'All';

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="Brain Dump"
        subtitle="The master database. Area → Project → Main Task → Sub Task."
        actions={
          <>
            <Button onClick={() => setNewArea(true)}>
              <LayersIcon size={14} /> New Area
            </Button>
            <Button onClick={() => setNewProject(true)}>
              <FolderPlusIcon size={14} /> New Project
            </Button>
            <Button variant="primary" onClick={() => setNewTask(true)}>
              <PlusIcon size={14} /> New Task
            </Button>
          </>
        }
      />

      <QuickCapture value={capture} onChange={setCapture} onSubmit={quickCapture} className="mb-4" />

      <div className="mb-4 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search everything…"
            className={cn(inputClass, 'bg-surface pl-9 shadow-card ring-0')}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="All">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="All">All priorities</option>
            {(['Critical', 'High', 'Medium', 'Low'] as Priority[]).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[140px] bg-surface shadow-card ring-0">
            <option value="All">Any status</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
          {filtersActive && (
            <Button
              onClick={() => {
                setQuery('');
                setAreaFilter('All');
                setPriorityFilter('All');
                setStatusFilter('All');
              }}>
              Clear
            </Button>
          )}
          <div className="flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-0.5 shadow-card ml-auto sm:ml-0">
            <ViewTab active={view === 'table'} onClick={() => setView('table')} icon={ListIcon} label="Table" />
            <ViewTab
              active={view === 'kanban'}
              onClick={() => setView('kanban')}
              icon={ColumnsIcon}
              label="Kanban"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nothing here."
          body="Adjust the filters, or capture the next thing on your mind above."
        />
      ) : view === 'table' ? (
        <div className="space-y-4 overflow-x-auto pb-2">
          {grouped.map(({ area, projects: areaProjects }) => (
            <Card key={area.id} className="overflow-hidden min-w-[680px] sm:min-w-0">
              <button
                onClick={() => setCollapsed((c) => ({ ...c, [area.id]: !c[area.id] }))}
                className="flex w-full items-center gap-2.5 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.02]">
                <ChevronDownIcon
                  size={14}
                  className={cn('text-slate-400 transition-transform', collapsed[area.id] && '-rotate-90')}
                />
                <AreaDot color={area.color} />
                <span className="text-[13px] font-medium text-slate-100">{area.name}</span>
                <span className="text-[12px] text-slate-400">
                  {areaProjects.reduce(
                    (sum, p) => sum + p.mains.reduce((s, m) => s + m.tasks.length, 0),
                    0
                  )}{' '}
                  tasks
                </span>
              </button>
              {!collapsed[area.id] &&
                areaProjects.map(({ project, mains }) => (
                  <div key={project.id} className="border-t border-white/[0.08]">
                    <div className="flex items-baseline gap-2 bg-black/40 border-b border-white/[0.06] px-5 py-2">
                      <span className="text-[12px] font-medium text-slate-300">{project.name}</span>
                    </div>
                    {mains.map(({ main, tasks }) => (
                      <div key={main.id}>
                        <div className="px-5 pb-1 pt-3 text-[11px] uppercase tracking-[0.06em] text-violet-400/80">
                          {main.name}
                        </div>
                        <ul className="px-2 pb-2">
                          {tasks.map((t) => (
                            <TableRow key={t.id} task={t} onOpen={() => setOpenTaskId(t.id)} />
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ))}
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statuses.map((status) => {
            const cards = filtered
              .filter((t) => t.status === status)
              .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
            return (
              <section key={status} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-2">
                <div className="flex items-center justify-between px-2.5 py-2">
                  <h2 className="text-[12px] font-medium text-slate-300">{status}</h2>
                  <span className="text-[11px] text-slate-400">{cards.length}</span>
                </div>
                <ul className="space-y-2">
                  {cards.map((t) => {
                    const meta = describe(t);
                    const idx = statuses.indexOf(t.status);
                    return (
                      <li key={t.id}>
                        <div className="group rounded-xl border border-white/[0.08] bg-surface/80 backdrop-blur-md p-3 shadow-card transition-all duration-150 hover:border-white/[0.14]">
                          <button onClick={() => setOpenTaskId(t.id)} className="w-full text-left">
                            <p className="text-[13px] leading-snug text-slate-100">{t.title}</p>
                            <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                              <AreaDot color={meta.areaColor} />
                              {meta.project}
                            </p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              <PriorityTag priority={t.priority} />
                              <Chip>{fmtDuration(t.estimateMin)}</Chip>
                              {t.plannedToday && (
                                <Chip className="bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                  Today
                                </Chip>
                              )}
                            </div>
                          </button>
                          <div className="mt-2 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                            <button
                              disabled={idx === 0}
                              onClick={() =>
                                dispatch({
                                  type: 'UPDATE_SUBTASK',
                                  id: t.id,
                                  patch: { status: statuses[idx - 1] }
                                })
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                              aria-label="Move to previous status">
                              <ChevronLeftIcon size={13} />
                            </button>
                            <button
                              onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: t.id })}
                              className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200">
                              <SunIcon size={11} /> {t.plannedToday ? 'Unplan' : 'Today'}
                            </button>
                            <button
                              disabled={idx === statuses.length - 1}
                              onClick={() =>
                                dispatch({
                                  type: 'UPDATE_SUBTASK',
                                  id: t.id,
                                  patch: { status: statuses[idx + 1] }
                                })
                              }
                              className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white/[0.08] disabled:opacity-30"
                              aria-label="Move to next status">
                              <ChevronRightIcon size={13} />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  {cards.length === 0 && (
                    <li className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[12px] text-slate-500">
                      Empty
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {openTask && <TaskDrawer task={openTask} onClose={() => setOpenTaskId(null)} />}
      {newArea && <NewAreaDialog onClose={() => setNewArea(false)} />}
      {newTask && <NewTaskDialog onClose={() => setNewTask(false)} />}
      {newProject && <NewProjectDialog onClose={() => setNewProject(false)} />}
    </div>
  );
}

function TableRow({ task, onOpen }: { task: Subtask; onOpen: () => void }) {
  const { dispatch } = useStore();
  return (
    <li>
      <div
        className={cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2 transition-all duration-150 hover:bg-white/[0.04]',
          task.status === 'Completed' && 'opacity-50'
        )}>
        <button
          onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: task.id })}
          aria-label={task.plannedToday ? 'Remove from today' : 'Add to today'}
          title={task.plannedToday ? 'Remove from today' : 'Add to today'}
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all duration-150',
            task.plannedToday
              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30 shadow-[0_0_8px_rgba(139,92,246,0.3)]'
              : 'text-slate-500 opacity-0 hover:bg-white/[0.08] group-hover:opacity-100'
          )}>
          <SunIcon size={13} />
        </button>
        <button onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span
            className={cn(
              'block truncate text-[13px] text-slate-100',
              task.status === 'Completed' && 'line-through text-slate-500'
            )}>
            {task.title}
          </span>
          {task.nextAction && (
            <span className="mt-0.5 block truncate text-[11px] text-slate-400">→ {task.nextAction}</span>
          )}
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          {task.tags.slice(0, 2).map((tag) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>
        <span className="w-[92px] shrink-0 text-right text-[11px] text-slate-400">
          {task.deadline ? `Due ${fmtDate(task.deadline)}` : ''}
        </span>
        <span className="w-[86px] shrink-0 text-right text-[11px] text-slate-400">
          {task.energy} energy
        </span>
        <span className="tabular w-[52px] shrink-0 text-right text-[12px] text-slate-400">
          {fmtDuration(task.estimateMin)}
        </span>
        <PriorityTag priority={task.priority} className="w-[62px] justify-center" />
        <StatusTag status={task.status} className="w-[96px] justify-center" />
      </div>
    </li>
  );
}

function ViewTab({
  active,
  onClick,
  icon: Icon,
  label
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-[12px] transition-all duration-150 border',
        active
          ? 'bg-violet-500/20 border-violet-500/30 font-medium text-violet-200 shadow-[0_0_10px_rgba(139,92,246,0.15)]'
          : 'text-slate-400 border-transparent hover:text-slate-200'
      )}>
      <Icon size={13} /> {label}
    </button>
  );
}