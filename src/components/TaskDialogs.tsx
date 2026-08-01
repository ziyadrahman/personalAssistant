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
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Field label="Area">
          <Select
            value={areaId}
            onChange={(e) => {
              setAreaId(e.target.value);
              const p = projects.find((x) => x.areaId === e.target.value);
              setProjectId(p?.id ?? '');
              setMainTaskId(mainTasks.find((m) => m.projectId === p?.id)?.id ?? '');
            }}>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Project">
          <Select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setMainTaskId(mainTasks.find((m) => m.projectId === e.target.value)?.id ?? '');
            }}>
            {areaProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Main task">
          <Select value={mainTaskId} onChange={(e) => setMainTaskId(e.target.value)}>
            {projectMains.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Next action">
        <input
          value={nextAction}
          onChange={(e) => setNextAction(e.target.value)}
          placeholder="The first physical step…"
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Estimated duration">
          <Select value={estimateMin} onChange={(e) => setEstimateMin(Number(e.target.value))}>
            {[10, 15, 20, 30, 45, 60, 75, 90, 120, 180].map((m) => (
              <option key={m} value={m}>
                {fmtDuration(m)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority">
          <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {(['Critical', 'High', 'Medium', 'Low'] as Priority[]).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </Field>
      </div>
      <label className="flex items-center gap-2.5 text-[13px] text-slate-300">
        <input
          type="checkbox"
          checked={planned}
          onChange={(e) => setPlanned(e.target.checked)}
          className="h-4 w-4 rounded border-white/20 bg-black/40 text-violet-500 focus:ring-violet-500/40 accent-violet-500"
        />
        Add to today's plan
      </label>
    </Modal>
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