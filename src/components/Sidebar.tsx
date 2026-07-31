import { NavLink } from 'react-router-dom';
import {
  BarChart3Icon,
  BrainIcon,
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
{ to: '/history', label: 'History', icon: HistoryIcon, key: 'H' },
{ to: '/analytics', label: 'Analytics', icon: BarChart3Icon, key: 'A' },
{ to: '/settings', label: 'Settings', icon: SettingsIcon, key: 'S' }];


export function Sidebar({ onOpenPalette }: {onOpenPalette: () => void;}) {
  const { settings, activeTask, elapsedMs, timer, plannedTasks } = useStore();
  const done = plannedTasks.filter((t) => t.status === 'Completed').length;

  return (
    <aside className="flex h-full w-[236px] shrink-0 flex-col border-r border-line bg-canvas/60 px-3 py-4">
      <div className="mb-4 flex items-center gap-2.5 px-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-[13px] font-semibold text-white">
          {settings.userName.slice(0, 1)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium leading-tight text-ink">{settings.userName}</p>
          <p className="truncate text-[11px] leading-tight text-ink-faint">Execution System</p>
        </div>
      </div>

      <button
        onClick={onOpenPalette}
        className="mb-5 flex h-9 w-full items-center gap-2 rounded-xl bg-surface px-2.5 text-[13px] text-ink-faint shadow-card transition-colors hover:text-ink-muted">
        
        <CommandIcon size={14} />
        <span className="flex-1 text-left">Jump to…</span>
        <Kbd>⌘K</Kbd>
      </button>

      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {nav.map((item) =>
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
          cn(
            'group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors',
            isActive ?
            'bg-black/[0.055] font-medium text-ink' :
            'text-ink-soft hover:bg-black/[0.03] hover:text-ink'
          )
          }>
          
            {({ isActive }) =>
          <>
                <item.icon size={15} className={isActive ? 'text-ink' : 'text-ink-faint'} />
                <span className="flex-1">{item.label}</span>
                <span className="text-[10px] font-medium text-ink-faint opacity-0 transition-opacity group-hover:opacity-100">
                  G {item.key}
                </span>
              </>
          }
          </NavLink>
        )}
      </nav>

      <div className="mt-auto space-y-2 px-1">
        {activeTask ?
        <div className="rounded-xl bg-surface p-3 shadow-card">
            <div className="flex items-center gap-1.5">
              <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                timer.status === 'running' ? 'animate-pulse bg-accent' : 'bg-signal-high'
              )} />
            
              <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-ink-faint">
                {timer.status === 'running' ? 'Working' : 'Paused'}
              </span>
            </div>
            <p className="mt-1.5 truncate text-[13px] font-medium text-ink">{activeTask.title}</p>
            <p className="tabular mt-0.5 font-mono text-[19px] leading-tight text-ink">
              {fmtStopwatch(elapsedMs)}
            </p>
          </div> :

        <div className="rounded-xl border border-dashed border-lineStrong p-3">
            <p className="text-[12px] leading-snug text-ink-muted">No timer running.</p>
          </div>
        }
        <p className="px-1 text-[11px] text-ink-faint">
          {done} of {plannedTasks.length} planned tasks done
        </p>
      </div>
    </aside>);

}