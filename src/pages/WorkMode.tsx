import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckIcon, MinimizeIcon, PauseIcon, PlayIcon, SkipForwardIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { AreaDot, Button, cn, Kbd, PriorityTag } from '../components/ui';
import { fmtClock, fmtDuration, fmtStopwatch, nowMinutes } from '../lib/time';

export function WorkMode() {
  const navigate = useNavigate();
  const { activeTask, nextTask, timer, elapsedMs, describe, dispatch, plannedTasks, settings } = useStore();
  const [finishing, setFinishing] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
      if (e.key === 'Escape') {
        navigate('/');
      } else if (e.code === 'Space') {
        e.preventDefault();
        dispatch({ type: timer.status === 'running' ? 'PAUSE' : 'RESUME' });
      } else if (e.key.toLowerCase() === 'f' && activeTask) {
        e.preventDefault();
        setFinishing(true);
      } else if (e.key.toLowerCase() === 's' && activeTask) {
        e.preventDefault();
        dispatch({ type: 'SKIP' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch, navigate, timer.status, activeTask]);

  if (!activeTask) {
    const candidate = plannedTasks.find((t) => t.status !== 'Completed');
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-canvas px-6 text-center">
        <p className="text-[15px] font-medium text-slate-100">No active task.</p>
        <p className="mt-1.5 max-w-sm text-sm text-slate-400">
          Plan your day or choose your first task to enter focus.
        </p>
        <div className="mt-6 flex gap-2">
          <Button onClick={() => navigate('/today')}>Plan today</Button>
          <Button
            variant="primary"
            disabled={!candidate}
            onClick={() => candidate && dispatch({ type: 'START', id: candidate.id })}>
            <PlayIcon size={14} fill="currentColor" /> Start {candidate ? candidate.title : 'working'}
          </Button>
        </div>
      </div>
    );
  }

  const meta = describe(activeTask);
  const elapsedMin = elapsedMs / 60000;
  const remainingMin = activeTask.estimateMin - elapsedMin;
  const eta = nowMinutes() + Math.max(0, remainingMin);
  const over = remainingMin < 0;
  const progress = Math.min(100, (elapsedMin / activeTask.estimateMin) * 100);
  const doneChecks = activeTask.checklist.filter((c) => c.done).length;

  const finish = () => {
    dispatch({ type: 'FINISH', notes });
    setNotes('');
    setFinishing(false);
  };

  return (
    <div className="relative flex h-full min-h-full w-full flex-col bg-canvas overflow-y-auto">
      <button
        onClick={() => navigate('/')}
        className="absolute right-4 top-4 sm:right-6 sm:top-6 z-10 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[12px] text-slate-400 transition-all hover:bg-white/[0.08] hover:text-slate-200">
        <MinimizeIcon size={13} /> Exit focus <Kbd className="hidden sm:inline">esc</Kbd>
      </button>

      <div className="mx-auto flex w-full max-w-[860px] flex-1 flex-col justify-center px-4 py-8 sm:px-10 sm:py-16">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-slate-400 pt-8 sm:pt-0">
          <AreaDot color={meta.areaColor} />
          {meta.area} · {meta.project} · {meta.mainTask}
          <PriorityTag priority={activeTask.priority} className="ml-1" />
        </div>

        <h1 className="mt-3 text-[24px] sm:text-[34px] font-semibold leading-[1.15] tracking-[-0.025em] text-slate-100">
          {activeTask.title}
        </h1>
        {activeTask.description && (
          <p className="mt-3 max-w-[62ch] text-[13px] sm:text-[14px] leading-relaxed text-slate-300">
            {activeTask.description}
          </p>
        )}

        {activeTask.nextAction && (
          <div className="mt-6 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 rounded-2xl border border-white/[0.09] bg-surface/90 backdrop-blur-xl p-4 shadow-card">
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-violet-400/80 shrink-0">
              Next action
            </span>
            <p className="flex-1 text-[13px] sm:text-[14px] leading-relaxed text-slate-100">{activeTask.nextAction}</p>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-[1fr_320px] items-start gap-6 lg:gap-10">
          {/* Checklist */}
          <div>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
                Checklist
              </h2>
              {activeTask.checklist.length > 0 && (
                <span className="text-[12px] text-slate-400">
                  {doneChecks}/{activeTask.checklist.length}
                </span>
              )}
            </div>
            {activeTask.checklist.length === 0 ? (
              <p className="text-[13px] text-slate-400">No checklist for this task — just execute.</p>
            ) : (
              <ul className="space-y-1">
                {activeTask.checklist.map((c) => (
                  <li key={c.id}>
                    <button
                      onClick={() => dispatch({ type: 'TOGGLE_CHECK', id: activeTask.id, itemId: c.id })}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]">
                      <span
                        className={cn(
                          'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-all duration-150',
                          c.done
                            ? 'border-violet-500 bg-violet-600 text-white shadow-[0_0_8px_rgba(139,92,246,0.4)]'
                            : 'border-white/20 bg-black/40 hover:border-white/40'
                        )}>
                        {c.done && <CheckIcon size={12} strokeWidth={3} />}
                      </span>
                      <span
                        className={cn('text-[14px]', c.done ? 'text-slate-500 line-through' : 'text-slate-200')}>
                        {c.text}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Timer */}
          <div className="rounded-2xl border border-white/12 bg-surface/90 backdrop-blur-xl p-5 sm:p-6 shadow-card">
            <p className="tabular font-mono text-[38px] sm:text-[54px] font-medium leading-none tracking-[-0.03em] text-violet-200">
              {fmtStopwatch(elapsedMs)}
            </p>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full border border-white/[0.08] bg-black/40">
              <motion.div
                className={cn(
                  'h-full rounded-full',
                  over
                    ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]'
                    : 'bg-gradient-to-r from-violet-500 to-indigo-500 shadow-[0_0_10px_rgba(139,92,246,0.5)]'
                )}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: 'linear' }}
              />
            </div>
            <dl className="mt-4 space-y-1.5 text-[12px]">
              <div className="flex justify-between">
                <dt className="text-slate-400">Estimated</dt>
                <dd className="text-slate-200">{fmtDuration(activeTask.estimateMin)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Estimated finish</dt>
                <dd className="text-slate-200">{fmtClock(eta)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">{over ? 'Over by' : 'Remaining'}</dt>
                <dd className={over ? 'text-rose-400' : 'text-slate-200'}>
                  {fmtDuration(Math.abs(remainingMin))}
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {timer.status === 'running' ? (
                <Button onClick={() => dispatch({ type: 'PAUSE' })}>
                  <PauseIcon size={13} /> Pause
                </Button>
              ) : (
                <Button onClick={() => dispatch({ type: 'RESUME' })}>
                  <PlayIcon size={13} /> Resume
                </Button>
              )}
              <Button onClick={() => dispatch({ type: 'SKIP' })}>
                <SkipForwardIcon size={13} /> Skip
              </Button>
              <Button variant="primary" className="col-span-2" onClick={() => setFinishing(true)}>
                <CheckIcon size={14} /> Finish task
              </Button>
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-500 hidden sm:block">
              <Kbd>space</Kbd> pause · <Kbd>F</Kbd> finish · <Kbd>S</Kbd> skip
            </p>
          </div>
        </div>

        {/* Next preview */}
        <div className="mt-10 border-t border-white/[0.08] pt-5">
          <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400">Up next</p>
          {nextTask ? (
            <div className="mt-2 flex items-center gap-3">
              <p className="text-[14px] text-slate-100">{nextTask.title}</p>
              <span className="text-[12px] text-slate-400">
                {describe(nextTask).project} · {fmtDuration(nextTask.estimateMin)}
              </span>
              {settings.autoStartNext && (
                <span className="text-[11px] text-violet-400/80">starts automatically when you finish</span>
              )}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-slate-400">Last task of the day. Finish strong.</p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {finishing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md"
            onMouseDown={() => setFinishing(false)}>
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.14 }}
              className="w-full max-w-[460px] rounded-2xl border border-white/12 bg-[#121422]/95 backdrop-blur-2xl p-6 shadow-pop"
              onMouseDown={(e) => e.stopPropagation()}>
              <h2 className="text-[15px] font-medium text-slate-100">Finish “{activeTask.title}”</h2>
              <p className="mt-1.5 text-[13px] text-slate-400">
                Logged {fmtDuration(elapsedMin)} against a {fmtDuration(activeTask.estimateMin)} estimate (
                {remainingMin < 0 ? `+${fmtDuration(-remainingMin)} over` : `${fmtDuration(remainingMin)} under`}
                ).
              </p>
              <textarea
                autoFocus
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Notes for history (optional)…"
                className="mt-4 w-full resize-none rounded-xl bg-black/40 px-3 py-2.5 text-sm text-slate-100 border border-white/10 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/30"
              />
              <div className="mt-4 flex justify-end gap-2">
                <Button onClick={() => setFinishing(false)}>Cancel</Button>
                <Button variant="primary" onClick={finish}>
                  <CheckIcon size={14} /> Complete &amp;{' '}
                  {settings.autoStartNext && nextTask ? 'start next' : 'stop'}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}