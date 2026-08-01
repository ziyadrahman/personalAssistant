import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarIcon, CheckIcon, PlayIcon, PlusIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Energy, Priority, Status, Subtask } from '../types';
import { AreaDot, Button, cn, Field, inputClass, Select } from './ui';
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

  const patch = (p: Partial<Subtask>) => dispatch({ type: 'UPDATE_SUBTASK', id: task.id, patch: p });

  const areaProjects = projects.filter((p) => p.areaId === meta.areaId);
  const projectMains = mainTasks.filter((m) => m.projectId === meta.projectId);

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
        className="flex h-full w-full sm:w-[460px] flex-col border-l border-white/12 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <AreaDot color={meta.areaColor} />
              {meta.area} · {meta.project} · {meta.mainTask}
            </p>
            <textarea
              value={task.title}
              onChange={(e) => patch({ title: e.target.value })}
              rows={1}
              className="mt-1.5 w-full resize-none bg-transparent text-[18px] font-medium leading-snug tracking-[-0.015em] text-slate-100 focus:outline-none"
            />
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={15} />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Area">
              <Select
                value={meta.areaId}
                onChange={(e) => {
                  const firstProject = projects.find((p) => p.areaId === e.target.value);
                  const firstMain = mainTasks.find((m) => m.projectId === firstProject?.id);
                  if (firstMain) patch({ mainTaskId: firstMain.id });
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
                value={meta.projectId}
                onChange={(e) => {
                  const firstMain = mainTasks.find((m) => m.projectId === e.target.value);
                  if (firstMain) patch({ mainTaskId: firstMain.id });
                }}>
                {areaProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Main task">
              <Select value={task.mainTaskId} onChange={(e) => patch({ mainTaskId: e.target.value })}>
                {projectMains.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Estimated duration">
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
            <Field label="Priority">
              <Select
                value={task.priority}
                onChange={(e) => patch({ priority: e.target.value as Priority })}>
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={task.status} onChange={(e) => patch({ status: e.target.value as Status })}>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <Field label="Energy level">
              <Select value={task.energy} onChange={(e) => patch({ energy: e.target.value as Energy })}>
                {energies.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <Field label="Context">
              <Select value={task.context} onChange={(e) => patch({ context: e.target.value })}>
                {contexts.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Deadline">
            <div className="relative">
              <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={task.deadline ?? ''}
                onChange={(e) => patch({ deadline: e.target.value || null })}
                className={cn(inputClass, 'pl-9')}
              />
            </div>
          </Field>

          <Field label="Description">
            <textarea
              value={task.description}
              onChange={(e) => patch({ description: e.target.value })}
              rows={3}
              placeholder="What does done look like?"
              className={cn(inputClass, 'resize-none leading-relaxed')}
            />
          </Field>

          <Field label="Next action" hint="The single physical thing that starts this task.">
            <input
              value={task.nextAction}
              onChange={(e) => patch({ nextAction: e.target.value })}
              placeholder="Open the file and…"
              className={inputClass}
            />
          </Field>

          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.07em] text-slate-400">Tags</p>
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

          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.07em] text-slate-400">
              Checklist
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

        <footer className="flex items-center gap-2 border-t border-white/[0.08] px-6 py-4">
          <Button
            className="flex-1"
            onClick={() => dispatch({ type: 'TOGGLE_PLAN', id: task.id })}>
            {task.plannedToday ? 'Remove from today' : 'Add to today'}
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
              dispatch({ type: 'START', id: task.id });
              navigate('/work');
            }}>
            <PlayIcon size={13} fill="currentColor" /> Start now
          </Button>
        </footer>
      </motion.aside>
    </div>
  );
}