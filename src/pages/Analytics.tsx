import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis } from
'recharts';
import {
  BrainIcon,
  CheckCircle2Icon,
  CrosshairIcon,
  GaugeIcon,
  TimerIcon,
  TimerResetIcon } from
'lucide-react';
import { useStore } from '../store/store';
import { Card, cn, PageHeader } from '../components/ui';
import { fmtDate, fmtDuration, fmtWeekday, isoDate, minutesFromEpoch } from '../lib/time';

export function Analytics() {
  const { sessions, subtasks, settings, projects, mainTasks } = useStore();

  const stats = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const recent = sessions.filter((s) => s.date >= isoDate(cutoff));

    const deepWork = recent.reduce((sum, s) => sum + s.actualMin, 0);
    const tasksCompleted = recent.length;

    const byDay = new Map<string, typeof recent>();
    recent.forEach((s) => {
      const list = byDay.get(s.date) ?? [];
      list.push(s);
      byDay.set(s.date, list);
    });
    const delays: number[] = [];
    byDay.forEach((list) => {
      const first = list.reduce((a, b) => a.startedAt < b.startedAt ? a : b);
      delays.push(minutesFromEpoch(first.startedAt) - settings.dayStartMin);
    });
    const avgDelay = delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : 0;

    const accuracies = recent.map((s) =>
    Math.max(0, 100 - Math.abs(s.actualMin - s.estimateMin) / s.estimateMin * 100)
    );
    const avgAccuracy = accuracies.length ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : 0;

    const longest = recent.reduce((max, s) => Math.max(max, s.actualMin), 0);

    const completionRate = subtasks.length ?
    subtasks.filter((s) => s.status === 'Completed').length / subtasks.length * 100 :
    0;

    return { deepWork, tasksCompleted, avgDelay, avgAccuracy, longest, completionRate, activeDays: byDay.size };
  }, [sessions, subtasks, settings.dayStartMin]);

  const focusByDay = useMemo(() => {
    const out: {date: string;label: string;minutes: number;}[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = isoDate(d);
      out.push({
        date: iso,
        label: fmtWeekday(iso),
        minutes: sessions.filter((s) => s.date === iso).reduce((sum, s) => sum + s.actualMin, 0)
      });
    }
    return out;
  }, [sessions]);

  const tasksByWeek = useMemo(() => {
    const out: {label: string;tasks: number;}[] = [];
    for (let w = 5; w >= 0; w--) {
      const end = new Date();
      end.setDate(end.getDate() - w * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      const startIso = isoDate(start);
      const endIso = isoDate(end);
      out.push({
        label: w === 0 ? 'This week' : fmtDate(startIso),
        tasks: sessions.filter((s) => s.date >= startIso && s.date <= endIso).length
      });
    }
    return out;
  }, [sessions]);

  const estimateVsActual = useMemo(
    () =>
    focusByDay.map((d) => {
      const day = sessions.filter((s) => s.date === d.date);
      return {
        label: d.label,
        estimated: day.reduce((sum, s) => sum + s.estimateMin, 0),
        actual: day.reduce((sum, s) => sum + s.actualMin, 0)
      };
    }),
    [focusByDay, sessions]
  );

  const projectProgress = useMemo(
    () =>
    projects.
    map((p) => {
      const ids = mainTasks.filter((m) => m.projectId === p.id).map((m) => m.id);
      const tasks = subtasks.filter((s) => ids.includes(s.mainTaskId));
      const done = tasks.filter((s) => s.status === 'Completed').length;
      const logged = sessions.
      filter((s) => s.projectName === p.name).
      reduce((sum, s) => sum + s.actualMin, 0);
      return {
        name: p.name,
        total: tasks.length,
        done,
        pct: tasks.length ? Math.round(done / tasks.length * 100) : 0,
        logged
      };
    }).
    sort((a, b) => b.logged - a.logged),
    [projects, mainTasks, subtasks, sessions]
  );

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="Analytics"
        subtitle={`Last 30 days · ${stats.activeDays} active days`}
      />

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4" aria-label="Key metrics">
        <Stat icon={BrainIcon} label="Deep work time" value={fmtDuration(stats.deepWork)} sub="last 30 days" />
        <Stat icon={CheckCircle2Icon} label="Tasks completed" value={String(stats.tasksCompleted)} sub={`${(stats.tasksCompleted / Math.max(1, stats.activeDays)).toFixed(1)} per active day`} />
        <Stat
          icon={TimerResetIcon}
          label="Average start delay"
          value={`${stats.avgDelay > 0 ? '+' : ''}${Math.round(stats.avgDelay)}m`}
          sub={`vs a ${Math.floor(settings.dayStartMin / 60)}:${String(settings.dayStartMin % 60).padStart(2, '0')} planned start`}
          tone={stats.avgDelay > 20 ? 'bad' : 'good'}
        />
        <Stat
          icon={CrosshairIcon}
          label="Average task accuracy"
          value={`${Math.round(stats.avgAccuracy)}%`}
          sub="estimate vs actual"
          progress={stats.avgAccuracy}
        />
        <Stat icon={TimerIcon} label="Longest focus session" value={fmtDuration(stats.longest)} sub="single unbroken task" />
        <Stat
          icon={GaugeIcon}
          label="Completion rate"
          value={`${Math.round(stats.completionRate)}%`}
          sub="of everything in Brain Dump"
          progress={stats.completionRate}
        />
      </section>

      <section className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4" aria-label="Charts">
        <ChartCard title="Focus time by day" sub="Minutes logged, last 14 days">
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={focusByDay} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
              <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} />
              <Tooltip {...tooltipProps} formatter={(v: number) => [fmtDuration(v), 'Focus']} />
              <Bar dataKey="minutes" radius={[5, 5, 0, 0]} maxBarSize={22}>
                {focusByDay.map((_d, i) => (
                  <Cell key={i} fill={i === focusByDay.length - 1 ? '#A78BFA' : 'rgba(255, 255, 255, 0.14)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Completed tasks by week" sub="Sessions finished per week">
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={tasksByWeek} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
              <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} allowDecimals={false} />
              <Tooltip {...tooltipProps} formatter={(v: number) => [`${v} tasks`, 'Completed']} />
              <Bar dataKey="tasks" fill="#38BDF8" radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Actual vs estimated time" sub="How honest your estimates are">
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={estimateVsActual} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
              <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="rgba(255, 255, 255, 0.08)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} />
              <Tooltip {...tooltipProps} formatter={(v: number, n: string) => [fmtDuration(v), n === 'actual' ? 'Actual' : 'Estimated']} />
              <Line
                type="monotone"
                dataKey="estimated"
                stroke="#64748B"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line type="monotone" dataKey="actual" stroke="#A78BFA" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-3 flex gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded bg-violet-400" /> Actual
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded bg-slate-500" /> Estimated
            </span>
          </div>
        </ChartCard>

        <ChartCard title="Project progress" sub="Subtasks completed per project">
          <ul className="space-y-4 pt-1">
            {projectProgress.map((p) => (
              <li key={p.name}>
                <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
                  <span className="text-slate-100 font-medium">{p.name}</span>
                  <span className="text-slate-400">
                    {p.done}/{p.total} · {fmtDuration(p.logged)} logged
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full border border-white/[0.08] bg-black/40">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 shadow-[0_0_8px_rgba(139,92,246,0.4)]" style={{ width: `${Math.max(2, p.pct)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </ChartCard>
      </section>
    </div>
  );
}

const axisTick = { fill: '#64748B', fontSize: 11 };
const tooltipProps = {
  cursor: { fill: 'rgba(255, 255, 255, 0.04)' },
  contentStyle: {
    backgroundColor: 'rgba(24, 27, 40, 0.95)',
    backdropFilter: 'blur(16px)',
    borderRadius: 12,
    border: '1px solid rgba(255, 255, 255, 0.12)',
    boxShadow: '0 16px 40px -8px rgba(0, 0, 0, 0.6), 0 0 20px rgba(167, 139, 250, 0.1)',
    color: '#F8FAFC',
    fontSize: 12,
    padding: '8px 12px'
  },
  labelStyle: { color: '#94A3B8', marginBottom: 2 }
};

function ChartCard({
  title,
  sub,
  children
}: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h2 className="text-[13px] font-medium text-slate-100">{title}</h2>
        <p className="mt-0.5 text-[12px] text-slate-400">{sub}</p>
      </div>
      {children}
    </Card>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  progress,
  tone
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  progress?: number;
  tone?: 'good' | 'bad';
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-1.5 text-violet-400/80">
        <Icon size={13} />
        <p className="text-[10px] font-medium uppercase tracking-[0.08em]">{label}</p>
      </div>
      <p
        className={cn(
          'mt-2.5 text-[26px] font-semibold leading-none tracking-[-0.02em]',
          tone === 'bad' ? 'text-rose-400' : 'text-slate-100'
        )}>
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[12px] text-slate-400">{sub}</p>}
      {progress !== undefined && (
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full border border-white/[0.08] bg-black/40">
          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 shadow-[0_0_8px_rgba(139,92,246,0.4)]" style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
    </Card>
  );
}