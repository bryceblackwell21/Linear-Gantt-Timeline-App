// ══════════════════════════════════════════════
// Data types mirroring Linear's hierarchy:
// Initiative → Project → Milestone → Issue
// with Labels as cross-cutting grouping
// ══════════════════════════════════════════════

export interface TimelineIssue {
  id: string;
  identifier: string; // e.g. "MAT-45"
  title: string;
  description?: string;
  url: string;
  status: string;
  priority: { value: number; name: string };
  labels: string[];
  assignee?: string;
  dueDate: string | null;
  startDate: string | null;
  completedAt: string | null;
  milestoneId: string | null;
  milestoneName: string | null;
  projectId: string;
}

export interface TimelineMilestone {
  id: string;
  name: string;
  description?: string;
  targetDate: string | null;
  progress: string;
  color: string; // user-customizable
  issues: TimelineIssue[];
  // Issues grouped by label for sub-headers
  labelGroups: { label: string; issues: TimelineIssue[] }[];
}

export interface TimelineProject {
  id: string;
  name: string;
  description?: string;
  url: string;
  startDate: string | null;
  targetDate: string | null;
  status: string;
  lead?: string;
  color: string;
  milestones: TimelineMilestone[];
  // Issues not assigned to any milestone
  unmilestonedIssues: TimelineIssue[];
}

export interface TimelineInitiative {
  id: string;
  name: string;
  description?: string;
  url: string;
  color: string;
  projects: TimelineProject[];
}

export interface TimelineData {
  initiatives: TimelineInitiative[];
  // Projects not under any initiative
  standaloneProjects: TimelineProject[];
  lastSyncedAt: string;
}

// ── UI State Types ──

export interface CollapsedState {
  [key: string]: boolean; // key = "init:{id}" | "proj:{id}" | "ms:{id}" | "label:{msId}:{label}"
}

export interface ColorOverrides {
  [key: string]: string; // key = "ms:{id}" | "proj:{id}" | "init:{id}"
}

export interface PendingChange {
  issueId: string;
  issueIdentifier: string;
  issueTitle: string;
  field: "dueDate" | "startDate" | "milestone";
  oldValue: string | null;
  newValue: string | null;
  timestamp: string;
}

export interface ViewFilters {
  labels: string[]; // empty = show all
  searchQuery: string;
}
