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




}: {className?: string;children: React.ReactNode;as?: 'div' | 'section' | 'article';}) {
  return (
    <Tag className={cn('rounded-2xl bg-surface shadow-card', className)}>{children}</Tag>);

}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
};

export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonProps) {
  const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-line focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-40 disabled:pointer-events-none';
  const sizes = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-9 px-3.5 text-sm',
    lg: 'h-11 px-5 text-[15px]'
  };
  const variants = {
    primary: 'bg-ink text-white hover:bg-black',
    secondary: 'bg-surface text-ink-soft ring-1 ring-line hover:bg-canvas hover:text-ink',
    ghost: 'text-ink-muted hover:bg-black/[0.04] hover:text-ink',
    danger: 'bg-signal-criticalSoft text-signal-critical hover:bg-[#f7e2e0]'
  };
  return <button className={cn(base, sizes[size], variants[variant], className)} {...props} />;
}

export function Kbd({ children }: {children: React.ReactNode;}) {
  return (
    <kbd className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-[5px] bg-black/[0.05] px-1.5 font-sans text-[11px] font-medium text-ink-muted">
      {children}
    </kbd>);

}

const priorityStyles: Record<Priority, string> = {
  Critical: 'bg-signal-criticalSoft text-signal-critical',
  High: 'bg-signal-highSoft text-signal-high',
  Medium: 'bg-signal-mediumSoft text-signal-medium',
  Low: 'bg-signal-lowSoft text-signal-low'
};

export function PriorityTag({ priority, className }: {priority: Priority;className?: string;}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-tight',
        priorityStyles[priority],
        className
      )}>
      
      {priority}
    </span>);

}

const statusStyles: Record<Status, string> = {
  'Not Started': 'bg-signal-lowSoft text-ink-muted',
  'In Progress': 'bg-accent-soft text-accent',
  Paused: 'bg-signal-highSoft text-signal-high',
  Completed: 'bg-signal-doneSoft text-signal-done'
};

export function StatusTag({ status, className }: {status: Status;className?: string;}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium tracking-tight',
        statusStyles[status],
        className
      )}>
      
      {status === 'In Progress' &&
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" aria-hidden />
      }
      {status}
    </span>);

}

export function Chip({ children, className }: {children: React.ReactNode;className?: string;}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-black/[0.035] px-1.5 py-0.5 text-[11px] text-ink-muted',
        className
      )}>
      
      {children}
    </span>);

}

export function PageHeader({
  title,
  subtitle,
  actions




}: {title: string;subtitle?: string;actions?: React.ReactNode;}) {
  return (
    <header className="mb-8 flex items-end justify-between gap-6">
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>);

}

export function Field({
  label,
  children,
  hint




}: {label: string;children: React.ReactNode;hint?: string;}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-muted">{hint}</span>}
    </label>);

}

export const inputClass =
'w-full rounded-xl bg-canvas px-3 py-2 text-sm text-ink ring-1 ring-line placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent-line';

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, 'appearance-none pr-8', className)} {...props}>
      {children}
    </select>);

}

export function EmptyState({
  icon,
  title,
  body,
  action





}: {icon?: React.ReactNode;title: string;body?: string;action?: React.ReactNode;}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-lineStrong px-6 py-16 text-center">
      {icon && <div className="mb-3 text-ink-faint">{icon}</div>}
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm text-ink-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>);

}

export function AreaDot({ color }: {color: string;}) {
  return (
    <span
      className="inline-block h-2 w-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
      aria-hidden />);


}