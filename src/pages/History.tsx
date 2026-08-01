import React, { useMemo, useState } from 'react';
import { SearchIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Button, Card, cn, EmptyState, inputClass, PageHeader, Select } from '../components/ui';
import { fmtDate, fmtDuration, fmtDurationSigned, fmtTimeOfDay, isoDate } from '../lib/time';

export function History() {
  const { sessions, areas } = useStore();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('All');
  const [range, setRange] = useState('30');
  const [accuracy, setAccuracy] = useState('All');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(range));
    const cutoffIso = isoDate(cutoff);
    return sessions.
    filter((s) => area === 'All' ? true : s.areaName === area).
    filter((s) => range === 'all' ? true : s.date >= cutoffIso).
    filter((s) => {
      if (accuracy === 'All') return true;
      const diff = s.actualMin - s.estimateMin;
      return accuracy === 'over' ? diff > 0 : diff <= 0;
    }).
    filter((s) =>
    q ?
    `${s.subtaskName} ${s.mainTaskName} ${s.projectName} ${s.areaName} ${s.notes}`.
    toLowerCase().
    includes(q) :
    true
    ).
    sort((a, b) => b.finishedAt - a.finishedAt);
  }, [sessions, query, area, range, accuracy]);

  const totalActual = rows.reduce((s, r) => s + r.actualMin, 0);
  const totalEst = rows.reduce((s, r) => s + r.estimateMin, 0);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="History"
        subtitle="Every completed work session, exactly as it happened."
        actions={
          <span className="text-[12px] text-ink-muted">
            {rows.length} sessions · {fmtDuration(totalActual)} logged vs {fmtDuration(totalEst)} estimated
          </span>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions, projects or notes…"
            className={cn(inputClass, 'bg-surface pl-9 shadow-card ring-0')}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select value={area} onChange={(e) => setArea(e.target.value)} className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="All">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </Select>
          <Select value={range} onChange={(e) => setRange(e.target.value)} className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </Select>
          <Select
            value={accuracy}
            onChange={(e) => setAccuracy(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[140px] bg-surface shadow-card ring-0">
            <option value="All">Any accuracy</option>
            <option value="over">Ran over estimate</option>
            <option value="under">On or under</option>
          </Select>
          {(query || area !== 'All' || range !== '30' || accuracy !== 'All') && (
            <Button
              onClick={() => {
                setQuery('');
                setArea('All');
                setRange('30');
                setAccuracy('All');
              }}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {rows.length === 0 ?
      <EmptyState title="No sessions match." body="Adjust the filters, or go finish something." /> :

      <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-[0.08em] text-ink-faint">
                  <Th className="pl-5">Date</Th>
                  <Th>Area</Th>
                  <Th>Project</Th>
                  <Th>Main Task</Th>
                  <Th>Sub Task</Th>
                  <Th className="text-right">Est.</Th>
                  <Th className="text-right">Actual</Th>
                  <Th className="text-right">Started</Th>
                  <Th className="text-right">Finished</Th>
                  <Th className="text-right">Diff</Th>
                  <Th className="pr-5">Notes</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => {
                const diff = s.actualMin - s.estimateMin;
                return (
                  <tr key={s.id} className="transition-colors hover:bg-black/[0.015]">
                      <td className="whitespace-nowrap py-3 pl-5 pr-4 text-ink-muted">{fmtDate(s.date)}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-soft">{s.areaName}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-soft">{s.projectName}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-muted">{s.mainTaskName}</td>
                      <td className="py-3 pr-4 text-ink">{s.subtaskName}</td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink-muted">
                        {fmtDuration(s.estimateMin)}
                      </td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink">
                        {fmtDuration(s.actualMin)}
                      </td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink-muted">
                        {fmtTimeOfDay(s.startedAt)}
                      </td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink-muted">
                        {fmtTimeOfDay(s.finishedAt)}
                      </td>
                      <td
                      className={cn(
                        'tabular whitespace-nowrap py-3 pr-4 text-right',
                        diff > 0 ? 'text-signal-critical' : diff < 0 ? 'text-signal-done' : 'text-ink-muted'
                      )}>
                      
                        {diff === 0 ? 'exact' : fmtDurationSigned(diff)}
                      </td>
                      <td className="max-w-[220px] truncate py-3 pr-5 text-ink-muted">{s.notes || '—'}</td>
                    </tr>);

              })}
              </tbody>
            </table>
          </div>
        </Card>
      }
    </div>);

}

function Th({ children, className }: {children: React.ReactNode;className?: string;}) {
  return <th className={cn('whitespace-nowrap py-2.5 pr-4 font-medium', className)}>{children}</th>;
}