import React, { useState, useEffect, useRef } from 'react';
import { CalendarIcon, ExternalLinkIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Energy, Priority, Status, Subtask } from '../types';
import { Button, cn, inputClass, Select } from './ui';
import { fmtDuration } from '../lib/time';

const priorities: Priority[] = ['Critical', 'High', 'Medium', 'Low'];
const statuses: Status[] = ['Not Started', 'In Progress', 'Paused', 'Completed'];
const energies: Energy[] = ['High', 'Medium', 'Low'];
const durations = [10, 15, 20, 30, 45, 60, 90, 120];

export function CompactTaskEdit({
  task,
  onClose,
  onOpenFullDrawer
}: {
  task: Subtask;
  onClose: () => void;
  onOpenFullDrawer?: () => void;
}) {
  const { dispatch } = useStore();
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(task.title);
  const [nextAction, setNextAction] = useState(task.nextAction || '');
  const [estimateMin, setEstimateMin] = useState(task.estimateMin);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [status, setStatus] = useState<Status>(task.status);
  const [energy, setEnergy] = useState<Energy>(task.energy);
  const [deadline, setDeadline] = useState<string>(task.deadline || '');

  useEffect(() => {
    titleInputRef.current?.focus();
    titleInputRef.current?.select();
  }, []);

  const handleSave = () => {
    if (!title.trim()) return;
    dispatch({
      type: 'UPDATE_SUBTASK',
      id: task.id,
      patch: {
        title: title.trim(),
        nextAction: nextAction.trim(),
        estimateMin,
        priority,
        status,
        energy,
        deadline: deadline || null
      }
    });
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
      onKeyDown={handleKeyDown}>
      <div
        className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/15 bg-[#121422]/95 backdrop-blur-xl p-5 shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
          <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-violet-400">
            Quick Edit Task
          </span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={14} />
          </button>
        </div>

        <div className="space-y-3.5">
          {/* Title */}
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
              Title
            </label>
            <input
              ref={titleInputRef}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title..."
              className={cn(inputClass, 'bg-surface/80 text-[14px] font-medium')}
            />
          </div>

          {/* Next Action */}
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
              Next Action
            </label>
            <input
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="Concrete first step..."
              className={inputClass}
            />
          </div>

          {/* Row 1: Duration & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
                Duration
              </label>
              <Select
                value={estimateMin}
                onChange={(e) => setEstimateMin(Number(e.target.value))}
                className="w-full">
                {durations.map((m) => (
                  <option key={m} value={m}>
                    {fmtDuration(m)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
                Priority
              </label>
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full">
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Row 2: Status & Energy */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
                Status
              </label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
                className="w-full">
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
                Energy
              </label>
              <Select
                value={energy}
                onChange={(e) => setEnergy(e.target.value as Energy)}
                className="w-full">
                {energies.map((eng) => (
                  <option key={eng} value={eng}>
                    {eng}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-[11px] font-medium uppercase tracking-[0.06em] text-slate-400 mb-1">
              Deadline
            </label>
            <div className="relative">
              <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={cn(inputClass, 'pl-9 [color-scheme:dark] cursor-pointer')}
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
          <div className="flex items-center gap-2">
            {onOpenFullDrawer && (
              <button
                onClick={() => {
                  onClose();
                  onOpenFullDrawer();
                }}
                className="flex items-center gap-1.5 text-[12px] text-slate-400 hover:text-violet-300 transition-colors">
                <ExternalLinkIcon size={13} /> More details
              </button>
            )}
            <button
              onClick={() => {
                if (window.confirm(`Delete "${task.title}"?`)) {
                  dispatch({ type: 'DELETE_SUBTASK', id: task.id });
                  onClose();
                }
              }}
              className="flex items-center gap-1 text-[12px] text-rose-400/80 hover:text-rose-300 transition-colors ml-2"
              title="Delete task">
              <Trash2Icon size={13} /> Delete
            </button>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button onClick={onClose} className="px-3 py-1.5 text-[12px]">
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!title.trim()}
              className="px-4 py-1.5 text-[12px] bg-gradient-to-r from-violet-600 to-indigo-600">
              Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
