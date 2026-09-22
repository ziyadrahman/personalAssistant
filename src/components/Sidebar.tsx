import { NavLink } from 'react-router-dom';
import {
  BarChart3Icon,
  BrainIcon,
  BriefcaseIcon,
  CalendarRangeIcon,
  CommandIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  MoonIcon,
  SettingsIcon,
  SparklesIcon,
  TargetIcon } from
'lucide-react';
import { useStore } from '../store/store';
import { cn, Kbd } from './ui';
import { fmtStopwatch } from '../lib/time';

const nav = [
{ to: '/', label: 'Dashboard', icon: LayoutDashboardIcon, key: 'D', end: true },
{ to: '/brain-dump', label: 'Brain Dump', icon: BrainIcon, key: 'B' },
{ to: '/today', label: "Today's Plan", icon: CalendarRangeIcon, key: 'T' },
{ to: '/evening', label: 'Evening Planning', icon: MoonIcon, key: 'E' },
{ to: '/tomorrow', label: "Tomorrow's Plan", icon: SparklesIcon, key: 'M' },
{ to: '/work', label: 'Work Mode', icon: TargetIcon, key: 'W' },
{ to: '/remote-jobs', label: 'Remote Jobs', icon: BriefcaseIcon, key: 'R' },
{ to: '/history', label: 'History', icon: HistoryIcon, key: 'H' },
{ to: '/analytics', label: 'Analytics', icon: BarChart3Icon, key: 'A' },
{ to: '/settings', label: 'Settings', icon: SettingsIcon, key: 'S' }];


export function Sidebar({
  onOpenPalette,
  onItemClick,
  className
}: {
  onOpenPalette: () => void;
  onItemClick?: () => void;
  className?: string;
}) {
  const { settings, activeTask, elapsedMs, timer, plannedTasks } = useStore();
  const done = plannedTasks.filter((t) => t.status === 'Completed').length;

  return (
    <aside className={cn('flex h-full w-[236px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0E0F17]/90 md:bg-[#0E0F17]/70 backdrop-blur-xl px-3 py-4 select-none', className)}>
      <div className="mb-4 flex items-center gap-2.5 px-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-[13px] font-semibold text-white shadow-[0_0_12px_rgba(139,92,246,0.35)] border border-violet-400/30">
          {settings.userName.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium leading-tight text-ink">{settings.userName}</p>
          <p className="truncate text-[11px] leading-tight text-ink-faint">Execution System</p>
        </div>
      </div>

      <button
        onClick={() => {
          onOpenPalette();
          onItemClick?.();
        }}
        className="mb-5 flex h-9 w-full items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 text-[13px] text-ink-faint shadow-card transition-all duration-150 hover:bg-white/[0.07] hover:text-ink-soft hover:border-white/[0.14] hover:shadow-[0_0_15px_rgba(167,139,250,0.1)]">
        <CommandIcon size={14} className="text-violet-400/70" />
        <span className="flex-1 text-left">Jump to…</span>
        <Kbd>⌘K</Kbd>
      </button>

      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            className={({ isActive }) =>
              cn(
                'group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-all duration-150 border',
                isActive
                  ? 'bg-violet-500/15 border-violet-500/30 font-medium text-violet-200 shadow-[0_0_12px_rgba(139,92,246,0.12)]'
                  : 'text-slate-400 border-transparent hover:bg-white/[0.04] hover:text-slate-200'
              )
            }>
            {({ isActive }) => (
              <>
                <item.icon size={15} className={isActive ? 'text-violet-300' : 'text-slate-500 group-hover:text-slate-300'} />
                <span className="flex-1">{item.label}</span>
                <span className="text-[10px] font-medium text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
                  G {item.key}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-2 px-1 pt-4">
        {activeTask ? (
          <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 shadow-[0_0_20px_rgba(139,92,246,0.15)] backdrop-blur-md">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full shadow-[0_0_8px_currentColor]',
                  timer.status === 'running' ? 'animate-pulse bg-violet-400 text-violet-400' : 'bg-amber-400 text-amber-400'
                )}
              />
              <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-violet-300/80">
                {timer.status === 'running' ? 'Working' : 'Paused'}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[13px] font-medium text-slate-100">{activeTask.title}</p>
            <p className="tabular mt-0.5 font-mono text-[19px] leading-tight font-medium text-violet-200">
              {fmtStopwatch(elapsedMs)}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/10 p-3 bg-white/[0.01]">
            <p className="text-[12px] leading-snug text-ink-muted">No timer running.</p>
          </div>
        )}
        <p className="px-1 text-[11px] text-ink-faint">
          {done} of {plannedTasks.length} planned tasks done
        </p>
      </div>
    </aside>
  );
}