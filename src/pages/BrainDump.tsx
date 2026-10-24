import React, { useMemo, useState } from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ColumnsIcon,
  FolderPlusIcon,
  LayersIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  Trash2Icon,
  XIcon,
  CheckIcon,
  FileUpIcon
} from 'lucide-react';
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
  StatusTag
} from '../components/ui';
import { NewAreaDialog, NewProjectDialog, NewTaskDialog, QuickCapture } from '../components/TaskDialogs';
import { TaskDrawer } from '../components/TaskDrawer';
import { CompactTaskEdit } from '../components/CompactTaskEdit';
import { JsonImportModal } from '../components/JsonImportModal';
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
  const [quickEditTaskId, setQuickEditTaskId] = useState<string | null>(null);

  const [newArea, setNewArea] = useState(false);
  const [newTask, setNewTask] = useState(false);
  const [newProject, setNewProject] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  // Inline Hierarchy Creation & Edit States
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [editAreaName, setEditAreaName] = useState('');

  const [creatingProjectAreaId, setCreatingProjectAreaId] = useState<string | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState('');

  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectName, setEditProjectName] = useState('');

  const [creatingMainTaskProjectId, setCreatingMainTaskProjectId] = useState<string | null>(null);
  const [newMainTaskTitle, setNewMainTaskTitle] = useState('');

  const [editingMainTaskId, setEditingMainTaskId] = useState<string | null>(null);
  const [editMainTaskName, setEditMainTaskName] = useState('');

  const [creatingSubtaskMainId, setCreatingSubtaskMainId] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // JSON Import Modal State
  const [importJsonOpen, setImportJsonOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subtasks.filter((t) => {
      const meta = describe(t);
      if (areaFilter !== 'All' && meta.areaId !== areaFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return `${t.title} ${t.description} ${t.nextAction} ${t.tags.join(' ')} ${meta.project} ${meta.mainTask}`
        .toLowerCase()
        .includes(q);
    });
  }, [subtasks, query, areaFilter, priorityFilter, statusFilter, describe]);

  const grouped = useMemo(() => {
    return areas
      .map((area) => ({
        area,
        projects: projects
          .filter((p) => p.areaId === area.id)
          .map((project) => ({
            project,
            mains: mainTasks
              .filter((m) => m.projectId === project.id)
              .map((main) => ({
                main,
                tasks: filtered
                  .filter((t) => t.mainTaskId === main.id)
                  .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
              }))
          }))
      }));
  }, [areas, projects, mainTasks, filtered, priorityRank]);

  const openTask = openTaskId ? subtasks.find((t) => t.id === openTaskId) ?? null : null;
  const quickEditTask = quickEditTaskId ? subtasks.find((t) => t.id === quickEditTaskId) ?? null : null;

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

  const handleSaveAreaRename = (areaId: string) => {
    if (editAreaName.trim()) {
      dispatch({ type: 'UPDATE_AREA', id: areaId, patch: { name: editAreaName.trim() } });
    }
    setEditingAreaId(null);
  };

  const handleCreateProjectInline = (areaId: string) => {
    if (!newProjectTitle.trim()) return;
    const projId = `p-${Date.now()}`;
    const mainId = `m-${Date.now()}`;
    dispatch({
      type: 'ADD_PROJECT',
      project: { id: projId, areaId, name: newProjectTitle.trim() },
      mainTask: { id: mainId, projectId: projId, name: 'General' }
    });
    setNewProjectTitle('');
    setCreatingProjectAreaId(null);
  };

  const handleSaveProjectRename = (projectId: string) => {
    if (editProjectName.trim()) {
      dispatch({ type: 'UPDATE_PROJECT', id: projectId, patch: { name: editProjectName.trim() } });
    }
    setEditingProjectId(null);
  };

  const handleCreateMainTaskInline = (projectId: string) => {
    if (!newMainTaskTitle.trim()) return;
    const mainId = `m-${Date.now()}`;
    dispatch({
      type: 'ADD_MAIN_TASK',
      mainTask: { id: mainId, projectId, name: newMainTaskTitle.trim() }
    });
    setNewMainTaskTitle('');
    setCreatingMainTaskProjectId(null);
  };

  const handleSaveMainTaskRename = (mainTaskId: string) => {
    if (editMainTaskName.trim()) {
      dispatch({ type: 'UPDATE_MAIN_TASK', id: mainTaskId, patch: { name: editMainTaskName.trim() } });
    }
    setEditingMainTaskId(null);
  };

  const handleCreateSubtaskInline = (mainTaskId: string) => {
    if (!newSubtaskTitle.trim()) return;
    dispatch({
      type: 'ADD_SUBTASK',
      subtask: {
        id: `s-${Date.now()}`,
        mainTaskId,
        title: newSubtaskTitle.trim(),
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
    setNewSubtaskTitle('');
  };

  const filtersActive = query || areaFilter !== 'All' || priorityFilter !== 'All' || statusFilter !== 'All';

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="Brain Dump"
        subtitle="The master database. Area → Project → Main Task → Sub Task."
        actions={
          <>
            <Button onClick={() => setImportJsonOpen(true)}>
              <FileUpIcon size={14} /> Import JSON
            </Button>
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

      {filtered.length === 0 && !filtersActive ? (
        <EmptyState
          title="Nothing here."
          body="Adjust the filters, or capture the next thing on your mind above."
        />
      ) : view === 'table' ? (
        <div className="space-y-4 overflow-x-auto pb-2">
          {grouped.map(({ area, projects: areaProjects }) => (
            <Card key={area.id} className="overflow-hidden min-w-[680px] sm:min-w-0">
              {/* AREA HEADER ROW */}
              <div className="group flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-white/[0.02]">
                <div className="flex flex-1 items-center gap-2.5">
                  <button
                    onClick={() => setCollapsed((c) => ({ ...c, [area.id]: !c[area.id] }))}
                    className="flex items-center gap-2 text-left">
                    <ChevronDownIcon
                      size={14}
                      className={cn('text-slate-400 transition-transform', collapsed[area.id] && '-rotate-90')}
                    />
                    <AreaDot color={area.color} />
                  </button>

                  {editingAreaId === area.id ? (
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <input
                        autoFocus
                        value={editAreaName}
                        onChange={(e) => setEditAreaName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveAreaRename(area.id);
                          if (e.key === 'Escape') setEditingAreaId(null);
                        }}
                        className={cn(inputClass, 'h-7 py-0 px-2 text-[13px] font-medium w-48 bg-surface')}
                      />
                      <button
                        onClick={() => handleSaveAreaRename(area.id)}
                        className="text-violet-400 hover:text-violet-300 p-1">
                        <CheckIcon size={14} />
                      </button>
                      <button onClick={() => setEditingAreaId(null)} className="text-slate-400 hover:text-slate-200 p-1">
                        <XIcon size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setCollapsed((c) => ({ ...c, [area.id]: !c[area.id] }))}
                      className="flex items-center gap-2">
                      <span className="text-[13px] font-medium text-slate-100">{area.name}</span>
                      <span className="text-[12px] text-slate-400">
                        {areaProjects.reduce(
                          (sum, p) => sum + p.mains.reduce((s, m) => s + m.tasks.length, 0),
                          0
                        )}{' '}
                        tasks
                      </span>
                    </button>
                  )}
                </div>

                {/* AREA CONTEXTUAL ACTIONS */}
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      setEditingAreaId(area.id);
                      setEditAreaName(area.name);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors"
                    title="Edit Area">
                    <PencilIcon size={11} /> Edit
                  </button>
                  <button
                    onClick={() => {
                      setCreatingProjectAreaId(area.id);
                      setNewProjectTitle('');
                      if (collapsed[area.id]) setCollapsed((c) => ({ ...c, [area.id]: false }));
                    }}
                    className="flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-1 text-[11px] font-medium text-violet-300 hover:bg-violet-500/20 transition-colors"
                    title="Add Project to Area">
                    <PlusIcon size={11} /> Project
                  </button>
                  <button
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete "${area.name}" and all its projects and tasks?`)) {
                        dispatch({ type: 'DELETE_AREA', id: area.id });
                      }
                    }}
                    className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 transition-colors"
                    title="Delete Area">
                    <Trash2Icon size={11} /> Delete
                  </button>
                </div>
              </div>

              {!collapsed[area.id] && (
                <>
                  {/* INLINE NEW PROJECT FORM */}
                  {creatingProjectAreaId === area.id && (
                    <div className="flex items-center gap-2 border-t border-white/[0.08] bg-violet-500/5 px-5 py-2.5">
                      <span className="text-[11px] font-semibold uppercase text-violet-400">New Project:</span>
                      <input
                        autoFocus
                        value={newProjectTitle}
                        onChange={(e) => setNewProjectTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCreateProjectInline(area.id);
                          if (e.key === 'Escape') setCreatingProjectAreaId(null);
                        }}
                        placeholder="Project name and press Enter..."
                        className={cn(inputClass, 'h-8 text-[12px] flex-1 bg-surface')}
                      />
                      <Button variant="primary" onClick={() => handleCreateProjectInline(area.id)} className="h-8 py-0 px-3 text-[12px]">
                        Save
                      </Button>
                      <Button onClick={() => setCreatingProjectAreaId(null)} className="h-8 py-0 px-2 text-[12px]">
                        Cancel
                      </Button>
                    </div>
                  )}

                  {areaProjects.map(({ project, mains }) => (
                    <div key={project.id} className="border-t border-white/[0.08]">
                      {/* PROJECT HEADER ROW */}
                      <div className="group flex items-center justify-between bg-black/40 border-b border-white/[0.06] px-5 py-2">
                        {editingProjectId === project.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              autoFocus
                              value={editProjectName}
                              onChange={(e) => setEditProjectName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveProjectRename(project.id);
                                if (e.key === 'Escape') setEditingProjectId(null);
                              }}
                              className={cn(inputClass, 'h-7 py-0 px-2 text-[12px] font-medium w-44 bg-surface')}
                            />
                            <button onClick={() => handleSaveProjectRename(project.id)} className="text-violet-400 p-1">
                              <CheckIcon size={13} />
                            </button>
                            <button onClick={() => setEditingProjectId(null)} className="text-slate-400 p-1">
                              <XIcon size={13} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[12px] font-medium text-slate-300">{project.name}</span>
                        )}

                        {/* PROJECT CONTEXTUAL ACTIONS */}
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditingProjectId(project.id);
                              setEditProjectName(project.name);
                            }}
                            className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
                            title="Edit Project Name">
                            <PencilIcon size={11} /> Edit
                          </button>
                          <button
                            onClick={() => {
                              setCreatingMainTaskProjectId(project.id);
                              setNewMainTaskTitle('');
                            }}
                            className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-violet-300 hover:bg-white/[0.06] transition-colors"
                            title="Add Main Task">
                            <PlusIcon size={11} /> Main Task
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete "${project.name}" and all its main tasks?`)) {
                                dispatch({ type: 'DELETE_PROJECT', id: project.id });
                              }
                            }}
                            className="flex items-center gap-1 text-[11px] text-rose-400/80 hover:text-rose-300 transition-colors"
                            title="Delete Project">
                            <Trash2Icon size={11} /> Delete
                          </button>
                        </div>
                      </div>

                      {/* INLINE NEW MAIN TASK FORM */}
                      {creatingMainTaskProjectId === project.id && (
                        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-indigo-500/5 px-5 py-2">
                          <span className="text-[11px] font-semibold uppercase text-indigo-300">New Main Task:</span>
                          <input
                            autoFocus
                            value={newMainTaskTitle}
                            onChange={(e) => setNewMainTaskTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCreateMainTaskInline(project.id);
                              if (e.key === 'Escape') setCreatingMainTaskProjectId(null);
                            }}
                            placeholder="Main task name and press Enter..."
                            className={cn(inputClass, 'h-7 text-[12px] flex-1 bg-surface')}
                          />
                          <Button variant="primary" onClick={() => handleCreateMainTaskInline(project.id)} className="h-7 py-0 px-2.5 text-[11px]">
                            Save
                          </Button>
                          <Button onClick={() => setCreatingMainTaskProjectId(null)} className="h-7 py-0 px-2 text-[11px]">
                            Cancel
                          </Button>
                        </div>
                      )}

                      {mains.map(({ main, tasks }) => (
                        <div key={main.id}>
                          {/* MAIN TASK HEADER ROW */}
                          <div className="group flex items-center justify-between px-5 pb-1 pt-3">
                            {editingMainTaskId === main.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  autoFocus
                                  value={editMainTaskName}
                                  onChange={(e) => setEditMainTaskName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveMainTaskRename(main.id);
                                    if (e.key === 'Escape') setEditingMainTaskId(null);
                                  }}
                                  className={cn(inputClass, 'h-6 py-0 px-2 text-[11px] font-medium w-40 bg-surface')}
                                />
                                <button onClick={() => handleSaveMainTaskRename(main.id)} className="text-violet-400 p-0.5">
                                  <CheckIcon size={12} />
                                </button>
                                <button onClick={() => setEditingMainTaskId(null)} className="text-slate-400 p-0.5">
                                  <XIcon size={12} />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-violet-400/80">
                                {main.name}
                              </span>
                            )}

                            {/* MAIN TASK CONTEXTUAL ACTIONS */}
                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                onClick={() => {
                                  setEditingMainTaskId(main.id);
                                  setEditMainTaskName(main.name);
                                }}
                                className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-200 transition-colors">
                                <PencilIcon size={10} /> Edit
                              </button>
                              <button
                                onClick={() => {
                                  setCreatingSubtaskMainId(main.id);
                                  setNewSubtaskTitle('');
                                }}
                                className="flex items-center gap-1 rounded bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[10px] font-medium text-violet-300 hover:bg-violet-500/20 transition-colors">
                                <PlusIcon size={10} /> Add Sub-task
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Are you sure you want to delete "${main.name}" and all its subtasks?`)) {
                                    dispatch({ type: 'DELETE_MAIN_TASK', id: main.id });
                                  }
                                }}
                                className="flex items-center gap-1 text-[10px] text-rose-400/80 hover:text-rose-300 transition-colors"
                                title="Delete Main Task">
                                <Trash2Icon size={10} /> Delete
                              </button>
                            </div>
                          </div>

                          <ul className="px-2 pb-2 space-y-1">
                            {tasks.map((t) => (
                              <TableRow
                                key={t.id}
                                task={t}
                                onOpen={() => setOpenTaskId(t.id)}
                                onQuickEdit={() => setQuickEditTaskId(t.id)}
                              />
                            ))}

                            {/* INLINE SUB-TASK CREATION ROW */}
                            {creatingSubtaskMainId === main.id && (
                              <li className="px-1 py-1">
                                <div className="flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 p-2 shadow-card">
                                  <PlusIcon size={14} className="text-violet-400 shrink-0" />
                                  <input
                                    autoFocus
                                    value={newSubtaskTitle}
                                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleCreateSubtaskInline(main.id);
                                      }
                                      if (e.key === 'Escape') {
                                        setCreatingSubtaskMainId(null);
                                      }
                                    }}
                                    placeholder="Type sub-task title and press Enter to save..."
                                    className="flex-1 bg-transparent text-[13px] text-slate-100 placeholder:text-slate-400 focus:outline-none"
                                  />
                                  <Button
                                    variant="primary"
                                    onClick={() => handleCreateSubtaskInline(main.id)}
                                    disabled={!newSubtaskTitle.trim()}
                                    className="h-7 py-0 px-3 text-[11px] bg-gradient-to-r from-violet-600 to-indigo-600">
                                    Add
                                  </Button>
                                  <Button
                                    onClick={() => setCreatingSubtaskMainId(null)}
                                    className="h-7 py-0 px-2 text-[11px] bg-white/[0.05]">
                                    Done
                                  </Button>
                                </div>
                              </li>
                            )}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ))}
                </>
              )}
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
                          <div className="flex items-start justify-between gap-2">
                            <button onClick={() => setOpenTaskId(t.id)} className="w-full text-left">
                              <p className="text-[13px] leading-snug text-slate-100">{t.title}</p>
                              <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                                <AreaDot color={meta.areaColor} />
                                {meta.project}
                              </p>
                            </button>
                            <button
                              onClick={() => setQuickEditTaskId(t.id)}
                              className="text-slate-400 opacity-0 transition-opacity hover:text-slate-200 group-hover:opacity-100 p-0.5"
                              title="Quick Edit">
                              <PencilIcon size={12} />
                            </button>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <PriorityTag priority={t.priority} />
                            <Chip>{fmtDuration(t.estimateMin)}</Chip>
                            {t.plannedToday && (
                              <Chip className="bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                Today
                              </Chip>
                            )}
                          </div>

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
      {quickEditTask && (
        <CompactTaskEdit
          task={quickEditTask}
          onClose={() => setQuickEditTaskId(null)}
          onOpenFullDrawer={() => {
            const id = quickEditTask.id;
            setQuickEditTaskId(null);
            setOpenTaskId(id);
          }}
        />
      )}
      {newArea && <NewAreaDialog onClose={() => setNewArea(false)} />}
      {newTask && <NewTaskDialog onClose={() => setNewTask(false)} />}
      {newProject && <NewProjectDialog onClose={() => setNewProject(false)} />}
      {importJsonOpen && <JsonImportModal onClose={() => setImportJsonOpen(false)} />}
    </div>
  );
}

function TableRow({
  task,
  onOpen,
  onQuickEdit
}: {
  task: Subtask;
  onOpen: () => void;
  onQuickEdit: () => void;
}) {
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

        {/* Quick Edit Icon */}
        <button
          onClick={onQuickEdit}
          className="text-slate-400 opacity-0 transition-opacity hover:text-slate-200 group-hover:opacity-100 p-1 shrink-0"
          title="Quick Edit Task">
          <PencilIcon size={13} />
        </button>

        {/* Delete Subtask Icon */}
        <button
          onClick={() => {
            if (window.confirm(`Delete "${task.title}"?`)) {
              dispatch({ type: 'DELETE_SUBTASK', id: task.id });
            }
          }}
          className="text-slate-500 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100 p-1 shrink-0"
          title="Delete Subtask">
          <Trash2Icon size={13} />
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