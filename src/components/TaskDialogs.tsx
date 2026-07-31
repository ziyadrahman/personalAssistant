import React, { useState } from 'react';
import { XIcon, ZapIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Priority, Subtask } from '../types';
import { Button, cn, Field, inputClass, Kbd, Select } from './ui';
import { fmtDuration } from '../lib/time';

function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer






}: {title: string;subtitle?: string;onClose: () => void;children: React.ReactNode;footer: React.ReactNode;}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/20 px-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}>
      
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-2xl bg-surface shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        
        <header className="flex items-start justify-between border-b border-line px-6 py-4">
          <div>
            <h2 className="text-[15px] font-medium text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12px] text-ink-muted">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-black/[0.05]">
            
            <XIcon size={15} />
          </button>
        </header>
        <div className="space-y-4 px-6 py-5">{children}</div>
        <footer className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</footer>
      </div>
    </div>);

}

export function NewTaskDialog({ onClose }: {onClose: () => void;}) {
  const { areas, projects, mainTasks, dispatch, subtasks } = useStore();
  const [areaId, setAreaId] = useState(areas[0].id);
  const areaProjects = projects.filter((p) => p.areaId === areaId);
  const [projectId, setProjectId] = useState(areaProjects[0]?.id ?? '');
  const projectMains = mainTasks.filter((m) => m.projectId === projectId);
  const [mainTaskId, setMainTaskId] = useState(projectMains[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [estimateMin, setEstimateMin] = useState(45);
  const [priority, setPriority] = useState<Priority>('Medium');
  const [planned, setPlanned] = useState(false);

  const create = () => {
    if (!title.trim() || !mainTaskId) return;
    const subtask: Subtask = {
      id: `s-${Date.now()}`,
      mainTaskId,
      title: title.trim(),
      description: '',
      estimateMin,
      priority,
      status: 'Not Started',
      tags: [],
      deadline: null,
      energy: 'Medium',
      context: 'Deep Work',
      nextAction: nextAction.trim(),
      checklist: [],
      plannedToday: planned,
      order: subtasks.length + 1,
      workedMs: 0
    };
    dispatch({ type: 'ADD_SUBTASK', subtask });
    onClose();
  };

  return (
    <Modal
      title="New task"
      subtitle="Area → Project → Main Task → Sub Task"
      onClose={onClose}
      footer={
      <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={create} disabled={!title.trim()}>
            Create task
          </Button>
        </>
      }>
      
      <Field label="Sub task">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          placeholder="Design Hero Section"
          className={inputClass} />
        
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Area">
          <Select
            value={areaId}
            onChange={(e) => {
              setAreaId(e.target.value);
              const p = projects.find((x) => x.areaId === e.target.value);
              setProjectId(p?.id ?? '');
              setMainTaskId(mainTasks.find((m) => m.projectId === p?.id)?.id ?? '');
            }}>
            
            {areas.map((a) =>
            <option key={a.id} value={a.id}>
                {a.name}
              </option>
            )}
          </Select>
        </Field>
        <Field label="Project">
          <Select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setMainTaskId(mainTasks.find((m) => m.projectId === e.target.value)?.id ?? '');
            }}>
            
            {areaProjects.map((p) =>
            <option key={p.id} value={p.id}>
                {p.name}
              </option>
            )}
          </Select>
        </Field>
        <Field label="Main task">
          <Select value={mainTaskId} onChange={(e) => setMainTaskId(e.target.value)}>
            {projectMains.map((m) =>
            <option key={m.id} value={m.id}>
                {m.name}
              </option>
            )}
          </Select>
        </Field>
      </div>
      <Field label="Next action">
        <input
          value={nextAction}
          onChange={(e) => setNextAction(e.target.value)}
          placeholder="The first physical step…"
          className={inputClass} />
        
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Estimated duration">
          <Select value={estimateMin} onChange={(e) => setEstimateMin(Number(e.target.value))}>
            {[10, 15, 20, 30, 45, 60, 75, 90, 120, 180].map((m) =>
            <option key={m} value={m}>
                {fmtDuration(m)}
              </option>
            )}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {(['Critical', 'High', 'Medium', 'Low'] as Priority[]).map((p) =>
            <option key={p}>{p}</option>
            )}
          </Select>
        </Field>
      </div>
      <label className="flex items-center gap-2.5 text-[13px] text-ink-soft">
        <input
          type="checkbox"
          checked={planned}
          onChange={(e) => setPlanned(e.target.checked)}
          className="h-4 w-4 rounded border-lineStrong text-ink focus:ring-accent-line" />
        
        Add to today's plan
      </label>
    </Modal>);

}

export function NewProjectDialog({ onClose }: {onClose: () => void;}) {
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
          {areas.map((a) =>
          <option key={a.id} value={a.id}>
              {a.name}
            </option>
          )}
        </Select>
      </Field>
      <Field label="Project name">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Boutique Website"
          className={inputClass} />
        
      </Field>
      <Field label="First main task" hint="You can add more later.">
        <input
          value={mainTask}
          onChange={(e) => setMainTask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          placeholder="Homepage"
          className={inputClass} />
        
      </Field>
    </Modal>);

}

export function QuickCapture({
  value,
  onChange,
  onSubmit,
  className





}: {value: string;onChange: (v: string) => void;onSubmit: () => void;className?: string;}) {
  return (
    <div className={cn('flex items-center gap-2.5 rounded-2xl bg-surface px-4 shadow-card', className)}>
      <ZapIcon size={14} className="shrink-0 text-ink-faint" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
        placeholder="Quick capture — type a task and press Enter…"
        className="h-11 flex-1 bg-transparent text-[13px] text-ink placeholder:text-ink-faint focus:outline-none" />
      
      <Kbd>↵</Kbd>
    </div>);

}