import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarIcon, XIcon, ZapIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Energy, Priority, Subtask } from '../types';
import { Button, cn, Field, inputClass, Kbd, Select } from './ui';
import { fmtDuration } from '../lib/time';

function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer
}: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-3 sm:px-4 py-4 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}>
      <div
        className="w-full max-w-[520px] max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-start justify-between border-b border-white/[0.08] px-5 sm:px-6 py-4 shrink-0">
          <div>
            <h2 className="text-[15px] font-medium text-slate-100">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-slate-400">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={15} />
          </button>
        </header>
        <div className="space-y-4 px-5 sm:px-6 py-5 overflow-y-auto flex-1">{children}</div>
        <footer className="flex justify-end gap-2 border-t border-white/[0.08] px-5 sm:px-6 py-4 shrink-0">{footer}</footer>
      </div>
    </div>
  );
}

export function NewTaskDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { areas, projects, mainTasks, dispatch, subtasks } = useStore();

  const [areaId, setAreaId] = useState(areas[0]?.id ?? '');
  const [newAreaName, setNewAreaName] = useState('');
  const [isCreatingArea, setIsCreatingArea] = useState(false);

  const areaProjects = projects.filter((p) => p.areaId === areaId);
  const [projectId, setProjectId] = useState(areaProjects[0]?.id ?? '');
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  const projectMains = mainTasks.filter((m) => m.projectId === projectId);
  const [mainTaskId, setMainTaskId] = useState(projectMains[0]?.id ?? '');
  const [newMainTaskName, setNewMainTaskName] = useState('');
  const [isCreatingMainTask, setIsCreatingMainTask] = useState(false);

  const [title, setTitle] = useState('');
  const [estimateMin, setEstimateMin] = useState(30);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [status, setStatus] = useState<'Not Started' | 'In Progress' | 'Paused' | 'Completed'>('Not Started');
  const [energy, setEnergy] = useState<Energy>('Medium');
  const [context, setContext] = useState('Deep Work');
  const [deadline, setDeadline] = useState<string>('');
  const [description, setDescription] = useState('');
  const [nextAction, setNextAction] = useState('');

  const currentArea = areas.find((a) => a.id === areaId);
  const currentProject = projects.find((p) => p.id === projectId);
  const currentMain = mainTasks.find((m) => m.id === mainTaskId);

  const handleCreateTask = async (plannedToday: boolean, startImmediately: boolean = false) => {
    if (!title.trim()) return;

    let targetAreaId = areaId;
    if (isCreatingArea && newAreaName.trim()) {
      targetAreaId = `a-${Date.now()}`;
      await dispatch({
        type: 'ADD_AREA',
        area: { id: targetAreaId, name: newAreaName.trim(), color: '#8B5CF6' }
      });
    }

    let targetProjectId = projectId;
    if ((isCreatingProject || isCreatingArea) && newProjectName.trim()) {
      targetProjectId = `p-${Date.now()}`;
      await dispatch({
        type: 'ADD_PROJECT',
        project: { id: targetProjectId, areaId: targetAreaId, name: newProjectName.trim() },
        mainTask: { id: `m-${Date.now()}`, projectId: targetProjectId, name: newMainTaskName.trim() || 'General' }
      });
    }

    let targetMainTaskId = mainTaskId;
    if (isCreatingMainTask && newMainTaskName.trim() && !isCreatingProject && !isCreatingArea) {
      targetMainTaskId = `m-${Date.now()}`;
      await dispatch({
        type: 'ADD_MAIN_TASK',
        mainTask: { id: targetMainTaskId, projectId: targetProjectId, name: newMainTaskName.trim() }
      });
    }

    const subtaskId = `s-${Date.now()}`;
    const subtask: Subtask = {
      id: subtaskId,
      mainTaskId: targetMainTaskId || mainTaskId || `m-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      estimateMin,
      priority,
      status,
      tags: [],
      deadline: deadline || null,
      energy,
      context,
      nextAction: nextAction.trim(),
      checklist: [],
      plannedToday: plannedToday || startImmediately,
      order: subtasks.length + 1,
      workedMs: 0
    };

    await dispatch({ type: 'ADD_SUBTASK', subtask });

    if (startImmediately) {
      dispatch({ type: 'START', id: subtaskId });
      onClose();
      navigate('/work');
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-3 sm:px-4 py-4 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true">
      <div
        className="w-full max-w-[560px] max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0E0F17]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        
        {/* Header with Breadcrumb & Close button */}
        <header className="border-b border-white/[0.08] px-5 sm:px-6 pt-5 pb-4 shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[12px] text-slate-400">
              <span
                className="h-2 w-2 rounded-full shadow-[0_0_8px_currentColor]"
                style={{ backgroundColor: currentArea?.color || '#8B5CF6', color: currentArea?.color || '#8B5CF6' }}
              />
              <span className="truncate">
                {isCreatingArea ? newAreaName || 'New Area' : currentArea?.name || 'Area'} ·{' '}
                {isCreatingProject ? newProjectName || 'New Project' : currentProject?.name || 'Project'} ·{' '}
                {isCreatingMainTask ? newMainTaskName || 'New Main Task' : currentMain?.name || 'Main Task'}
              </span>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
              <XIcon size={15} />
            </button>
          </div>

          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sub task title..."
            className="mt-3 w-full bg-transparent text-[22px] font-semibold text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </header>

        {/* Content Body Grid */}
        <div className="space-y-4 px-5 sm:px-6 py-5 overflow-y-auto flex-1">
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
                    onClick={() => setIsCreatingArea(false)}
                    className="px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={areaId}
                  onChange={(e) => {
                    if (e.target.value === '__new_area__') {
                      setIsCreatingArea(true);
                    } else {
                      setAreaId(e.target.value);
                      const p = projects.find((x) => x.areaId === e.target.value);
                      setProjectId(p?.id ?? '');
                      setMainTaskId(mainTasks.find((m) => m.projectId === p?.id)?.id ?? '');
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
                    onClick={() => setIsCreatingProject(false)}
                    className="px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={projectId}
                  onChange={(e) => {
                    if (e.target.value === '__new_project__') {
                      setIsCreatingProject(true);
                    } else {
                      setProjectId(e.target.value);
                      setMainTaskId(mainTasks.find((m) => m.projectId === e.target.value)?.id ?? '');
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
                    onClick={() => setIsCreatingMainTask(false)}
                    className="px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200">
                    Cancel
                  </button>
                </div>
              ) : (
                <Select
                  value={mainTaskId}
                  onChange={(e) => {
                    if (e.target.value === '__new_main__') {
                      setIsCreatingMainTask(true);
                    } else {
                      setMainTaskId(e.target.value);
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
              <Select value={estimateMin} onChange={(e) => setEstimateMin(Number(e.target.value))}>
                {[10, 15, 20, 30, 45, 60, 75, 90, 120, 180].map((m) => (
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
              <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </Select>
            </Field>

            <Field label="STATUS">
              <Select value={status} onChange={(e) => setStatus(e.target.value as any)}>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Paused">Paused</option>
                <option value="Completed">Completed</option>
              </Select>
            </Field>
          </div>

          {/* Row 4: Energy Level & Context */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="ENERGY LEVEL">
              <Select value={energy} onChange={(e) => setEnergy(e.target.value as Energy)}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </Select>
            </Field>

            <Field label="CONTEXT">
              <Select value={context} onChange={(e) => setContext(e.target.value)}>
                <option value="Deep Work">Deep Work</option>
                <option value="Shallow Work">Shallow Work</option>
                <option value="Calls">Calls</option>
                <option value="Admin">Admin</option>
                <option value="Errands">Errands</option>
              </Select>
            </Field>
          </div>

          {/* Row 5: Deadline */}
          <Field label="DEADLINE">
            <div className="relative">
              <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
              <input
                type="date"
                value={deadline}
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                onChange={(e) => setDeadline(e.target.value)}
                className={cn(inputClass, 'pl-9 [color-scheme:dark] cursor-pointer relative z-0')}
              />
            </div>
          </Field>

          {/* Row 6: Description */}
          <Field label="DESCRIPTION">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="What does done look like?"
              className={cn(inputClass, 'resize-none leading-relaxed')}
            />
          </Field>

          {/* Row 7: Next Action */}
          <Field label="NEXT ACTION">
            <input
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="Open the file and..."
              className={inputClass}
            />
          </Field>
        </div>

        {/* Footer Actions */}
        <footer className="flex items-center gap-3 border-t border-white/[0.08] px-5 sm:px-6 py-4 shrink-0 bg-black/20">
          <Button
            className="flex-1 py-2.5 font-medium text-[13px] bg-white/[0.05] border border-white/10 hover:bg-white/[0.08]"
            onClick={() => handleCreateTask(true, false)}
            disabled={!title.trim()}>
            Add to today
          </Button>

          <Button
            variant="primary"
            className="flex-1 py-2.5 font-medium text-[13px] bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-[0_0_15px_rgba(139,92,246,0.35)]"
            onClick={() => handleCreateTask(true, true)}
            disabled={!title.trim()}>
            <span className="flex items-center justify-center gap-1.5">
              ▶ Start now
            </span>
          </Button>
        </footer>
      </div>
    </div>
  );
}

export function NewProjectDialog({ onClose }: { onClose: () => void }) {
  const { areas, dispatch } = useStore();
  const [areaId, setAreaId] = useState(areas[0].id);
  const [name, setName] = useState('');
  const [mainTask, setMainTask] = useState('');

  const create = () => {
    if (!name.trim()) return;
    const projectId = `p-${Date.now()}`;
    dispatch({
      type: 'ADD_PROJECT',
      project: { id: projectId, areaId, name: name.trim() },
      mainTask: { id: `m-${Date.now()}`, projectId, name: mainTask.trim() || 'General' }
    });
    onClose();
  };

  return (
    <Modal
      title="New project"
      subtitle="Projects live inside an area and hold main tasks."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={create} disabled={!name.trim()}>
            Create project
          </Button>
        </>
      }>
      <Field label="Area">
        <Select value={areaId} onChange={(e) => setAreaId(e.target.value)}>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Project name">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Boutique Website"
          className={inputClass}
        />
      </Field>
      <Field label="First main task" hint="You can add more later.">
        <input
          value={mainTask}
          onChange={(e) => setMainTask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          placeholder="Homepage"
          className={inputClass}
        />
      </Field>
    </Modal>
  );
}

const COLOR_PRESETS = [
  { name: 'Indigo', hex: '#8B5CF6' },
  { name: 'Blue', hex: '#38BDF8' },
  { name: 'Amber', hex: '#FBBF24' },
  { name: 'Emerald', hex: '#34D399' },
  { name: 'Rose', hex: '#F87171' },
  { name: 'Purple', hex: '#C4B5FD' },
  { name: 'Teal', hex: '#2DD4BF' },
  { name: 'Slate', hex: '#94A3B8' }
];

export function NewAreaDialog({ onClose }: { onClose: () => void }) {
  const { dispatch } = useStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#8B5CF6');

  const create = () => {
    if (!name.trim()) return;
    dispatch({
      type: 'ADD_AREA',
      area: {
        id: `a-${Date.now()}`,
        name: name.trim(),
        color
      }
    });
    onClose();
  };

  return (
    <Modal
      title="New Area"
      subtitle="Areas organize projects and tasks into top-level life or work domains."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={create} disabled={!name.trim()}>
            Create Area
          </Button>
        </>
      }>
      <Field label="Area Name">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          placeholder="e.g. Health & Fitness, Finance, Career"
          className={inputClass}
        />
      </Field>
      <Field label="Theme Color">
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {COLOR_PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              onClick={() => setColor(p.hex)}
              className={cn(
                'h-7 w-7 rounded-full transition-all',
                color === p.hex ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-[#121422] scale-110 shadow-[0_0_10px_currentColor]' : 'hover:scale-105 opacity-80 hover:opacity-100'
              )}
              style={{ backgroundColor: p.hex }}
              title={p.name}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
            title="Custom Color"
          />
        </div>
      </Field>
    </Modal>
  );
}

export function QuickCapture({
  value,
  onChange,
  onSubmit,
  className
}: { value: string; onChange: (v: string) => void; onSubmit: () => void; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-surface/90 backdrop-blur-xl px-4 shadow-card hover:border-violet-500/30 focus-within:border-violet-500/50 focus-within:shadow-[0_0_15px_rgba(139,92,246,0.15)] transition-all duration-200', className)}>
      <ZapIcon size={14} className="shrink-0 text-violet-400/80" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
        placeholder="Quick capture — type a task and press Enter…"
        className="h-11 flex-1 bg-transparent text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
      />
      <Kbd>↵</Kbd>
    </div>
  );
}