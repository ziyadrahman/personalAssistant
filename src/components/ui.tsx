import React from 'react';
import { twMerge } from 'tailwind-merge';
import { Priority, Status } from '../types';

export function cn(...classes: (string | false | null | undefined)[]) {
  return twMerge(classes.filter(Boolean).join(' '));
}

export function Card({
  className,
  children,
  as: Tag = 'div'
}: { className?: string; children: React.ReactNode; as?: 'div' | 'section' | 'article' }) {
  return (
    <Tag className={cn('rounded-2xl border border-white/[0.08] bg-surface/80 backdrop-blur-xl shadow-card transition-all duration-200 hover:border-white/[0.14]', className)}>
      {children}
    </Tag>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
};

export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-40 disabled:pointer-events-none active:scale-[0.98]';
  const sizes = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-9 px-3.5 text-sm',
    lg: 'h-11 px-5 text-[15px]'
  };
  const variants = {
    primary:
      'bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)] border border-violet-400/30 hover:border-violet-300/50',
    secondary:
      'bg-white/[0.04] text-ink-soft border border-white/[0.09] hover:bg-white/[0.08] hover:text-ink hover:border-white/[0.16] shadow-sm',
    ghost:
      'text-ink-muted hover:bg-white/[0.06] hover:text-ink',
    danger:
      'bg-rose-500/15 text-rose-300 border border-rose-500/20 hover:bg-rose-500/25 hover:text-rose-200'
  };
  return <button className={cn(base, sizes[size], variants[variant], className)} {...props} />;
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn("inline-flex h-5 min-w-[20px] items-center justify-center rounded-[5px] bg-white/[0.08] border border-white/[0.1] px-1.5 font-sans text-[11px] font-medium text-ink-muted shadow-inner", className)}>
      {children}
    </kbd>
  );
}

const priorityStyles: Record<Priority, string> = {
  Critical: 'bg-rose-500/15 text-rose-400 border border-rose-500/20',
  High: 'bg-amber-500/15 text-amber-400 border border-amber-500/20',
  Medium: 'bg-sky-500/15 text-sky-400 border border-sky-500/20',
  Low: 'bg-slate-500/15 text-slate-400 border border-slate-500/20'
};

export function PriorityTag({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-tight',
        priorityStyles[priority],
        className
      )}>
      {priority}
    </span>
  );
}

const statusStyles: Record<Status, string> = {
  'Not Started': 'bg-slate-500/15 text-slate-400 border border-slate-500/20',
  'In Progress': 'bg-violet-500/20 text-violet-300 border border-violet-500/30 shadow-[0_0_10px_rgba(139,92,246,0.2)]',
  Paused: 'bg-amber-500/15 text-amber-400 border border-amber-500/20',
  Completed: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
};

export function StatusTag({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-tight',
        statusStyles[status],
        className
      )}>
      {status === 'In Progress' && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400 shadow-[0_0_6px_#a78bfa]" aria-hidden />
      )}
      {status}
    </span>
  );
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-white/[0.05] border border-white/[0.07] px-1.5 py-0.5 text-[11px] text-ink-muted',
        className
      )}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions
}: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6">
      <div>
        <h1 className="text-[22px] sm:text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap shrink-0 items-center gap-2 w-full sm:w-auto">{actions}</div>}
    </header>
  );
}

export function Field({
  label,
  children,
  hint
}: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-ink border border-white/10 placeholder:text-ink-faint focus:outline-none focus:border-accent/60 focus:ring-1 focus:ring-accent/30 transition-all duration-150';

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, 'appearance-none pr-8 bg-black/50', className)} {...props}>
      {children}
    </select>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action
}: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.01] px-6 py-16 text-center">
      {icon && <div className="mb-3 text-ink-faint">{icon}</div>}
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function AreaDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2 w-2 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
      style={{ backgroundColor: color }}
      aria-hidden
    />
  );
}