import { useEffect, useState } from 'react';
import {
  SparklesIcon,
  XIcon,
  AlertTriangleIcon,
  LightbulbIcon,
  ClockIcon,
  CheckCircle2Icon,
  ArrowRightIcon,
  RefreshCwIcon,
  TerminalIcon,
  CpuIcon,
  CopyIcon,
  CheckIcon,
  FileCodeIcon,
  LayersIcon
} from 'lucide-react';
import { api } from '../lib/api';
import { DailyAdvisorData } from '../types';
import { useStore } from '../store/store';
import { Button, Card, PriorityTag, cn } from './ui';
import { fmtDuration } from '../lib/time';

interface AIDailyAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIDailyAdvisorModal({ isOpen, onClose }: AIDailyAdvisorModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DailyAdvisorData | null>(null);
  const [activeTab, setActiveTab] = useState<'advisor' | 'inspector'>('advisor');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedOutput, setCopiedOutput] = useState(false);

  const { subtasks, dispatch, describe } = useStore();

  const fetchAdvice = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.ai.getDailyAdvisor();
      setData(response);
    } catch (err: any) {
      console.error('Failed to fetch AI Daily Advisor advice:', err);
      setError(err.message || 'Failed to generate AI recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !data && !loading) {
      fetchAdvice();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyTask = (subTaskId: string) => {
    const task = subtasks.find(s => s.id === subTaskId);
    if (task && !task.plannedToday) {
      dispatch({ type: 'TOGGLE_PLAN', id: subTaskId });
    }
  };

  const handleCopyPrompt = () => {
    if (data?._meta?.promptSent) {
      navigator.clipboard.writeText(data._meta.promptSent);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  const handleCopyOutput = () => {
    if (data) {
      const { _meta, ...cleanData } = data;
      navigator.clipboard.writeText(JSON.stringify(cleanData, null, 2));
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 2000);
    }
  };

  const usage = data?._meta?.usageMetadata;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="AI Daily Advisor"
    >
      <div
        className="w-full max-w-[800px] max-h-[90vh] flex flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl border border-line"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4 bg-canvas/50">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent ring-1 ring-accent/20">
              <SparklesIcon size={20} className="animate-pulse" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-ink flex items-center gap-2">
                AI Daily Advisor
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                  Gemini Powered
                </span>
              </h2>
              <p className="text-[12px] text-ink-muted">
                Advisory analysis of your workload, capacity, and historical execution performance.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchAdvice}
              disabled={loading}
              title="Refresh AI Advice"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-black/5 hover:text-ink disabled:opacity-50 transition-colors"
            >
              <RefreshCwIcon size={15} className={cn(loading && 'animate-spin')} />
            </button>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-black/5 hover:text-ink transition-colors"
            >
              <XIcon size={16} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center border-b border-line px-6 bg-canvas/30 text-[13px] font-medium">
          <button
            onClick={() => setActiveTab('advisor')}
            className={cn(
              'flex items-center gap-2 py-3 px-3 border-b-2 transition-colors',
              activeTab === 'advisor'
                ? 'border-accent text-accent font-semibold'
                : 'border-transparent text-ink-muted hover:text-ink'
            )}
          >
            <SparklesIcon size={15} /> Advisor Recommendations
          </button>

          <button
            onClick={() => setActiveTab('inspector')}
            className={cn(
              'flex items-center gap-2 py-3 px-3 border-b-2 transition-colors ml-2',
              activeTab === 'inspector'
                ? 'border-accent text-accent font-semibold'
                : 'border-transparent text-ink-muted hover:text-ink'
            )}
          >
            <TerminalIcon size={15} /> AI Input & Output Inspector
            {usage?.totalTokenCount ? (
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-accent">
                {usage.totalTokenCount} tokens
              </span>
            ) : null}
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && (
            <div className="py-16 text-center space-y-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent animate-bounce">
                <SparklesIcon size={24} />
              </div>
              <p className="text-[14px] font-medium text-ink">Analyzing your goals, capacity, and history...</p>
              <p className="text-[12px] text-ink-muted">Gemini is building your optimal focus strategy.</p>
            </div>
          )}

          {error && (
            <Card className="bg-signal-criticalSoft border border-signal-critical/20 p-5 text-center">
              <AlertTriangleIcon size={24} className="mx-auto mb-2 text-signal-critical" />
              <p className="text-[14px] font-semibold text-signal-critical">AI Advisor Error</p>
              <p className="mt-1 text-[12px] text-ink-muted">{error}</p>
              <Button variant="secondary" className="mt-4" onClick={fetchAdvice}>
                Try Again
              </Button>
            </Card>
          )}

          {!loading && !error && data && activeTab === 'advisor' && (
            <>
              {/* Strategic Summary */}
              <div className="rounded-xl border border-accent/20 bg-gradient-to-br from-accent/5 via-canvas to-surface p-5 shadow-sm">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-accent mb-1.5 flex items-center gap-1.5">
                  <SparklesIcon size={14} /> Strategic Summary
                </h3>
                <p className="text-[14px] text-ink leading-relaxed font-medium">
                  {data.summary}
                </p>
              </div>

              {/* Capacity Breakdown */}
              <Card className="p-4 bg-canvas/40">
                <div className="flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <ClockIcon size={16} className="text-ink-muted" />
                    <span className="font-medium text-ink">Daily Capacity</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-ink-muted">
                      Planned: <strong className="text-ink">{fmtDuration(data.capacity.plannedMinutes)}</strong> / Available: <strong className="text-ink">{fmtDuration(data.capacity.availableMinutes)}</strong>
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        data.capacity.overCapacity
                          ? 'bg-signal-criticalSoft text-signal-critical border border-signal-critical/20'
                          : 'bg-signal-doneSoft text-signal-done border border-signal-done/20'
                      )}
                    >
                      {data.capacity.overCapacity ? 'Over Capacity' : 'Within Capacity'}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Recommended Tasks */}
              <div>
                <h3 className="text-[13px] font-semibold text-ink mb-3 flex items-center justify-between">
                  <span>Recommended Focus Tasks</span>
                  <span className="text-[11px] font-normal text-ink-muted">Ordered by strategic priority</span>
                </h3>

                {data.recommendedTasks.length === 0 ? (
                  <p className="text-[13px] text-ink-muted italic py-4 text-center">No specific task recommendations for today.</p>
                ) : (
                  <div className="space-y-3">
                    {data.recommendedTasks.map((rec) => {
                      const actualTask = subtasks.find(s => s.id === rec.subTaskId);
                      const meta = actualTask ? describe(actualTask) : null;
                      const isPlanned = actualTask?.plannedToday;

                      return (
                        <Card key={rec.subTaskId} className="p-4 transition-all hover:shadow-card">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-bold text-accent">
                                #{rec.suggestedOrder}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-[14px] font-semibold text-ink truncate">
                                    {rec.title || actualTask?.title || 'Task Recommendation'}
                                  </h4>
                                  {actualTask && <PriorityTag priority={actualTask.priority} />}
                                </div>
                                
                                {meta && (
                                  <p className="text-[11px] text-ink-muted mt-0.5">
                                    {meta.area} · {meta.project} · {meta.mainTask}
                                  </p>
                                )}

                                <p className="mt-2 text-[12px] text-ink-soft bg-canvas/60 p-2.5 rounded-lg border border-line/60">
                                  <strong className="text-ink font-medium">Why: </strong>
                                  {rec.reason}
                                </p>
                              </div>
                            </div>

                            {/* Action Button */}
                            <div className="shrink-0 flex flex-col items-end gap-1">
                              <span className="text-[11px] text-ink-muted font-mono mb-1">
                                {fmtDuration(rec.estimatedMinutes)}
                              </span>
                              {actualTask && !isPlanned && (
                                <Button
                                  variant="secondary"
                                  onClick={() => handleApplyTask(rec.subTaskId)}
                                  className="text-[12px] py-1 px-2.5"
                                >
                                  Add to Today <ArrowRightIcon size={12} />
                                </Button>
                              )}
                              {isPlanned && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-signal-done font-medium px-2 py-0.5 rounded-md bg-signal-doneSoft">
                                  <CheckCircle2Icon size={12} /> Planned
                                </span>
                              )}
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Warnings & Insights Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Warnings */}
                {data.warnings && data.warnings.length > 0 && (
                  <Card className="p-4 border-signal-high/20 bg-signal-highSoft/40">
                    <h4 className="text-[12px] font-semibold text-signal-high flex items-center gap-1.5 mb-2">
                      <AlertTriangleIcon size={14} /> Warnings & Overplanning
                    </h4>
                    <ul className="space-y-1.5 text-[12px] text-ink-soft">
                      {data.warnings.map((warn, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-signal-high">•</span>
                          <span>{warn}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {/* Insights */}
                {data.insights && data.insights.length > 0 && (
                  <Card className="p-4 border-accent/20 bg-accent/5">
                    <h4 className="text-[12px] font-semibold text-accent flex items-center gap-1.5 mb-2">
                      <LightbulbIcon size={14} /> Historical Insights
                    </h4>
                    <ul className="space-y-1.5 text-[12px] text-ink-soft">
                      {data.insights.map((ins, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-accent">•</span>
                          <span>{ins}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </div>
            </>
          )}

          {/* AI Input & Output Inspector View */}
          {!loading && !error && data && activeTab === 'inspector' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Token & Model Usage Overview */}
              <div>
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted mb-2.5 flex items-center gap-1.5">
                  <CpuIcon size={14} className="text-accent" /> Model Execution & Token Usage
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Card className="p-3 bg-canvas/60">
                    <span className="block text-[10px] text-ink-muted uppercase">Model Name</span>
                    <span className="text-[13px] font-mono font-semibold text-ink">{data._meta?.model || 'gemini-3.6-flash'}</span>
                  </Card>
                  <Card className="p-3 bg-canvas/60">
                    <span className="block text-[10px] text-ink-muted uppercase">Prompt Tokens (Input)</span>
                    <span className="text-[13px] font-mono font-semibold text-accent">
                      {usage?.promptTokenCount ?? 0}
                    </span>
                  </Card>
                  <Card className="p-3 bg-canvas/60">
                    <span className="block text-[10px] text-ink-muted uppercase">Response Tokens (Output)</span>
                    <span className="text-[13px] font-mono font-semibold text-signal-done">
                      {usage?.candidatesTokenCount ?? 0}
                    </span>
                  </Card>
                  <Card className="p-3 bg-canvas/60">
                    <span className="block text-[10px] text-ink-muted uppercase">Total Token Count</span>
                    <span className="text-[13px] font-mono font-semibold text-ink">
                      {usage?.totalTokenCount ?? 0}
                    </span>
                  </Card>
                </div>
              </div>

              {/* AI Input Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-ink flex items-center gap-1.5">
                    <FileCodeIcon size={15} className="text-accent" /> AI Input Prompt & Context Sent to Gemini
                  </h3>
                  <button
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline font-medium"
                  >
                    {copiedPrompt ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                    {copiedPrompt ? 'Copied Prompt!' : 'Copy Input Prompt'}
                  </button>
                </div>
                <pre className="max-h-[260px] overflow-y-auto p-4 rounded-xl bg-black/90 text-emerald-400 font-mono text-[11px] leading-relaxed whitespace-pre-wrap border border-line select-all shadow-inner">
                  {data._meta?.promptSent || 'No prompt content available.'}
                </pre>
              </div>

              {/* AI Raw Output Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-ink flex items-center gap-1.5">
                    <LayersIcon size={15} className="text-signal-done" /> AI Raw JSON Output Received
                  </h3>
                  <button
                    onClick={handleCopyOutput}
                    className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline font-medium"
                  >
                    {copiedOutput ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                    {copiedOutput ? 'Copied JSON!' : 'Copy Raw JSON'}
                  </button>
                </div>
                <pre className="max-h-[260px] overflow-y-auto p-4 rounded-xl bg-black/90 text-sky-300 font-mono text-[11px] leading-relaxed whitespace-pre-wrap border border-line select-all shadow-inner">
                  {JSON.stringify(
                    (() => {
                      const { _meta, ...rest } = data;
                      return rest;
                    })(),
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-line px-6 py-3 bg-canvas/40 flex items-center justify-between text-[11px] text-ink-muted">
          <span>AI Advisor strictly recommends and will never change your plan automatically.</span>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
