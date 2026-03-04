import type {
  TimelineData,
  TimelineInitiative,
  TimelineProject,
  TimelineMilestone,
  TimelineIssue,
} from "./types";

// ══════════════════════════════════════════════
// Transforms flat Linear API responses into
// the nested Initiative → Project → Milestone → Issue tree
// with label sub-grouping within milestones
// ══════════════════════════════════════════════

// Default milestone colors (rotating palette)
const MILESTONE_COLORS = [
  "#f472b6", "#fb923c", "#a78bfa", "#34d399", "#f87171",
  "#38bdf8", "#facc15", "#c084fc", "#2dd4bf", "#fb7185",
];

interface RawInitiative {
  id: string;
  name: string;
  description?: string;
  url: string;
  color: string;
  projectIds: string[];
}

interface RawProject {
  id: string;
  name: string;
  description?: string;
  url: string;
  startDate: string | null;
  targetDate: string | null;
  status: string;
  lead?: string;
  color: string;
  milestones: RawMilestone[];
  issues: TimelineIssue[];
}

interface RawMilestone {
  id: string;
  name: string;
  description?: string;
  targetDate: string | null;
  progress: string;
  sortOrder: number;
}

export function transformToTimeline(
  rawInitiatives: RawInitiative[],
  rawProjects: RawProject[]
): TimelineData {
  // Track which projects are claimed by initiatives
  const claimedProjectIds = new Set<string>();
  rawInitiatives.forEach((init) =>
    init.projectIds.forEach((id) => claimedProjectIds.add(id))
  );

  // Build project map
  const projectMap = new Map<string, TimelineProject>();
  for (const proj of rawProjects) {
    projectMap.set(proj.id, buildProject(proj));
  }

  // Build initiatives
  const initiatives: TimelineInitiative[] = rawInitiatives.map((init) => ({
    id: init.id,
    name: init.name,
    description: init.description,
    url: init.url,
    color: init.color,
    projects: init.projectIds
      .map((pid) => projectMap.get(pid))
      .filter(Boolean) as TimelineProject[],
  }));

  // Standalone projects (not in any initiative)
  const standaloneProjects = rawProjects
    .filter((p) => !claimedProjectIds.has(p.id))
    .map((p) => projectMap.get(p.id)!)
    .filter(Boolean);

  return {
    initiatives,
    standaloneProjects,
    lastSyncedAt: new Date().toISOString(),
  };
}

function buildProject(raw: RawProject): TimelineProject {
  // Sort milestones by target date then sort order
  const sortedMilestones = [...raw.milestones].sort((a, b) => {
    if (a.targetDate && b.targetDate)
      return a.targetDate.localeCompare(b.targetDate);
    if (a.targetDate) return -1;
    if (b.targetDate) return 1;
    return a.sortOrder - b.sortOrder;
  });

  // Group issues by milestone
  const issuesByMilestone = new Map<string, TimelineIssue[]>();
  const unmilestonedIssues: TimelineIssue[] = [];

  for (const issue of raw.issues) {
    if (issue.milestoneId) {
      const list = issuesByMilestone.get(issue.milestoneId) || [];
      list.push(issue);
      issuesByMilestone.set(issue.milestoneId, list);
    } else {
      unmilestonedIssues.push(issue);
    }
  }

  // Build milestone objects with label sub-groups
  const milestones: TimelineMilestone[] = sortedMilestones.map((ms, idx) => {
    const msIssues = issuesByMilestone.get(ms.id) || [];
    // Sort issues by start date, then due date
    msIssues.sort((a, b) => {
      const aStart = a.startDate || a.dueDate || "9999";
      const bStart = b.startDate || b.dueDate || "9999";
      return aStart.localeCompare(bStart);
    });

    return {
      id: ms.id,
      name: ms.name,
      description: ms.description,
      targetDate: ms.targetDate,
      progress: ms.progress,
      color: MILESTONE_COLORS[idx % MILESTONE_COLORS.length],
      issues: msIssues,
      labelGroups: groupByLabel(msIssues),
    };
  });

  return {
    id: raw.id,
    name: raw.name,
    description: raw.description,
    url: raw.url,
    startDate: raw.startDate,
    targetDate: raw.targetDate,
    status: raw.status,
    lead: raw.lead,
    color: raw.color,
    milestones,
    unmilestonedIssues,
  };
}

function groupByLabel(
  issues: TimelineIssue[]
): { label: string; issues: TimelineIssue[] }[] {
  const groups = new Map<string, TimelineIssue[]>();

  for (const issue of issues) {
    // Use the first label as the grouping key, or "Uncategorized"
    const label = issue.labels[0] || "Uncategorized";
    const list = groups.get(label) || [];
    list.push(issue);
    groups.set(label, list);
  }

  // Sort groups: named labels first (alphabetical), Uncategorized last
  return Array.from(groups.entries())
    .sort(([a], [b]) => {
      if (a === "Uncategorized") return 1;
      if (b === "Uncategorized") return -1;
      return a.localeCompare(b);
    })
    .map(([label, issues]) => ({ label, issues }));
}

// ── EXTRACT ALL UNIQUE LABELS ──

export function extractAllLabels(data: TimelineData): string[] {
  const labels = new Set<string>();
  const addFromProject = (proj: TimelineProject) => {
    proj.milestones.forEach((ms) =>
      ms.issues.forEach((i) => i.labels.forEach((l) => labels.add(l)))
    );
    proj.unmilestonedIssues.forEach((i) =>
      i.labels.forEach((l) => labels.add(l))
    );
  };

  data.initiatives.forEach((init) => init.projects.forEach(addFromProject));
  data.standaloneProjects.forEach(addFromProject);

  return Array.from(labels).sort();
}

// ── COMPUTE TIMELINE BOUNDS ──

export function computeTimelineBounds(data: TimelineData): {
  start: Date;
  end: Date;
} {
  const todayStr = new Date().toISOString().slice(0, 10);

  const addMonths = (dateStr: string, months: number) => {
    const d = new Date(dateStr);
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  };

  // Always include today in the range
  let earliest = todayStr;
  let latest = todayStr;

  const checkProject = (proj: TimelineProject) => {
    const effectiveStart = proj.startDate || todayStr;
    const effectiveEnd = proj.targetDate || addMonths(effectiveStart, 12);
    if (effectiveStart < earliest) earliest = effectiveStart;
    if (effectiveEnd > latest) latest = effectiveEnd;
    proj.milestones.forEach((ms) => {
      if (ms.targetDate && ms.targetDate > latest) latest = ms.targetDate;
      ms.issues.forEach((i) => {
        if (i.startDate && i.startDate < earliest) earliest = i.startDate;
        if (i.dueDate && i.dueDate > latest) latest = i.dueDate;
      });
    });
  };

  data.initiatives.forEach((init) => init.projects.forEach(checkProject));
  data.standaloneProjects.forEach(checkProject);

  // Add padding: 1 week before, 2 weeks after
  const start = new Date(earliest);
  start.setDate(start.getDate() - 7);
  const end = new Date(latest);
  end.setDate(end.getDate() + 14);

  return { start, end };
}
