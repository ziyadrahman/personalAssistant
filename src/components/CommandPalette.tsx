import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRightIcon,
  BarChart3Icon,
  BrainIcon,
  BriefcaseIcon,
  CalendarRangeIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  MoonIcon,
  PlayIcon,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  TargetIcon } from
'lucide-react';
import { useStore } from '../store/store';
import { cn, Kbd } from './ui';

interface Command {
  id: string;
  label: string;
  hint?: string;
  icon: React.ElementType;
  run: () => void;
  group: string;
}

export function CommandPalette({ open, onClose }: {open: boolean;onClose: () => void;}) {
  const navigate = useNavigate();
  const { subtasks, describe, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => {
      navigate(to);
      onClose();
    };
    const nav: Command[] = [
    { id: 'n1', label: 'Dashboard', icon: LayoutDashboardIcon, run: go('/'), group: 'Navigate', hint: 'G D' },
    { id: 'n2', label: 'Brain Dump', icon: BrainIcon, run: go('/brain-dump'), group: 'Navigate', hint: 'G B' },
    { id: 'n3', label: "Today's Plan", icon: CalendarRangeIcon, run: go('/today'), group: 'Navigate', hint: 'G T' },
    { id: 'n-eve', label: 'Evening Planning', icon: MoonIcon, run: go('/evening'), group: 'Navigate', hint: 'G E' },
    { id: 'n-tom', label: "Tomorrow's Plan", icon: SparklesIcon, run: go('/tomorrow'), group: 'Navigate', hint: 'G M' },
    { id: 'n4', label: 'Work Mode', icon: TargetIcon, run: go('/work'), group: 'Navigate', hint: 'G W' },
    { id: 'n-jobs', label: 'Remote Jobs', icon: BriefcaseIcon, run: go('/remote-jobs'), group: 'Navigate', hint: 'G R' },
    { id: 'n5', label: 'History', icon: HistoryIcon, run: go('/history'), group: 'Navigate', hint: 'G H' },
    { id: 'n6', label: 'Analytics', icon: BarChart3Icon, run: go('/analytics'), group: 'Navigate', hint: 'G A' },
    { id: 'n7', label: 'Settings', icon: SettingsIcon, run: go('/settings'), group: 'Navigate', hint: 'G S' }];

    const tasks: Command[] = subtasks.
    filter((s) => s.status !== 'Completed').
    slice(0, 40).
    map((s) => {
      const meta = describe(s);
      return {
        id: s.id,
        label: s.title,
        hint: `${meta.project} · ${meta.mainTask}`,
        icon: PlayIcon,
        group: 'Start a task',
        run: () => {
          dispatch({ type: 'START', id: s.id });
          navigate('/work');
          onClose();
        }
      };
    });
    return [...nav, ...tasks];
  }, [subtasks, describe, dispatch, navigate, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.slice(0, 12);
    return commands.
    filter((c) => `${c.label} ${c.hint ?? ''}`.toLowerCase().includes(q)).
    slice(0, 12);
  }, [commands, query]);

  useEffect(() => setIndex(0), [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => (i + 1) % Math.max(1, results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => (i - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      results[index]?.run();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  let lastGroup = '';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-3 sm:px-4 pt-[6vh] sm:pt-[14vh] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onMouseDown={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette">
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/12 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
            onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4">
              <SearchIcon size={15} className="text-violet-400/80" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search tasks or jump to a page…"
                className="h-12 flex-1 bg-transparent text-[14px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <Kbd>esc</Kbd>
            </div>
            <ul className="max-h-[340px] overflow-y-auto p-1.5">
              {results.length === 0 && (
                <li className="px-3 py-8 text-center text-sm text-ink-muted">No matches</li>
              )}
              {results.map((c, i) => {
                const showGroup = c.group !== lastGroup;
                lastGroup = c.group;
                return (
                  <React.Fragment key={c.id}>
                    {showGroup && (
                      <li className="px-2.5 pb-1 pt-3 text-[10px] font-medium uppercase tracking-[0.08em] text-violet-400/70">
                        {c.group}
                      </li>
                    )}
                    <li>
                      <button
                        onMouseEnter={() => setIndex(i)}
                        onClick={c.run}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-all duration-100 border',
                          i === index
                            ? 'bg-violet-500/20 text-slate-100 border-violet-500/30 shadow-[0_0_12px_rgba(139,92,246,0.15)]'
                            : 'text-slate-300 border-transparent hover:bg-white/[0.04]'
                        )}>
                        <c.icon size={14} className={cn('shrink-0', i === index ? 'text-violet-300' : 'text-slate-500')} />
                        <span className="flex-1 truncate">{c.label}</span>
                        {c.hint && <span className="truncate text-[11px] text-slate-400">{c.hint}</span>}
                        {i === index && <ArrowRightIcon size={13} className="text-violet-300" />}
                      </button>
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

}