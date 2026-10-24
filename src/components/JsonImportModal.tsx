import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircleIcon,
  BotIcon,
  CheckCircle2Icon,
  CopyIcon,
  FileCodeIcon,
  FileUpIcon,
  FolderIcon,
  LayersIcon,
  SparklesIcon,
  SunIcon,
  Trash2Icon,
  XIcon
} from 'lucide-react';
import { useStore } from '../store/store';
import { Energy, Priority, Status, Subtask } from '../types';
import { Button, cn, inputClass, Select } from './ui';
import { INBOX_MAIN_TASK_ID } from '../data/seed';

export interface ParsedImportItem {
  id: string; // temporary key for preview
  selected: boolean;
  isValid: boolean;
  error?: string;
  title: string;
  description: string;
  estimateMin: number;
  priority: Priority;
  status: Status;
  energy: Energy;
  tags: string[];
  nextAction: string;
  plannedToday: boolean;
  // Hierarchy hints
  areaName: string;
  projectName: string;
  mainTaskName: string;
}

const SAMPLE_FLAT_JSON = `[
  {
    "area": "Business",
    "project": "Boutique Website",
    "mainTask": "Homepage",
    "title": "Design hero banner carousel",
    "description": "Create responsive hero banner with CTA button",
    "estimateMin": 45,
    "priority": "High",
    "status": "Not Started",
    "energy": "High",
    "tags": ["frontend", "ui"],
    "nextAction": "Draft Figma components",
    "plannedToday": true
  },
  {
    "area": "Freelance",
    "project": "Cannery Culture",
    "mainTask": "Payment",
    "title": "Integrate Stripe webhook for subscriptions",
    "description": "Handle invoice.payment_succeeded and customer.subscription.deleted",
    "estimateMin": 60,
    "priority": "Critical",
    "status": "Not Started",
    "energy": "High",
    "tags": ["backend", "stripe"],
    "nextAction": "Test Stripe CLI webhooks",
    "plannedToday": false
  },
  {
    "area": "Career",
    "project": "Remote Jobs",
    "mainTask": "Resume",
    "title": "Update portfolio project metrics and metrics",
    "estimateMin": 30,
    "priority": "Medium",
    "status": "Not Started",
    "tags": ["career"],
    "plannedToday": false
  }
]`;

const SAMPLE_NESTED_JSON = `[
  {
    "area": "Business",
    "projects": [
      {
        "project": "Boutique Website",
        "mainTasks": [
          {
            "mainTask": "Catalog",
            "tasks": [
              {
                "title": "Build product filter drawer",
                "estimateMin": 40,
                "priority": "High",
                "plannedToday": true
              },
              {
                "title": "Implement pagination for catalog grid",
                "estimateMin": 25,
                "priority": "Medium",
                "plannedToday": false
              }
            ]
          }
        ]
      }
    ]
  }
]`;

const VALID_PRIORITIES: Priority[] = ['Critical', 'High', 'Medium', 'Low'];
const VALID_STATUSES: Status[] = ['Not Started', 'In Progress', 'Paused', 'Completed'];
const VALID_ENERGIES: Energy[] = ['High', 'Medium', 'Low'];

const COLOR_PALETTE = [
  '#5B57D1',
  '#2F6FB0',
  '#B4700F',
  '#3F7D58',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#10B981',
  '#F59E0B'
];

export function JsonImportModal({ onClose }: { onClose: () => void }) {
  const { areas, projects, mainTasks, subtasks, dispatch } = useStore();
  const fileInputId = useId();

  // Step 1: Input, Step 2: Verification/Review
  const [step, setStep] = useState<'input' | 'verify'>('input');
  const [jsonText, setJsonText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);

  // Target Destination Fallback Selection (used when JSON doesn't specify an area/project/mainTask)
  const defaultAreaId = areas[0]?.id ?? '';
  const [targetAreaId, setTargetAreaId] = useState(defaultAreaId);

  const availableProjects = useMemo(
    () => projects.filter((p) => p.areaId === targetAreaId),
    [projects, targetAreaId]
  );
  const [targetProjectId, setTargetProjectId] = useState(availableProjects[0]?.id ?? '');

  const availableMainTasks = useMemo(
    () => mainTasks.filter((m) => m.projectId === targetProjectId),
    [mainTasks, targetProjectId]
  );
  const [targetMainTaskId, setTargetMainTaskId] = useState(
    availableMainTasks[0]?.id ?? INBOX_MAIN_TASK_ID
  );

  // Parsed subtasks state for verification
  const [parsedItems, setParsedItems] = useState<ParsedImportItem[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Update target project when area changes
  const handleAreaChange = (areaId: string) => {
    setTargetAreaId(areaId);
    const projs = projects.filter((p) => p.areaId === areaId);
    const firstProjId = projs[0]?.id ?? '';
    setTargetProjectId(firstProjId);
    const mains = mainTasks.filter((m) => m.projectId === firstProjId);
    setTargetMainTaskId(mains[0]?.id ?? INBOX_MAIN_TASK_ID);
  };

  // Update target main task when project changes
  const handleProjectChange = (projectId: string) => {
    setTargetProjectId(projectId);
    const mains = mainTasks.filter((m) => m.projectId === projectId);
    setTargetMainTaskId(mains[0]?.id ?? INBOX_MAIN_TASK_ID);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setJsonText(text);
      setParseError(null);
    };
    reader.onerror = () => {
      setParseError('Failed to read file.');
    };
    reader.readAsText(file);
  };

  const handleCopyClaudePrompt = () => {
    let structureText = '';
    areas.forEach((area) => {
      const areaProjects = projects.filter((p) => p.areaId === area.id);
      structureText += `📁 Area: "${area.name}"\n`;
      if (areaProjects.length === 0) {
        structureText += `  └─ (No projects yet)\n`;
      }
      areaProjects.forEach((proj) => {
        const projMains = mainTasks.filter((m) => m.projectId === proj.id);
        structureText += `  └─ 📂 Project: "${proj.name}"\n`;
        if (projMains.length === 0) {
          structureText += `      └─ (No main tasks yet)\n`;
        }
        projMains.forEach((main) => {
          structureText += `      └─ 📋 Main Task: "${main.name}"\n`;
        });
      });
    });

    const promptText = `I am planning my tasks in my task planner. Here is my current hierarchy:

${structureText}

Please break down my goals and generate subtasks for these (you can also suggest new areas, projects, or main tasks if needed).

Return ONLY a valid JSON array adhering strictly to this format:
[
  {
    "area": "Business",
    "project": "Boutique Website",
    "mainTask": "Homepage",
    "title": "Actionable subtask title",
    "description": "Optional details",
    "estimateMin": 30,
    "priority": "High",
    "status": "Not Started",
    "energy": "Medium",
    "tags": ["frontend"],
    "nextAction": "First small step",
    "plannedToday": true
  }
]

Allowed values:
- priority: "Critical" | "High" | "Medium" | "Low" (default: "Medium")
- status: "Not Started" | "In Progress" | "Paused" | "Completed" (default: "Not Started")
- energy: "High" | "Medium" | "Low" (default: "Medium")
- plannedToday: true | false (default: false)
- estimateMin: number (minutes, default: 30)
`;

    navigator.clipboard.writeText(promptText);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  // Helper to normalize flat or nested JSON into a single list of task objects
  const extractTasksFromParsed = (parsed: any): any[] => {
    if (!parsed) return [];

    // Helper to recursively traverse nested hierarchy:
    // [ { area: '...', projects: [ { project: '...', mainTasks: [ { mainTask: '...', tasks: [...] } ] } ] } ]
    const results: any[] = [];

    const traverse = (node: any, currentArea = '', currentProject = '', currentMainTask = '') => {
      if (!node) return;

      if (Array.isArray(node)) {
        node.forEach((item) => traverse(item, currentArea, currentProject, currentMainTask));
        return;
      }

      if (typeof node === 'object') {
        const areaName = node.areaName || node.area || currentArea;
        const projectName = node.projectName || node.project || currentProject;
        const mainTaskName = node.mainTaskName || node.mainTask || currentMainTask;

        // If this node represents a task itself (has a title)
        if (node.title) {
          results.push({
            ...node,
            areaName: areaName || currentArea,
            projectName: projectName || currentProject,
            mainTaskName: mainTaskName || currentMainTask
          });
          return;
        }

        // Check for nested children containers
        if (Array.isArray(node.projects)) {
          node.projects.forEach((p: any) => traverse(p, areaName, currentProject, currentMainTask));
        }
        if (Array.isArray(node.mainTasks) || Array.isArray(node.mains)) {
          const list = node.mainTasks || node.mains;
          list.forEach((m: any) => traverse(m, areaName, projectName, currentMainTask));
        }
        if (Array.isArray(node.subtasks) || Array.isArray(node.tasks)) {
          const list = node.subtasks || node.tasks;
          list.forEach((t: any) => traverse(t, areaName, projectName, mainTaskName));
        }
      }
    };

    traverse(parsed);
    return results;
  };

  const parseAndValidate = () => {
    setParseError(null);
    if (!jsonText.trim()) {
      setParseError('Please enter or upload JSON text first.');
      return;
    }

    let parsed: any;
    try {
      parsed = JSON.parse(jsonText.trim());
    } catch (err: any) {
      setParseError(`Invalid JSON format: ${err.message || 'Syntax error'}`);
      return;
    }

    const rawList = extractTasksFromParsed(parsed);

    if (rawList.length === 0) {
      setParseError(
        'Could not find any tasks in the JSON. Please provide an array of tasks with at least a "title" field.'
      );
      return;
    }

    // Default fallback names from selected dropdowns
    const fallbackAreaName = areas.find((a) => a.id === targetAreaId)?.name || 'Inbox';
    const fallbackProjectName =
      projects.find((p) => p.id === targetProjectId)?.name || 'General';
    const fallbackMainTaskName =
      mainTasks.find((m) => m.id === targetMainTaskId)?.name || 'General';

    // Map and validate each item
    const items: ParsedImportItem[] = rawList.map((item, index) => {
      const tempId = `temp-import-${index}-${Date.now()}`;
      if (!item || typeof item !== 'object') {
        return {
          id: tempId,
          selected: false,
          isValid: false,
          error: 'Item is not an object',
          title: `Item #${index + 1}`,
          description: '',
          estimateMin: 30,
          priority: 'Medium',
          status: 'Not Started',
          energy: 'Medium',
          tags: [],
          nextAction: '',
          plannedToday: false,
          areaName: fallbackAreaName,
          projectName: fallbackProjectName,
          mainTaskName: fallbackMainTaskName
        };
      }

      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const isValidTitle = title.length > 0;

      let estimateMin = 30;
      if (typeof item.estimateMin === 'number' && !isNaN(item.estimateMin) && item.estimateMin >= 0) {
        estimateMin = Math.round(item.estimateMin);
      } else if (typeof item.estimate === 'number') {
        estimateMin = Math.round(item.estimate);
      }

      const priority: Priority = VALID_PRIORITIES.includes(item.priority) ? item.priority : 'Medium';
      const status: Status = VALID_STATUSES.includes(item.status) ? item.status : 'Not Started';
      const energy: Energy = VALID_ENERGIES.includes(item.energy) ? item.energy : 'Medium';

      let tags: string[] = [];
      if (Array.isArray(item.tags)) {
        tags = item.tags.map((t: any) => String(t).trim()).filter(Boolean);
      } else if (typeof item.tags === 'string') {
        tags = item.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
      }

      const plannedToday = Boolean(item.plannedToday ?? item.today ?? false);

      const areaName = (item.areaName || item.area || fallbackAreaName).trim();
      const projectName = (item.projectName || item.project || fallbackProjectName).trim();
      const mainTaskName = (item.mainTaskName || item.mainTask || fallbackMainTaskName).trim();

      return {
        id: tempId,
        selected: isValidTitle,
        isValid: isValidTitle,
        error: isValidTitle ? undefined : 'Task title is required',
        title: title || `Untitled Task #${index + 1}`,
        description: typeof item.description === 'string' ? item.description.trim() : '',
        estimateMin,
        priority,
        status,
        energy,
        tags,
        nextAction: typeof item.nextAction === 'string' ? item.nextAction.trim() : '',
        plannedToday,
        areaName,
        projectName,
        mainTaskName
      };
    });

    setParsedItems(items);
    setStep('verify');
  };

  // Toggle selection in verify table
  const toggleSelect = (id: string) => {
    setParsedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const toggleSelectAll = (select: boolean) => {
    setParsedItems((prev) =>
      prev.map((item) => ({ ...item, selected: item.isValid ? select : false }))
    );
  };

  // Update item field during verification
  const updateItem = (id: string, patch: Partial<ParsedImportItem>) => {
    setParsedItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        const validTitle = updated.title.trim().length > 0;
        return {
          ...updated,
          isValid: validTitle,
          error: validTitle ? undefined : 'Task title is required'
        };
      })
    );
  };

  // Remove item from verification list
  const removeItem = (id: string) => {
    setParsedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Check if an Area, Project, or MainTask exists in current store
  const isAreaExisting = (name: string) =>
    areas.some((a) => a.name.toLowerCase() === name.trim().toLowerCase());

  const isProjectExisting = (areaName: string, projName: string) => {
    const area = areas.find((a) => a.name.toLowerCase() === areaName.trim().toLowerCase());
    if (!area) return false;
    return projects.some(
      (p) => p.areaId === area.id && p.name.toLowerCase() === projName.trim().toLowerCase()
    );
  };

  const isMainTaskExisting = (areaName: string, projName: string, mainName: string) => {
    const area = areas.find((a) => a.name.toLowerCase() === areaName.trim().toLowerCase());
    if (!area) return false;
    const proj = projects.find(
      (p) => p.areaId === area.id && p.name.toLowerCase() === projName.trim().toLowerCase()
    );
    if (!proj) return false;
    return mainTasks.some(
      (m) => m.projectId === proj.id && m.name.toLowerCase() === mainName.trim().toLowerCase()
    );
  };

  // Commit verified items to DB via store dispatch
  const handleConfirmImport = async () => {
    const selectedItems = parsedItems.filter((item) => item.selected && item.isValid);
    if (selectedItems.length === 0) return;

    setIsImporting(true);
    try {
      // Local caches to prevent creating duplicate areas/projects/mainTasks during this batch
      const areaMap = new Map<string, string>(); // lowerAreaName -> areaId
      areas.forEach((a) => areaMap.set(a.name.toLowerCase(), a.id));

      const projectMap = new Map<string, string>(); // `${areaId}:::${lowerProjName}` -> projectId
      projects.forEach((p) => projectMap.set(`${p.areaId}:::${p.name.toLowerCase()}`, p.id));

      const mainTaskMap = new Map<string, string>(); // `${projectId}:::${lowerMainName}` -> mainTaskId
      mainTasks.forEach((m) => mainTaskMap.set(`${m.projectId}:::${m.name.toLowerCase()}`, m.id));

      let currentOrder = subtasks.length;

      for (const item of selectedItems) {
        currentOrder += 1;

        const targetAreaName = item.areaName.trim() || 'Inbox';
        const targetProjName = item.projectName.trim() || 'General';
        const targetMainName = item.mainTaskName.trim() || 'General';

        // 1. Resolve or Create Area
        let areaId = areaMap.get(targetAreaName.toLowerCase());
        if (!areaId) {
          areaId = `a-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
          const randomColor = COLOR_PALETTE[areaMap.size % COLOR_PALETTE.length];
          await dispatch({
            type: 'ADD_AREA',
            area: { id: areaId, name: targetAreaName, color: randomColor }
          });
          areaMap.set(targetAreaName.toLowerCase(), areaId);
        }

        // 2. Resolve or Create Project
        const projKey = `${areaId}:::${targetProjName.toLowerCase()}`;
        let projectId = projectMap.get(projKey);
        if (!projectId) {
          projectId = `p-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
          const initialMainId = `m-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
          await dispatch({
            type: 'ADD_PROJECT',
            project: { id: projectId, areaId, name: targetProjName },
            mainTask: { id: initialMainId, projectId, name: targetMainName }
          });
          projectMap.set(projKey, projectId);
          // Register the auto-created main task as well
          mainTaskMap.set(`${projectId}:::${targetMainName.toLowerCase()}`, initialMainId);
        }

        // 3. Resolve or Create Main Task
        const mainKey = `${projectId}:::${targetMainName.toLowerCase()}`;
        let mainTaskId = mainTaskMap.get(mainKey);
        if (!mainTaskId) {
          mainTaskId = `m-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
          await dispatch({
            type: 'ADD_MAIN_TASK',
            mainTask: { id: mainTaskId, projectId, name: targetMainName }
          });
          mainTaskMap.set(mainKey, mainTaskId);
        }

        // 4. Create the Subtask in MongoDB / store
        const newSubtask: Subtask = {
          id: `s-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          mainTaskId,
          title: item.title.trim(),
          description: item.description,
          estimateMin: Math.max(0, item.estimateMin),
          priority: item.priority,
          status: item.status,
          tags: item.tags,
          deadline: null,
          energy: item.energy,
          context: '',
          nextAction: item.nextAction,
          checklist: [],
          plannedToday: item.plannedToday,
          order: currentOrder,
          workedMs: 0
        };

        await dispatch({ type: 'ADD_SUBTASK', subtask: newSubtask });
      }

      onClose();
    } catch (err: any) {
      console.error('Failed to import subtasks:', err);
      setParseError(`Import failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsImporting(false);
    }
  };

  const selectedCount = parsedItems.filter((i) => i.selected && i.isValid).length;
  const validCount = parsedItems.filter((i) => i.isValid).length;
  const invalidCount = parsedItems.filter((i) => !i.isValid).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-3 py-4 backdrop-blur-md"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Import Tasks from JSON">
      <div
        className="w-full max-w-[920px] max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121422]/95 backdrop-blur-2xl shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}>
        
        {/* MODAL HEADER */}
        <header className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 shrink-0 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 border border-violet-500/30 text-violet-300">
              <FileCodeIcon size={18} />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold text-slate-100 flex items-center gap-2">
                Import Tasks with Area, Project & Main Task
                {step === 'verify' && (
                  <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                    Step 2: Verification
                  </span>
                )}
              </h2>
              <p className="text-[12px] text-slate-400">
                {step === 'input'
                  ? 'Paste Claude AI output with Area, Project & Main Task or upload a JSON file.'
                  : 'Verify tasks, hierarchy destinations, and scheduling before committing to database.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.08] hover:text-slate-200 transition-colors">
            <XIcon size={16} />
          </button>
        </header>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {parseError && (
            <div className="flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-[13px] text-rose-300">
              <AlertCircleIcon size={16} className="shrink-0" />
              <p className="flex-1">{parseError}</p>
            </div>
          )}

          {step === 'input' ? (
            <>
              {/* CLAUDE AI PROMPT BANNER */}
              <div className="rounded-xl border border-violet-500/25 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-indigo-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-[0_0_20px_rgba(139,92,246,0.1)]">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/25 text-violet-300 shrink-0 mt-0.5">
                    <BotIcon size={18} />
                  </div>
                  <div>
                    <h4 className="text-[13px] font-semibold text-slate-100 flex items-center gap-1.5">
                      Prompt Claude AI
                      <span className="flex items-center gap-1 text-[10px] font-medium text-violet-300 bg-violet-500/20 px-1.5 py-0.5 rounded-md border border-violet-500/30">
                        <SparklesIcon size={10} /> Auto-Hierarchy
                      </span>
                    </h4>
                    <p className="text-[12px] text-slate-300 mt-0.5">
                      Copy your current Areas, Projects & Main Tasks into Claude's prompt so it generates subtasks directly into your structure.
                    </p>
                  </div>
                </div>

                <Button
                  onClick={handleCopyClaudePrompt}
                  variant="primary"
                  size="sm"
                  className="shrink-0 whitespace-nowrap gap-1.5 text-[12px]">
                  <CopyIcon size={13} />
                  {copiedPrompt ? 'Copied Prompt & Structure!' : 'Copy Claude Prompt'}
                </Button>
              </div>

              {/* JSON INPUT AREA */}
              <div>
                <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                  <label className="text-[13px] font-medium text-slate-200">
                    JSON Data
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setJsonText(SAMPLE_FLAT_JSON);
                        setParseError(null);
                      }}
                      className="text-[11px] text-violet-400 hover:text-violet-300 transition-colors">
                      Sample (Flat)
                    </button>
                    <span className="text-white/20">•</span>
                    <button
                      type="button"
                      onClick={() => {
                        setJsonText(SAMPLE_NESTED_JSON);
                        setParseError(null);
                      }}
                      className="text-[11px] text-violet-400 hover:text-violet-300 transition-colors">
                      Sample (Nested)
                    </button>
                    <span className="text-white/20">•</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(SAMPLE_FLAT_JSON);
                        setCopiedSample(true);
                        setTimeout(() => setCopiedSample(false), 2000);
                      }}
                      className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 transition-colors">
                      <CopyIcon size={11} />
                      {copiedSample ? 'Copied!' : 'Copy Sample'}
                    </button>
                    <span className="text-white/20">•</span>
                    <label
                      htmlFor={fileInputId}
                      className="cursor-pointer flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 transition-colors">
                      <FileUpIcon size={12} />
                      Upload File
                    </label>
                    <input
                      id={fileInputId}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <textarea
                  value={jsonText}
                  onChange={(e) => {
                    setJsonText(e.target.value);
                    if (parseError) setParseError(null);
                  }}
                  rows={10}
                  placeholder={`Paste JSON with area, project, and mainTask, e.g.:\n[\n  {\n    "area": "Business",\n    "project": "Boutique Website",\n    "mainTask": "Homepage",\n    "title": "Design hero banner",\n    "estimateMin": 30,\n    "priority": "High",\n    "plannedToday": true\n  }\n]`}
                  className={cn(
                    inputClass,
                    'w-full font-mono text-[12px] leading-relaxed p-3.5 bg-surface/90 border-white/[0.12] rounded-xl focus:border-violet-500/50 resize-y'
                  )}
                />
              </div>

              {/* DEFAULT DESTINATION FALLBACK */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="mb-2.5">
                  <h3 className="text-[12px] font-medium text-slate-200">
                    Fallback Destination
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Used only if a task in the JSON omits the <code className="text-violet-300">area</code>, <code className="text-violet-300">project</code>, or <code className="text-violet-300">mainTask</code> field.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Default Area
                    </label>
                    <Select
                      value={targetAreaId}
                      onChange={(e) => handleAreaChange(e.target.value)}
                      className="w-full text-[12px] bg-surface">
                      {areas.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Default Project
                    </label>
                    <Select
                      value={targetProjectId}
                      onChange={(e) => handleProjectChange(e.target.value)}
                      className="w-full text-[12px] bg-surface"
                      disabled={availableProjects.length === 0}>
                      {availableProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Default Main Task
                    </label>
                    <Select
                      value={targetMainTaskId}
                      onChange={(e) => setTargetMainTaskId(e.target.value)}
                      className="w-full text-[12px] bg-surface"
                      disabled={availableMainTasks.length === 0}>
                      {availableMainTasks.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* STEP 2: VERIFICATION & REVIEW TABLE */
            <div className="space-y-4">
              {/* VERIFICATION SUMMARY BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-medium text-slate-200">
                    {parsedItems.length} Tasks Detected
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                    <CheckCircle2Icon size={12} /> {validCount} Valid
                  </span>
                  {invalidCount > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/25 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                      <AlertCircleIcon size={12} /> {invalidCount} Invalid
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleSelectAll(true)}
                    className="text-[12px] h-7">
                    Select All
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleSelectAll(false)}
                    className="text-[12px] h-7">
                    Deselect All
                  </Button>
                </div>
              </div>

              {/* TASKS PREVIEW TABLE */}
              <div className="rounded-xl border border-white/[0.08] overflow-hidden bg-surface/50">
                <div className="max-h-[420px] overflow-y-auto divide-y divide-white/[0.06]">
                  {parsedItems.map((item) => {
                    const areaExists = isAreaExisting(item.areaName);
                    const projExists = isProjectExisting(item.areaName, item.projectName);
                    const mainExists = isMainTaskExisting(
                      item.areaName,
                      item.projectName,
                      item.mainTaskName
                    );

                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'p-3.5 transition-colors space-y-2.5',
                          !item.isValid && 'bg-rose-500/5',
                          item.selected && item.isValid && 'bg-violet-500/[0.04]'
                        )}>
                        {/* HIERARCHY PATH ROW */}
                        <div className="flex items-center justify-between text-[11px] flex-wrap gap-2 text-slate-400 border-b border-white/[0.04] pb-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="flex items-center gap-1 font-medium text-slate-300">
                              <LayersIcon size={11} className="text-violet-400" />
                              {item.areaName}
                              {!areaExists && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  New Area
                                </span>
                              )}
                            </span>
                            <span className="text-white/20">→</span>
                            <span className="flex items-center gap-1 font-medium text-slate-300">
                              <FolderIcon size={11} className="text-blue-400" />
                              {item.projectName}
                              {!projExists && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                  New Project
                                </span>
                              )}
                            </span>
                            <span className="text-white/20">→</span>
                            <span className="flex items-center gap-1 font-medium text-violet-300">
                              {item.mainTaskName}
                              {!mainExists && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  New Main Task
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Inline Destination Editor toggle if desired */}
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              title="Remove from import list">
                              <Trash2Icon size={13} />
                            </button>
                          </div>
                        </div>

                        {/* TASK DETAILS ROW */}
                        <div className="flex items-center gap-3">
                          {/* Checkbox */}
                          <input
                            type="checkbox"
                            checked={item.selected}
                            disabled={!item.isValid}
                            onChange={() => toggleSelect(item.id)}
                            className="h-4 w-4 rounded border-white/20 bg-white/5 text-violet-600 focus:ring-violet-500 focus:ring-offset-0 disabled:opacity-30 cursor-pointer shrink-0"
                          />

                          {/* Status / Validity icon */}
                          <div className="shrink-0" title={item.error || 'Valid task'}>
                            {item.isValid ? (
                              <CheckCircle2Icon size={16} className="text-emerald-400" />
                            ) : (
                              <AlertCircleIcon size={16} className="text-rose-400" />
                            )}
                          </div>

                          {/* Title input */}
                          <div className="flex-1 min-w-[200px]">
                            <input
                              value={item.title}
                              onChange={(e) => updateItem(item.id, { title: e.target.value })}
                              placeholder="Task title (required)"
                              className={cn(
                                inputClass,
                                'h-7 py-0 px-2 text-[12px] w-full bg-white/[0.04]',
                                !item.isValid && 'border-rose-500/50'
                              )}
                            />
                            {item.error && (
                              <span className="text-[10px] text-rose-400 mt-0.5 block">
                                {item.error}
                              </span>
                            )}
                          </div>

                          {/* Priority selector */}
                          <div className="w-[96px] shrink-0">
                            <Select
                              value={item.priority}
                              onChange={(e) =>
                                updateItem(item.id, { priority: e.target.value as Priority })
                              }
                              className="h-7 py-0 px-1.5 text-[11px] bg-white/[0.04]">
                              {VALID_PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </Select>
                          </div>

                          {/* Estimate Min input */}
                          <div className="flex items-center gap-1 shrink-0 w-[80px]">
                            <input
                              type="number"
                              min="0"
                              step="5"
                              value={item.estimateMin}
                              onChange={(e) =>
                                updateItem(item.id, {
                                  estimateMin: parseInt(e.target.value, 10) || 0
                                })
                              }
                              className={cn(
                                inputClass,
                                'h-7 py-0 px-1 text-[11px] text-right w-12 bg-white/[0.04]'
                              )}
                            />
                            <span className="text-[11px] text-slate-400">min</span>
                          </div>

                          {/* Planned Today toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              updateItem(item.id, { plannedToday: !item.plannedToday })
                            }
                            className={cn(
                              'flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all shrink-0',
                              item.plannedToday
                                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30 shadow-[0_0_8px_rgba(139,92,246,0.25)]'
                                : 'bg-white/[0.03] text-slate-400 hover:text-slate-200 border border-white/[0.06]'
                            )}
                            title={item.plannedToday ? 'Planned for Today' : 'Add to Today'}>
                            <SunIcon size={12} />
                            {item.plannedToday ? 'Today' : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* DESTINATION STATS */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-2.5 text-[12px] text-slate-300 flex items-center justify-between">
                <span>
                  Ready to import <span className="font-semibold text-violet-300">{selectedCount}</span> of {parsedItems.length} tasks
                </span>
                <span className="text-slate-400 text-[11px]">
                  Missing Areas, Projects & Main Tasks will be automatically created
                </span>
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <footer className="flex items-center justify-between border-t border-white/[0.08] px-6 py-4 shrink-0 bg-white/[0.02]">
          {step === 'input' ? (
            <>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" onClick={parseAndValidate}>
                Verify & Review ({jsonText.trim() ? 'Ready' : 'Empty'})
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() => setStep('input')}
                disabled={isImporting}>
                ← Back to Edit JSON
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={onClose} disabled={isImporting}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleConfirmImport}
                  disabled={selectedCount === 0 || isImporting}>
                  {isImporting
                    ? 'Creating Hierarchy & Tasks…'
                    : `Import & Save ${selectedCount} ${selectedCount === 1 ? 'Task' : 'Tasks'} to DB`}
                </Button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
