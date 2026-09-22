import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BriefcaseIcon,
  SearchIcon,
  FilterIcon,
  MapPinIcon,
  DollarSignIcon,
  Building2Icon,
  BookmarkIcon,
  ExternalLinkIcon,
  PlusCircleIcon,
  RefreshCwIcon,
  LayoutGridIcon,
  ListIcon,
  SparklesIcon,
  CheckIcon,
  GlobeIcon,
  LayersIcon,
  ArrowUpDownIcon,
  SlidersHorizontalIcon
} from 'lucide-react';
import { RemoteJob } from '../types';
import { api } from '../lib/api';
import { useStore } from '../store/store';
import { Button, Card, cn, EmptyState } from '../components/ui';
import { JobDetailModal } from '../components/JobDetailModal';

export function RemoteJobs() {
  const { mainTasks, subtasks, dispatch } = useStore();

  const [jobs, setJobs] = useState<RemoteJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState('All');
  const [selectedGeo, setSelectedGeo] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'company' | 'salary'>('newest');
  const [jobCount, setJobCount] = useState(50);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState<'all' | 'saved'>('all');

  // Selected job for detail modal
  const [selectedJob, setSelectedJob] = useState<RemoteJob | null>(null);

  // Saved jobs persistence
  const [savedJobs, setSavedJobs] = useState<RemoteJob[]>(() => {
    try {
      const stored = localStorage.getItem('saved_remote_jobs');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Track notifications for added tasks
  const [addedTaskId, setAddedTaskId] = useState<number | null>(null);

  const fetchJobs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.remoteJobs.getAll({
        count: jobCount,
        industry: selectedIndustry !== 'All' ? selectedIndustry.toLowerCase() : undefined,
        geo: selectedGeo !== 'All' ? selectedGeo.toLowerCase() : undefined
      });

      if (res && Array.isArray(res.jobs)) {
        setJobs(res.jobs);
      } else if (Array.isArray(res)) {
        setJobs(res);
      } else {
        setJobs([]);
      }
      setLastRefreshed(new Date());
    } catch (err: any) {
      console.error('Error fetching remote jobs:', err);
      setError(err.message || 'Failed to load remote jobs. Please check network connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [jobCount]);

  const toggleSaveJob = (job: RemoteJob) => {
    setSavedJobs((prev) => {
      const exists = prev.some((j) => j.id === job.id);
      let updated: RemoteJob[];
      if (exists) {
        updated = prev.filter((j) => j.id !== job.id);
      } else {
        updated = [job, ...prev];
      }
      try {
        localStorage.setItem('saved_remote_jobs', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to save to localStorage', err);
      }
      return updated;
    });
  };

  const handleAddToPlanner = (job: RemoteJob) => {
    // Find or target a main task to attach subtask to
    const defaultMainTaskId = mainTasks[0]?.id || 'default';

    dispatch({
      type: 'ADD_SUBTASK',
      subtask: {
        mainTaskId: defaultMainTaskId,
        title: `Apply: ${job.jobTitle} @ ${job.companyName}`,
        description: `Job Listing: ${job.url}\n\nCompany: ${job.companyName}\nLocation: ${job.jobGeo || 'Remote'}\nSalary: ${job.salaryMin ? `$${job.salaryMin}` : 'N/A'}\n\nSummary:\n${job.jobExcerpt || ''}`,
        estimateMin: 30,
        priority: 'High',
        status: 'Not Started',
        tags: ['Job Application', 'Remote', job.companyName],
        deadline: null,
        energy: 'Medium',
        context: 'Computer',
        nextAction: `Open ${job.url} and submit resume`,
        checklist: [
          { id: `c1-${Date.now()}`, text: 'Review job requirements & match resume', done: false },
          { id: `c2-${Date.now()}`, text: 'Customize cover letter & portfolio', done: false },
          { id: `c3-${Date.now()}`, text: 'Submit application on portal', done: false }
        ],
        plannedToday: false
      }
    });

    setAddedTaskId(job.id);
    setTimeout(() => setAddedTaskId(null), 2500);
  };

  // Extract unique filter options from loaded jobs
  const industries = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => j.jobIndustry?.forEach((ind) => set.add(ind)));
    return ['All', ...Array.from(set)];
  }, [jobs]);

  const geos = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.jobGeo) set.add(j.jobGeo);
    });
    return ['All', ...Array.from(set)];
  }, [jobs]);

  const levels = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => {
      if (j.jobLevel) set.add(j.jobLevel);
    });
    return ['All', ...Array.from(set)];
  }, [jobs]);

  // Filter and sort jobs
  const sourceJobs = activeTab === 'all' ? jobs : savedJobs;

  const filteredJobs = useMemo(() => {
    return sourceJobs
      .filter((job) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = job.jobTitle?.toLowerCase().includes(q);
          const matchCompany = job.companyName?.toLowerCase().includes(q);
          const matchExcerpt = job.jobExcerpt?.toLowerCase().includes(q);
          const matchIndustry = job.jobIndustry?.some((i) => i.toLowerCase().includes(q));
          if (!matchTitle && !matchCompany && !matchExcerpt && !matchIndustry) {
            return false;
          }
        }

        // Industry filter
        if (selectedIndustry !== 'All') {
          if (!job.jobIndustry?.some((ind) => ind.toLowerCase() === selectedIndustry.toLowerCase())) {
            return false;
          }
        }

        // Geo filter
        if (selectedGeo !== 'All') {
          if (job.jobGeo?.toLowerCase() !== selectedGeo.toLowerCase()) {
            return false;
          }
        }

        // Level filter
        if (selectedLevel !== 'All') {
          if (job.jobLevel?.toLowerCase() !== selectedLevel.toLowerCase()) {
            return false;
          }
        }

        // Job Type filter
        if (selectedType !== 'All') {
          if (!job.jobType?.some((t) => t.toLowerCase() === selectedType.toLowerCase())) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime();
        }
        if (sortBy === 'company') {
          return a.companyName.localeCompare(b.companyName);
        }
        if (sortBy === 'salary') {
          const salA = a.salaryMax || a.salaryMin || 0;
          const salB = b.salaryMax || b.salaryMin || 0;
          return salB - salA;
        }
        return 0;
      });
  }, [sourceJobs, searchQuery, selectedIndustry, selectedGeo, selectedLevel, selectedType, sortBy]);

  const savedJobIds = useMemo(() => new Set(savedJobs.map((j) => j.id)), [savedJobs]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-5 md:px-10 md:py-8 space-y-6 select-none">
      {/* Top Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-sky-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.4)] border border-violet-400/30">
              <GlobeIcon size={20} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2">
                Remote Job Marketplace
                <span className="inline-flex items-center rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-300 border border-violet-500/20">
                  Jobicy API v2
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">
                Discover verified remote career opportunities &amp; convert them directly into execution tasks.
              </p>
            </div>
          </div>
        </div>

        {/* Tab & Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Refresh Button */}
          <Button
            variant="secondary"
            onClick={fetchJobs}
            disabled={loading}
            className="gap-2 text-[13px] border-white/10 hover:bg-white/[0.08]"
          >
            <RefreshCwIcon size={14} className={loading ? 'animate-spin text-violet-400' : 'text-slate-400'} />
            <span>{loading ? 'Fetching...' : 'Refresh'}</span>
          </Button>

          {/* Tab Switcher */}
          <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              onClick={() => setActiveTab('all')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all',
                activeTab === 'all'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              <BriefcaseIcon size={14} />
              <span>All Jobs</span>
              <span className="ml-1 rounded-full bg-white/20 px-1.5 py-0.2 text-[10px]">
                {jobs.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('saved')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all',
                activeTab === 'saved'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow-md'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              <BookmarkIcon size={14} className={activeTab === 'saved' ? 'fill-slate-950' : ''} />
              <span>Saved</span>
              <span className="ml-1 rounded-full bg-black/20 px-1.5 py-0.2 text-[10px]">
                {savedJobs.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Quick Stats Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-white/[0.08] bg-[#12131F]/60 p-3.5 backdrop-blur-md">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Total Positions</p>
          <p className="mt-1 text-2xl font-bold text-white">{jobs.length}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#12131F]/60 p-3.5 backdrop-blur-md">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Matching Search</p>
          <p className="mt-1 text-2xl font-bold text-violet-300">{filteredJobs.length}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#12131F]/60 p-3.5 backdrop-blur-md">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Bookmarked Roles</p>
          <p className="mt-1 text-2xl font-bold text-amber-300">{savedJobs.length}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#12131F]/60 p-3.5 backdrop-blur-md">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">API Status</p>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            <span className="text-sm font-semibold text-emerald-300">Live Connected</span>
          </div>
        </div>
      </div>

      {/* Filter and Controls Toolbar */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#12131F]/90 p-4 shadow-xl backdrop-blur-xl space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search remote jobs by title, company, skills, keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 left-10 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:bg-white/[0.07] focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* Layout View Mode & Count */}
          <div className="flex items-center gap-2 shrink-0">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.04] p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors',
                  viewMode === 'grid' ? 'bg-violet-600/30 text-violet-200 border border-violet-500/30' : ''
                )}
                title="Grid View"
              >
                <LayoutGridIcon size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors',
                  viewMode === 'list' ? 'bg-violet-600/30 text-violet-200 border border-violet-500/30' : ''
                )}
                title="List View"
              >
                <ListIcon size={16} />
              </button>
            </div>

            {/* Fetch Count Select */}
            <select
              value={jobCount}
              onChange={(e) => setJobCount(Number(e.target.value))}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 focus:border-violet-500 focus:outline-none"
            >
              <option value={20} className="bg-[#12131F] text-white">20 Jobs</option>
              <option value={35} className="bg-[#12131F] text-white">35 Jobs</option>
              <option value={50} className="bg-[#12131F] text-white">50 Jobs</option>
            </select>
          </div>
        </div>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 pt-2 border-t border-white/[0.06] text-xs">
          {/* Industry Filter */}
          <div>
            <label className="block text-[10px] font-medium text-slate-400 mb-1">Industry</label>
            <select
              value={selectedIndustry}
              onChange={(e) => setSelectedIndustry(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
            >
              {industries.map((ind) => (
                <option key={ind} value={ind} className="bg-[#12131F] text-white">
                  {ind}
                </option>
              ))}
            </select>
          </div>

          {/* Geo Filter */}
          <div>
            <label className="block text-[10px] font-medium text-slate-400 mb-1">Location / Geo</label>
            <select
              value={selectedGeo}
              onChange={(e) => setSelectedGeo(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
            >
              {geos.map((geo) => (
                <option key={geo} value={geo} className="bg-[#12131F] text-white">
                  {geo}
                </option>
              ))}
            </select>
          </div>

          {/* Level Filter */}
          <div>
            <label className="block text-[10px] font-medium text-slate-400 mb-1">Experience Level</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
            >
              {levels.map((lvl) => (
                <option key={lvl} value={lvl} className="bg-[#12131F] text-white">
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[10px] font-medium text-slate-400 mb-1">Sort By</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
            >
              <option value="newest" className="bg-[#12131F] text-white">Newest First</option>
              <option value="salary" className="bg-[#12131F] text-white">Highest Salary</option>
              <option value="company" className="bg-[#12131F] text-white">Company Name</option>
            </select>
          </div>

          {/* Reset Filters */}
          <div className="col-span-2 sm:col-span-1 flex items-end">
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedIndustry('All');
                setSelectedGeo('All');
                setSelectedLevel('All');
                setSelectedType('All');
                setSortBy('newest');
              }}
              className="w-full rounded-lg border border-white/10 bg-white/[0.02] py-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Main Jobs Listing Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="relative h-12 w-12">
            <div className="absolute inset-0 rounded-full border-4 border-violet-500/20" />
            <div className="absolute inset-0 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" />
          </div>
          <p className="text-sm text-slate-400 animate-pulse">Loading remote job opportunities...</p>
        </div>
      ) : error ? (
        <EmptyState
          title="Unable to load jobs"
          description={error}
          actionLabel="Try Again"
          onAction={fetchJobs}
        />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          title={activeTab === 'saved' ? 'No saved jobs yet' : 'No jobs found matching filters'}
          description={
            activeTab === 'saved'
              ? 'Click the bookmark icon on any job card to save listings here.'
              : 'Try adjusting your search query, location, or industry filters.'
          }
          actionLabel={activeTab === 'saved' ? 'Browse All Jobs' : 'Reset Filters'}
          onAction={() => {
            if (activeTab === 'saved') {
              setActiveTab('all');
            } else {
              setSearchQuery('');
              setSelectedIndustry('All');
              setSelectedGeo('All');
              setSelectedLevel('All');
            }
          }}
        />
      ) : (
        <div
          className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'flex flex-col space-y-3'
          )}
        >
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              viewMode={viewMode}
              isSaved={savedJobIds.has(job.id)}
              isTaskAdded={addedTaskId === job.id}
              onSelect={() => setSelectedJob(job)}
              onToggleSave={() => toggleSaveJob(job)}
              onAddToPlanner={() => handleAddToPlanner(job)}
            />
          ))}
        </div>
      )}

      {/* Detailed Modal Drawer */}
      <JobDetailModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        isSaved={selectedJob ? savedJobIds.has(selectedJob.id) : false}
        onToggleSave={toggleSaveJob}
        onAddToPlanner={handleAddToPlanner}
      />
    </div>
  );
}

interface JobCardProps {
  job: RemoteJob;
  viewMode: 'grid' | 'list';
  isSaved: boolean;
  isTaskAdded: boolean;
  onSelect: () => void;
  onToggleSave: () => void;
  onAddToPlanner: () => void;
}

function JobCard({
  job,
  viewMode,
  isSaved,
  isTaskAdded,
  onSelect,
  onToggleSave,
  onAddToPlanner
}: JobCardProps) {
  const [imgError, setImgError] = useState(false);

  const formatSalary = () => {
    if (job.salaryMin || job.salaryMax) {
      const min = job.salaryMin ? `$${Math.round(job.salaryMin / 1000)}k` : '';
      const max = job.salaryMax ? `$${Math.round(job.salaryMax / 1000)}k` : '';
      const currency = job.salaryCurrency || 'USD';
      if (min && max) return `${min}-${max} ${currency}`;
      return `${min || max} ${currency}`;
    }
    return null;
  };

  const salaryStr = formatSalary();

  if (viewMode === 'list') {
    return (
      <div className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#12131F]/80 p-4 transition-all duration-200 hover:border-violet-500/40 hover:bg-[#151726] hover:shadow-[0_0_20px_rgba(139,92,246,0.12)]">
        <div className="flex items-center gap-3.5 min-w-0 flex-1 cursor-pointer" onClick={onSelect}>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 overflow-hidden">
            {job.companyLogo && !imgError ? (
              <img
                src={job.companyLogo}
                alt={job.companyName}
                onError={() => setImgError(true)}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <Building2Icon size={20} className="text-violet-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-semibold text-violet-400">{job.companyName}</span>
              {job.jobLevel && (
                <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300 border border-sky-500/20">
                  {job.jobLevel}
                </span>
              )}
            </div>
            <h3 className="text-base font-semibold text-white group-hover:text-violet-200 transition-colors truncate">
              {job.jobTitle}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden md:flex flex-col items-end text-right text-xs">
            <span className="text-slate-300 font-medium">{job.jobGeo || 'Remote'}</span>
            {salaryStr && <span className="text-emerald-400 font-semibold">{salaryStr}</span>}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleSave}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] transition-colors',
                isSaved ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' : 'text-slate-400 hover:text-white'
              )}
              title={isSaved ? 'Unsave' : 'Save Job'}
            >
              <BookmarkIcon size={14} className={isSaved ? 'fill-amber-400' : ''} />
            </button>

            <button
              onClick={onAddToPlanner}
              className={cn(
                'flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-xs font-medium transition-all',
                isTaskAdded
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-violet-500/10 text-violet-300 border-violet-500/20 hover:bg-violet-500/20'
              )}
            >
              {isTaskAdded ? <CheckIcon size={14} /> : <PlusCircleIcon size={14} />}
              <span className="hidden sm:inline">{isTaskAdded ? 'Added' : 'Add to Plan'}</span>
            </button>

            <Button variant="secondary" onClick={onSelect} className="h-8 px-3 text-xs">
              View
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#12131F]/80 p-5 transition-all duration-200 hover:border-violet-500/40 hover:bg-[#151726] hover:shadow-[0_0_25px_rgba(139,92,246,0.15)] overflow-hidden">
      {/* Top Company Row */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10 overflow-hidden shadow-inner">
            {job.companyLogo && !imgError ? (
              <img
                src={job.companyLogo}
                alt={job.companyName}
                onError={() => setImgError(true)}
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <Building2Icon size={20} className="text-violet-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-violet-400 truncate">{job.companyName}</p>
            <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
              <MapPinIcon size={11} className="text-slate-500 shrink-0" />
              {job.jobGeo || 'Remote'}
            </p>
          </div>
        </div>

        {/* Save Bookmark Button */}
        <button
          onClick={onToggleSave}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] transition-colors shrink-0',
            isSaved ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' : 'text-slate-400 hover:text-white hover:bg-white/10'
          )}
          title={isSaved ? 'Remove Bookmark' : 'Bookmark Job'}
        >
          <BookmarkIcon size={15} className={isSaved ? 'fill-amber-400' : ''} />
        </button>
      </div>

      {/* Job Title */}
      <h3
        onClick={onSelect}
        className="text-lg font-bold text-white group-hover:text-violet-200 transition-colors cursor-pointer leading-snug line-clamp-2 mb-2"
      >
        {job.jobTitle}
      </h3>

      {/* Excerpt */}
      {job.jobExcerpt && (
        <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
          {job.jobExcerpt}
        </p>
      )}

      {/* Badges Bar */}
      <div className="flex flex-wrap items-center gap-1.5 mb-5 text-[11px]">
        {salaryStr && (
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-semibold text-emerald-300 border border-emerald-500/20">
            {salaryStr}
          </span>
        )}
        {job.jobLevel && (
          <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 font-medium text-sky-300 border border-sky-500/20">
            {job.jobLevel}
          </span>
        )}
        {job.jobIndustry?.[0] && (
          <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 font-medium text-slate-300 border border-white/10 truncate max-w-[140px]">
            {job.jobIndustry[0]}
          </span>
        )}
      </div>

      {/* Footer Controls */}
      <div className="flex items-center gap-2 pt-3 border-t border-white/[0.06]">
        <button
          onClick={onAddToPlanner}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 px-3 text-xs font-semibold transition-all',
            isTaskAdded
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-violet-500/10 text-violet-300 border-violet-500/20 hover:bg-violet-500/20 hover:border-violet-500/40'
          )}
        >
          {isTaskAdded ? <CheckIcon size={14} /> : <PlusCircleIcon size={14} />}
          <span>{isTaskAdded ? 'Task Added' : 'Add to Plan'}</span>
        </button>

        <Button variant="secondary" onClick={onSelect} className="px-3.5 py-2 text-xs font-medium">
          Details
        </Button>
      </div>
    </div>
  );
}
