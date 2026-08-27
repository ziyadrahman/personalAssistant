import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarIcon, CheckIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Energy, Priority, Status, Subtask } from '../types';
import { Button, cn, Field, inputClass, Select } from './ui';
import { fmtDuration } from '../lib/time';

const priorities: Priority[] = ['Critical', 'High', 'Medium', 'Low'];
const statuses: Status[] = ['Not Started', 'In Progress', 'Paused', 'Completed'];
const energies: Energy[] = ['High', 'Medium', 'Low'];
const contexts = ['Deep Work', 'Shallow Work', 'Calls', 'Admin', 'Errands'];

export function TaskDrawer({ task, onClose }: { task: Subtask; onClose: () => void }) {
  const navigate = useNavigate();
  const { describe, dispatch, areas, projects, mainTasks } = useStore();
  const meta = describe(task);
  const [tagDraft, setTagDraft] = useState('');
  const [checkDraft, setCheckDraft] = useState('');

  const [newAreaName, setNewAreaName] = useState('');
  const [isCreatingArea, setIsCreatingArea] = useState(false);

  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  const [newMainTaskName, setNewMainTaskName] = useState('');
  const [isCreatingMainTask, setIsCreatingMainTask] = useState(false);

  const patch = (p: Partial<Subtask>) => dispatch({ type: 'UPDATE_SUBTASK', id: task.id, patch: p });

  const areaProjects = projects.filter((p) => p.areaId === meta.areaId);
  const projectMains = mainTasks.filter((m) => m.projectId === meta.projectId);

  const handleCreateArea = () => {
    if (!newAreaName.trim()) return;
    const newAreaId = `a-${Date.now()}`;
    const newProjId = `p-${Date.now()}`;
    const newMainId = `m-${Date.now()}`;
    dispatch({
      type: 'ADD_AREA',
      area: { id: newAreaId, name: newAreaName.trim(), color: '#8B5CF6' }
    });
    dispatch({
      type: 'ADD_PROJECT',
      project: { id: newProjId, areaId: newAreaId, name: 'General' },
      mainTask: { id: newMainId, projectId: newProjId, name: 'General' }
    });
    patch({ mainTaskId: newMainId });
    setNewAreaName('');
    setIsCreatingArea(false);
  };

  const handleCreateProject = () => {
    if (!newProjectName.trim()) return;
    const newProjId = `p-${Date.now()}`;
    const newMainId = `m-${Date.now()}`;
    dispatch({
      type: 'ADD_PROJECT',
      project: { id: newProjId, areaId: meta.areaId, name: newProjectName.trim() },
      mainTask: { id: newMainId, projectId: newProjId, name: 'General' }
    });
    patch({ mainTaskId: newMainId });
    setNewProjectName('');
    setIsCreatingProject(false);
  };

  const handleCreateMainTask = () => {
    if (!newMainTaskName.trim()) return;
    const newMainId = `m-${Date.now()}`;
    dispatch({
      type: 'ADD_MAIN_TASK',
      mainTask: { id: newMainId, projectId: meta.projectId, name: newMainTaskName.trim() }
    });
    patch({ mainTaskId: newMainId });
    setNewMainTaskName('');
    setIsCreatingMainTask(false);
  };

  const handleSelectArea = (targetAreaId: string) => {
    const targetProject = projects.find((p) => p.areaId === targetAreaId);
    const targetMain = targetProject ? mainTasks.find((m) => m.projectId === targetProject.id) : null;

    if (!targetProject || !targetMain) {
      const newProjId = `p-${Date.now()}`;
      const newMainId = `m-${Date.now()}`;
      dispatch({
        type: 'ADD_PROJECT',
        project: { id: newProjId, areaId: targetAreaId, name: targetProject?.name || 'General' },
        mainTask: { id: newMainId, projectId: newProjId, name: 'General' }
      });
      patch({ mainTaskId: newMainId });
    } else {
      patch({ mainTaskId: targetMain.id });
    }
  };

  const handleSelectProject = (targetProjId: string) => {
    const targetMain = mainTasks.find((m) => m.projectId === targetProjId);
    if (!targetMain) {
      const newMainId = `m-${Date.now()}`;
      dispatch({
        type: 'ADD_MAIN_TASK',
        mainTask: { id: newMainId, projectId: targetProjId, name: 'General' }
      });
      patch({ mainTaskId: newMainId });
    } else {
      patch({ mainTaskId: targetMain.id });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={task.title}>
      <motion.aside
        initial={{ x: 32, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-full w-full sm:w-[480px] flex-col border-l border-white/12 bg-[#0E0F17]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5 shrink-0">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[12px] text-slate-400">
              <span
                className="h-2 w-2 rounded-full shadow-[0_0_8px_currentColor]"
                style={{ backgroundColor: meta.areaColor || '#8B5CF6', color: meta.areaColor || '#8B5CF6' }}
              />
              <span className="truncate">
                {meta.area} · {meta.project} · {meta.mainTask}
              </span>
            </p>
            <textarea
              value={task.title}
              onChange={(e) => patch({ title: e.target.value })}
              rows={1}
              placeholder="Sub task title..."
              className="mt-2 w-full resize-none bg-transparent text-[20px] font-semibold text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={15} />
          </button>
        </header>

        {/* Content Body Grid */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Row 1: Area & Project */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="AREA">
              {isCreatingArea ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={newAreaName}
                    onChange={(e) => setNewAreaName(e.target.value)}
                    placeholder="Area Name..."
                    className={inputClass}
                  />
                  <button
                    onClick={handleCreateArea}
                    className="px-2 py-1 text-[11px] font-medium text-violet-400 hover:text-violet-300">
                    Save
                  </button>
                  <button
                    onClick={() => setIsCreatingArea(false)}
                    className="px-1.5 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={meta.areaId}
                  onChange={(e) => {
                    if (e.target.value === '__new_area__') {
                      setIsCreatingArea(true);
                    } else {
                      handleSelectArea(e.target.value);
                    }
                  }}>
                  {areas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                  <option value="__new_area__">+ Create new Area...</option>
                </Select>
              )}
            </Field>

            <Field label="PROJECT">
              {isCreatingProject ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="Project Name..."
                    className={inputClass}
                  />
                  <button
                    onClick={handleCreateProject}
                    className="px-2 py-1 text-[11px] font-medium text-violet-400 hover:text-violet-300">
                    Save
                  </button>
                  <button
                    onClick={() => setIsCreatingProject(false)}
                    className="px-1.5 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={meta.projectId}
                  onChange={(e) => {
                    if (e.target.value === '__new_project__') {
                      setIsCreatingProject(true);
                    } else {
                      handleSelectProject(e.target.value);
                    }
                  }}>
                  {areaProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                  <option value="__new_project__">+ Create new Project...</option>
                </Select>
              )}
            </Field>
          </div>

          {/* Row 2: Main Task & Estimated Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="MAIN TASK">
              {isCreatingMainTask ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={newMainTaskName}
                    onChange={(e) => setNewMainTaskName(e.target.value)}
                    placeholder="Main Task Name..."
                    className={inputClass}
                  />
                  <button
                    onClick={handleCreateMainTask}
                    className="px-2 py-1 text-[11px] font-medium text-violet-400 hover:text-violet-300">
                    Save
                  </button>
                  <button
                    onClick={() => setIsCreatingMainTask(false)}
                    className="px-1.5 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={task.mainTaskId}
                  onChange={(e) => {
                    if (e.target.value === '__new_main__') {
                      setIsCreatingMainTask(true);
                    } else {
                      patch({ mainTaskId: e.target.value });
                    }
                  }}>
                  {projectMains.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                  <option value="__new_main__">+ Create new Main Task...</option>
                </Select>
              )}
            </Field>

            <Field label="ESTIMATED DURATION">
              <Select
                value={task.estimateMin}
                onChange={(e) => patch({ estimateMin: Number(e.target.value) })}>
                {[10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120, 150, 180].map((m) => (
                  <option key={m} value={m}>
                    {fmtDuration(m)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Row 3: Priority & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="PRIORITY">
              <Select
                value={task.priority}
                onChange={(e) => patch({ priority: e.target.value as Priority })}>
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>

            <Field label="STATUS">
              <Select value={task.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Row 4: Energy Level & Context */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="ENERGY LEVEL">
              <Select value={task.energy} onChange={(e) => patch({ energy: e.target.value as Energy })}>
                {energies.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>

            <Field label="CONTEXT">
              <Select value={task.context} onChange={(e) => patch({ context: e.target.value })}>
                {contexts.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Row 5: Deadline */}
          <Field label="DEADLINE">
            <div className="relative">
              <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
              <input
                type="date"
                value={task.deadline ?? ''}
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                onChange={(e) => patch({ deadline: e.target.value || null })}
                className={cn(inputClass, 'pl-9 [color-scheme:dark] cursor-pointer relative z-0')}
              />
            </div>
          </Field>

          {/* Row 6: Description */}
          <Field label="DESCRIPTION">
            <textarea
              value={task.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={3}
              placeholder="What does done look like?"
              className={cn(inputClass, 'resize-none leading-relaxed')}
            />
          </Field>

          {/* Row 7: Next Action */}
          <Field label="NEXT ACTION" hint="The single physical thing that starts this task.">
            <input
              value={task.nextAction}
              onChange={(e) => patch({ nextAction: e.target.value })}
              placeholder="Open the file and…"
              className={inputClass}
            />
          </Field>

          {/* Tags */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-slate-400">TAGS</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {task.tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] border border-white/[0.08] py-0.5 pl-1.5 pr-1 text-[11px] text-slate-300">
                  {t}
                  <button
                    onClick={() => patch({ tags: task.tags.filter((x) => x !== t) })}
                    aria-label={`Remove ${t}`}
                    className="text-slate-400 hover:text-slate-200">
                    <XIcon size={11} />
                  </button>
                </span>
              ))}
              <input
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && tagDraft.trim()) {
                    patch({ tags: [...task.tags, tagDraft.trim()] });
                    setTagDraft('');
                  }
                }}
                placeholder="Add tag…"
                className="h-6 w-24 bg-transparent text-[12px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Checklist */}
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.07em] text-slate-400">
              CHECKLIST
            </p>
            <ul className="space-y-0.5">
              {task.checklist.map((c) => (
                <li key={c.id} className="group flex items-center gap-2.5">
                  <button
                    onClick={() => dispatch({ type: 'TOGGLE_CHECK', id: task.id, itemId: c.id })}
                    className={cn(
                      'flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded border transition-all duration-150',
                      c.done ? 'border-violet-500 bg-violet-600 text-white shadow-[0_0_8px_rgba(139,92,246,0.4)]' : 'border-white/20 bg-black/40 hover:border-white/40'
                    )}
                    aria-label={c.text}>
                    {c.done && <CheckIcon size={10} strokeWidth={3} />}
                  </button>
                  <span
                    className={cn('flex-1 py-1 text-[13px]', c.done ? 'text-slate-500 line-through' : 'text-slate-200')}>
                    {c.text}
                  </span>
                  <button
                    onClick={() => patch({ checklist: task.checklist.filter((x) => x.id !== c.id) })}
                    aria-label="Remove checklist item"
                    className="text-slate-500 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100">
                    <Trash2Icon size={12} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-1.5 flex items-center gap-2.5">
              <PlusIcon size={13} className="text-violet-400/80" />
              <input
                value={checkDraft}
                onChange={(e) => setCheckDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && checkDraft.trim()) {
                    patch({
                      checklist: [
                        ...task.checklist,
                        { id: `c-${Date.now()}`, text: checkDraft.trim(), done: false }
                      ]
                    });
                    setCheckDraft('');
                  }
                }}
                placeholder="Add a step…"
                className="flex-1 bg-transparent py-1 text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="flex items-center gap-3 border-t border-white/[0.08] px-6 py-4 shrink-0 bg-black/20">
          <Button
            className="py-2.5 px-3 font-medium text-[13px] text-rose-300 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20"
            onClick={() => {
              if (window.confirm(`Delete "${task.title}"?`)) {
                dispatch({ type: 'DELETE_SUBTASK', id: task.id });
                onClose();
              }
            }}
            title="Delete task">
            <Trash2Icon size={14} />
          </Button>
          <Button
            className="flex-1 py-2.5 font-medium text-[13px] bg-white/[0.05] border border-white/10 hover:bg-white/[0.08]"
            onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: task.id })}>
            {task.plannedToday ? 'Remove from today' : 'Add to today'}
          </Button>
          <Button
            variant="primary"
            className="flex-1 py-2.5 font-medium text-[13px] bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-[0_0_15px_rgba(139,92,246,0.35)]"
            onClick={() => {
              dispatch({ type: 'START', id: task.id });
              onClose();
              navigate('/work');
            }}>
            ▶ Start now
          </Button>
        </footer>
      </motion.aside>
    </div>
  );
}