import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XIcon,
  ExternalLinkIcon,
  BriefcaseIcon,
  MapPinIcon,
  DollarSignIcon,
  CalendarIcon,
  Building2Icon,
  BookmarkIcon,
  PlusCircleIcon,
  CheckIcon,
  CopyIcon,
  LayersIcon,
  SparklesIcon
} from 'lucide-react';
import { RemoteJob } from '../types';
import { Button, cn } from './ui';

interface JobDetailModalProps {
  job: RemoteJob | null;
  onClose: () => void;
  isSaved?: boolean;
  onToggleSave?: (job: RemoteJob) => void;
  onAddToPlanner?: (job: RemoteJob) => void;
}

export function JobDetailModal({
  job,
  onClose,
  isSaved = false,
  onToggleSave,
  onAddToPlanner
}: JobDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const [addedTask, setAddedTask] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!job) return null;

  const formatSalary = () => {
    if (job.salaryMin || job.salaryMax) {
      const min = job.salaryMin ? `$${job.salaryMin.toLocaleString()}` : '';
      const max = job.salaryMax ? `$${job.salaryMax.toLocaleString()}` : '';
      const currency = job.salaryCurrency || 'USD';
      const period = job.salaryPeriod ? `/${job.salaryPeriod}` : '';
      if (min && max) return `${min} - ${max} ${currency}${period}`;
      return `${min || max} ${currency}${period}`;
    }
    return 'Salary Not Specified';
  };

  const handleCopy = () => {
    if (job.url) {
      navigator.clipboard.writeText(job.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAddToPlanner = () => {
    if (onAddToPlanner) {
      onAddToPlanner(job);
      setAddedTask(true);
      setTimeout(() => setAddedTask(false), 2500);
    }
  };

  const formattedDate = (() => {
    if (!job.pubDate) return '';
    try {
      const d = new Date(job.pubDate);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return job.pubDate;
    }
  })();

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/70 backdrop-blur-md">
        {/* Backdrop click dismiss */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-0"
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col w-full max-w-4xl max-h-[90vh] rounded-2xl border border-white/10 bg-[#12131F] text-ink shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Decorative Banner */}
          <div className="h-2 w-full bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-400" />

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] p-5 sm:p-6 bg-white/[0.02]">
            <div className="flex items-start gap-4 min-w-0">
              {/* Company Logo or Icon */}
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 overflow-hidden shadow-inner">
                {job.companyLogo && !imgError ? (
                  <img
                    src={job.companyLogo}
                    alt={job.companyName}
                    onError={() => setImgError(true)}
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <Building2Icon size={26} className="text-violet-400" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[12px] font-semibold text-violet-400 uppercase tracking-wider">
                    {job.companyName}
                  </span>
                  {job.jobLevel && (
                    <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300 border border-sky-500/20">
                      {job.jobLevel}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold leading-tight text-white tracking-[-0.01em]">
                  {job.jobTitle}
                </h2>
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-5 right-5 sm:static flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <XIcon size={18} />
            </button>
          </div>

          {/* Metadata Badges Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-white/[0.01] border-b border-white/[0.06] text-[13px]">
            <div className="flex items-center gap-2 text-slate-300">
              <MapPinIcon size={16} className="text-violet-400 shrink-0" />
              <span className="truncate">{job.jobGeo || 'Remote'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <BriefcaseIcon size={16} className="text-indigo-400 shrink-0" />
              <span className="truncate">{job.jobType?.join(', ') || 'Remote'}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <DollarSignIcon size={16} className="text-emerald-400 shrink-0" />
              <span className="truncate">{formatSalary()}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <CalendarIcon size={16} className="text-amber-400 shrink-0" />
              <span className="truncate">{formattedDate || 'Recently posted'}</span>
            </div>
          </div>

          {/* Body HTML Description */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-slate-200 leading-relaxed text-[14px]">
            {job.jobIndustry && job.jobIndustry.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="text-[12px] text-slate-400 flex items-center gap-1 mr-1">
                  <LayersIcon size={13} /> Industry:
                </span>
                {job.jobIndustry.map((ind, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-white/[0.06] px-2.5 py-1 text-[12px] font-medium text-slate-300 border border-white/[0.08]"
                  >
                    {ind}
                  </span>
                ))}
              </div>
            )}

            {job.jobDescription ? (
              <div
                className="prose prose-invert max-w-none prose-p:text-slate-300 prose-headings:text-white prose-a:text-violet-400 prose-a:underline hover:prose-a:text-violet-300 prose-strong:text-white prose-ul:list-disc prose-ul:pl-5 space-y-3"
                dangerouslySetInnerHTML={{ __html: job.jobDescription }}
              />
            ) : job.jobExcerpt ? (
              <p className="text-slate-300 text-[15px]">{job.jobExcerpt}</p>
            ) : (
              <p className="text-slate-400 italic">No detailed description available for this role.</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 sm:p-5 border-t border-white/[0.08] bg-[#0E0F17]">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {onToggleSave && (
                <Button
                  variant="secondary"
                  onClick={() => onToggleSave(job)}
                  className={cn(
                    'flex-1 sm:flex-initial gap-2 text-[13px]',
                    isSaved ? 'border-amber-500/40 text-amber-300 bg-amber-500/10' : ''
                  )}
                >
                  <BookmarkIcon size={15} className={isSaved ? 'fill-amber-300 text-amber-300' : ''} />
                  {isSaved ? 'Saved' : 'Save Job'}
                </Button>
              )}

              {onAddToPlanner && (
                <Button
                  variant="secondary"
                  onClick={handleAddToPlanner}
                  className="flex-1 sm:flex-initial gap-2 text-[13px] border-violet-500/30 text-violet-300 bg-violet-500/10 hover:bg-violet-500/20"
                >
                  {addedTask ? <CheckIcon size={15} className="text-emerald-400" /> : <PlusCircleIcon size={15} />}
                  {addedTask ? 'Added to Brain Dump!' : 'Add to Task Planner'}
                </Button>
              )}

              <button
                onClick={handleCopy}
                title="Copy URL"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                {copied ? <CheckIcon size={15} className="text-emerald-400" /> : <CopyIcon size={15} />}
              </button>
            </div>

            {/* Primary Apply Button */}
            <a
              href={job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-5 py-2.5 text-[14px] font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] transition-all active:scale-95"
            >
              <span>Apply for this Position</span>
              <ExternalLinkIcon size={16} />
            </a>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
