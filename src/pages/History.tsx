import React, { useMemo, useState } from 'react';
import { AlertCircleIcon, ClockIcon, DownloadIcon, SearchIcon, Trash2Icon, XIcon } from 'lucide-react';
import { useStore } from '../store/store';
import { Button, Card, cn, EmptyState, Field, inputClass, PageHeader, Select } from '../components/ui';
import { fmtDate, fmtDuration, fmtDurationSigned, fmtTimeOfDay, isoDate, minutesFromEpoch, toInputClock } from '../lib/time';
import { Session } from '../types';
import { exportSessionsToCsv } from '../lib/csv';

export function History() {
  const { sessions, areas } = useStore();
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('All');
  const [range, setRange] = useState('30');
  const [accuracy, setAccuracy] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [deletingSession, setDeletingSession] = useState<Session | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - Number(range));
    const cutoffIso = isoDate(cutoff);
    return sessions
      .filter((s) => (area === 'All' ? true : s.areaName === area))
      .filter((s) => (range === 'all' ? true : s.date >= cutoffIso))
      .filter((s) => (statusFilter === 'All' ? true : (s.status || 'Completed') === statusFilter))
      .filter((s) => {
        if (accuracy === 'All') return true;
        const diff = s.actualMin - s.estimateMin;
        return accuracy === 'over' ? diff > 0 : diff <= 0;
      })
      .filter((s) =>
        q
          ? `${s.subtaskName} ${s.mainTaskName} ${s.projectName} ${s.areaName} ${s.notes} ${s.status || ''}`
              .toLowerCase()
              .includes(q)
          : true
      )
      .sort((a, b) => b.finishedAt - a.finishedAt);
  }, [sessions, query, area, range, accuracy, statusFilter]);

  const totalActual = rows.reduce((s, r) => s + r.actualMin, 0);
  const totalEst = rows.reduce((s, r) => s + r.estimateMin, 0);

  const handleExportCsv = () => {
    const parts = ['work-sessions'];
    if (area !== 'All') parts.push(area.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    if (statusFilter !== 'All') parts.push(statusFilter.toLowerCase());
    parts.push(isoDate(new Date()));
    exportSessionsToCsv(rows, `${parts.join('-')}.csv`);
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-5 md:px-10 md:py-9">
      <PageHeader
        title="History"
        subtitle="Full record of all work sessions, updates, and completed tasks."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[12px] text-ink-muted">
              {rows.length} records · {fmtDuration(totalActual)} logged vs {fmtDuration(totalEst)} estimated
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              className="h-8 gap-1.5 text-[12px] hover:border-violet-500/40 hover:text-white"
              title={rows.length === 0 ? 'No records to export' : `Export ${rows.length} record${rows.length === 1 ? '' : 's'} to CSV`}>
              <DownloadIcon size={14} className="text-violet-400" />
              Export CSV
            </Button>
          </div>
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
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="All">All statuses</option>
            <option value="Completed">Completed</option>
            <option value="Paused">Paused</option>
            <option value="Skipped">Skipped</option>
          </Select>
          <Select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
            <option value="All">All areas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.name}>
                {a.name}
              </option>
            ))}
          </Select>
          <Select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="flex-1 sm:flex-initial sm:w-[130px] bg-surface shadow-card ring-0">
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
          {(query || area !== 'All' || range !== '30' || accuracy !== 'All' || statusFilter !== 'All') && (
            <Button
              onClick={() => {
                setQuery('');
                setArea('All');
                setRange('30');
                setAccuracy('All');
                setStatusFilter('All');
              }}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No sessions match." body="Adjust the filters, or start working on something." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-[0.08em] text-ink-faint">
                  <Th className="pl-5">Date</Th>
                  <Th>Status</Th>
                  <Th>Area</Th>
                  <Th>Project</Th>
                  <Th>Main Task</Th>
                  <Th>Sub Task</Th>
                  <Th className="text-right">Est.</Th>
                  <Th className="text-right">Actual</Th>
                  <Th className="text-right">Started</Th>
                  <Th className="text-right">Finished</Th>
                  <Th className="text-right">Diff</Th>
                  <Th className="pr-4">Notes</Th>
                  <Th className="pr-5 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => {
                  const diff = s.actualMin - s.estimateMin;
                  const status = s.status || 'Completed';
                  const statusBadgeStyle =
                    status === 'Completed'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                      : status === 'Paused'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      : status === 'Skipped'
                      ? 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20'
                      : 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20';

                  return (
                    <tr key={s.id} className="transition-colors hover:bg-black/[0.015]">
                      <td className="whitespace-nowrap py-3 pl-5 pr-4 text-ink-muted">{fmtDate(s.date)}</td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
                            statusBadgeStyle
                          )}>
                          {status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-soft">{s.areaName}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-soft">{s.projectName}</td>
                      <td className="whitespace-nowrap py-3 pr-4 text-ink-muted">{s.mainTaskName}</td>
                      <td className="py-3 pr-4 text-ink">{s.subtaskName}</td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink-muted">
                        {fmtDuration(s.estimateMin)}
                      </td>
                      <td className="tabular whitespace-nowrap py-3 pr-4 text-right text-ink font-medium">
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
                      <td className="max-w-[220px] truncate py-3 pr-4 text-ink-muted">{s.notes || '—'}</td>
                      <td className="whitespace-nowrap py-3 pr-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setEditingSession(s)}
                            className="h-7 px-2.5 text-[11px] gap-1 hover:border-violet-500/40 hover:text-violet-300"
                            title="Edit Session Time">
                            <ClockIcon size={12} /> Edit Time
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingSession(s)}
                            className="h-7 w-7 p-0 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20"
                            title="Delete Session">
                            <Trash2Icon size={13} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editingSession && (
        <EditSessionModal session={editingSession} onClose={() => setEditingSession(null)} />
      )}

      {deletingSession && (
        <ConfirmDeleteModal session={deletingSession} onClose={() => setDeletingSession(null)} />
      )}
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={cn('whitespace-nowrap py-2.5 pr-4 font-medium', className)}>{children}</th>;
}

interface ConfirmDeleteModalProps {
  session: Session;
  onClose: () => void;
}

function ConfirmDeleteModal({ session, onClose }: ConfirmDeleteModalProps) {
  const { dispatch } = useStore();

  const handleDelete = () => {
    dispatch({ type: 'DELETE_SESSION', id: session.id });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-4 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Delete Session">
      <div
        className="w-full max-w-[420px] flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 shrink-0">
          <div>
            <h2 className="text-[15px] font-semibold text-rose-400 flex items-center gap-2">
              <AlertCircleIcon size={17} /> Delete Work Session?
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-400">This action cannot be undone.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={15} />
          </button>
        </header>

        <div className="space-y-3 px-6 py-5 text-[13px] text-ink-muted">
          <p>Are you sure you want to permanently delete this logged session?</p>

          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[12px] space-y-1">
            <div className="flex justify-between">
              <span>Task:</span>
              <span className="font-medium text-ink">{session.subtaskName}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span className="text-ink-soft">{fmtDate(session.date)}</span>
            </div>
            <div className="flex justify-between">
              <span>Logged Time:</span>
              <span className="font-medium text-ink-soft">{fmtDuration(session.actualMin)}</span>
            </div>
          </div>
        </div>

        <footer className="flex justify-end gap-2 border-t border-white/[0.08] px-6 py-4 bg-black/20 shrink-0">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={handleDelete}>
            Delete Session
          </Button>
        </footer>
      </div>
    </div>
  );
}

interface EditSessionModalProps {
  session: Session;
  onClose: () => void;
}

function EditSessionModal({ session, onClose }: EditSessionModalProps) {
  const { dispatch } = useStore();
  const [startTime, setStartTime] = useState(() =>
    session.startedAt ? toInputClock(minutesFromEpoch(session.startedAt)) : '09:00'
  );
  const [endTime, setEndTime] = useState(() =>
    session.finishedAt ? toInputClock(minutesFromEpoch(session.finishedAt)) : '10:00'
  );
  const [notes, setNotes] = useState(session.notes || '');

  const { newStartedAt, newFinishedAt, recalculatedActualMin, error } = useMemo(() => {
    if (!startTime || !endTime) {
      return {
        newStartedAt: 0,
        newFinishedAt: 0,
        recalculatedActualMin: 0,
        error: 'Please specify both start and end times.'
      };
    }

    const [sh, sm] = startTime.split(':').map((n) => parseInt(n, 10));
    const [eh, em] = endTime.split(':').map((n) => parseInt(n, 10));

    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) {
      return { newStartedAt: 0, newFinishedAt: 0, recalculatedActualMin: 0, error: 'Invalid time format.' };
    }

    const baseDate = session.startedAt ? new Date(session.startedAt) : new Date();
    const startObj = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), sh, sm, 0, 0);
    const endObj = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), eh, em, 0, 0);

    const startMs = startObj.getTime();
    const endMs = endObj.getTime();

    if (endMs <= startMs) {
      return {
        newStartedAt: startMs,
        newFinishedAt: endMs,
        recalculatedActualMin: 0,
        error: 'End time must be after start time.'
      };
    }

    const durationMin = Math.max(1, Math.round((endMs - startMs) / 60000));
    return {
      newStartedAt: startMs,
      newFinishedAt: endMs,
      recalculatedActualMin: durationMin,
      error: null
    };
  }, [startTime, endTime, session.startedAt]);

  const handleSave = () => {
    if (error || !newStartedAt || !newFinishedAt) return;
    const newDateIso = isoDate(new Date(newStartedAt));
    dispatch({
      type: 'UPDATE_SESSION',
      id: session.id,
      patch: {
        date: newDateIso,
        startedAt: newStartedAt,
        finishedAt: newFinishedAt,
        actualMin: recalculatedActualMin,
        notes: notes.trim()
      }
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-4 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Task Time">
      <div
        className="w-full max-w-[460px] flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 shrink-0">
          <div>
            <h2 className="text-[15px] font-medium text-slate-100">Edit Session Time</h2>
            <p className="mt-0.5 text-[12px] text-slate-400 truncate max-w-[320px]">
              {session.subtaskName} · {fmtDate(session.date)}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={15} />
          </button>
        </header>

        <div className="space-y-4 px-6 py-5">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[12px] space-y-1 text-ink-muted">
            <div className="flex justify-between">
              <span>Task:</span>
              <span className="font-medium text-ink">{session.subtaskName}</span>
            </div>
            <div className="flex justify-between">
              <span>Project / Area:</span>
              <span className="text-ink-soft">
                {session.projectName} ({session.areaName})
              </span>
            </div>
            <div className="flex justify-between">
              <span>Estimated:</span>
              <span className="text-ink-soft">{fmtDuration(session.estimateMin)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <Field label="START TIME">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={cn(inputClass, '[color-scheme:dark] cursor-pointer')}
              />
            </Field>

            <Field label="END TIME">
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={cn(inputClass, '[color-scheme:dark] cursor-pointer')}
              />
            </Field>
          </div>

          {error ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-[12px] text-rose-300">
              <AlertCircleIcon size={14} className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2.5 text-[12px] text-emerald-300">
              <span className="flex items-center gap-1.5 font-medium">
                <ClockIcon size={14} /> Recalculated Duration:
              </span>
              <span className="font-bold">{fmtDuration(recalculatedActualMin)}</span>
            </div>
          )}

          <Field label="NOTES (OPTIONAL)">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Session notes…"
              className={inputClass}
            />
          </Field>
        </div>

        <footer className="flex justify-end gap-2 border-t border-white/[0.08] px-6 py-4 bg-black/20 shrink-0">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={!!error}>
            Save Changes
          </Button>
        </footer>
      </div>
    </div>
  );
}