"use client";

import { useRef, useCallback, useMemo, useEffect } from "react";
import type { TimelineData, CollapsedState, ColorOverrides, ViewFilters, PendingChange, TimelineInitiative, TimelineProject, TimelineMilestone, TimelineIssue } from "@/lib/types";
import { computeTimelineBounds } from "@/lib/transform";

const DAY_W = 5.5;
const ROW_H = 26;
const MS_ROW_H = 34;
const PHASE_H = 16;
const HEADER_H = 40;

interface Props {
  data: TimelineData;
  collapsed: CollapsedState;
  colorOverrides: ColorOverrides;
  filters: ViewFilters;
  isAdmin: boolean;
  leftWidth: number;
  pendingChanges: PendingChange[];
  onToggleCollapse: (key: string) => void;
  onColorChange: (key: string, color: string) => void;
  onDateChange: (change: PendingChange) => void;
  onLeftWidthChange: (w: number) => void;
}

export function GanttChart({
  data, collapsed, colorOverrides, filters, isAdmin, leftWidth,
  pendingChanges, onToggleCollapse, onColorChange, onDateChange, onLeftWidthChange,
}: Props) {
  const resizeRef = useRef<{ startX: number; startW: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const bounds = useMemo(() => computeTimelineBounds(data), [data]);
  const totalDays = (bounds.end.getTime() - bounds.start.getTime()) / 864e5;
  const chartW = totalDays * DAY_W;

  const dayX = useCallback((dateStr: string) => {
    return ((new Date(dateStr).getTime() - bounds.start.getTime()) / 864e5) * DAY_W;
  }, [bounds]);

  const barW = useCallback((start: string, end: string) => {
    return Math.max(((new Date(end).getTime() - new Date(start).getTime()) / 864e5) * DAY_W, 4);
  }, []);

  // Months for header
  const months = useMemo(() => {
    const ms: { label: string; year: number; width: number }[] = [];
    const d = new Date(bounds.start);
    while (d < bounds.end) {
      const y = d.getFullYear(), m = d.getMonth();
      const s = new Date(Math.max(d.getTime(), bounds.start.getTime()));
      const e = new Date(Math.min(new Date(y, m + 1, 1).getTime(), bounds.end.getTime()));
      ms.push({ label: s.toLocaleDateString("en-US", { month: "short" }), year: y, width: ((e.getTime() - s.getTime()) / 864e5) * DAY_W });
      d.setTime(new Date(y, m + 1, 1).getTime());
    }
    return ms;
  }, [bounds]);

  // Week lines
  const weekLines = useMemo(() => {
    const lines: number[] = [];
    const d = new Date(bounds.start);
    while (d < bounds.end) {
      if (d.getDay() === 1) lines.push(((d.getTime() - bounds.start.getTime()) / 864e5) * DAY_W);
      d.setDate(d.getDate() + 1);
    }
    return lines;
  }, [bounds]);

  // Today line
  const todayX = useMemo(() => {
    const now = new Date();
    return ((now.getTime() - bounds.start.getTime()) / 864e5) * DAY_W;
  }, [bounds]);

  // Filter issues
  const filterIssue = useCallback((issue: TimelineIssue) => {
    if (filters.labels.length > 0 && !issue.labels.some(l => filters.labels.includes(l))) return false;
    if (filters.searchQuery && !issue.title.toLowerCase().includes(filters.searchQuery.toLowerCase()) && !issue.identifier.toLowerCase().includes(filters.searchQuery.toLowerCase())) return false;
    return true;
  }, [filters]);

  // Get effective color (override or default)
  const getColor = useCallback((key: string, defaultColor: string) => {
    return colorOverrides[key] || defaultColor;
  }, [colorOverrides]);

  // Pending date for an issue
  const getPendingValue = useCallback((issueId: string, field: string): string | null => {
    const change = pendingChanges.find(c => c.issueId === issueId && c.field === field);
    return change ? change.newValue : null;
  }, [pendingChanges]);

  const getEffectiveDate = useCallback((issue: TimelineIssue, field: "startDate" | "dueDate"): string | null => {
    return getPendingValue(issue.id, field === "dueDate" ? "dueDate" : "startDate") ?? issue[field];
  }, [getPendingValue]);

  // Scroll right panel so today is visible near the left edge
  const scrollToToday = useCallback(() => {
    if (!scrollRef.current) return;
    const offset = Math.max(0, todayX - 120);
    scrollRef.current.scrollLeft = offset;
  }, [todayX]);

  // Auto-scroll to today on mount
  useEffect(() => {
    scrollToToday();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resize handler
  const onResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startW: leftWidth };
    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      const newW = Math.max(350, Math.min(1000, resizeRef.current.startW + (ev.clientX - resizeRef.current.startX)));
      onLeftWidthChange(newW);
    };
    const onUp = () => {
      resizeRef.current = null;
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  }, [leftWidth, onLeftWidthChange]);

  // Build rows — left and right rendered in sync
  function renderIssueRow(issue: TimelineIssue, msColor: string, depth: number) {
    if (!filterIssue(issue)) return null;
    const start = getEffectiveDate(issue, "startDate");
    const end = getEffectiveDate(issue, "dueDate");
    const hasPending = pendingChanges.some(c => c.issueId === issue.id);

    return {
      left: (
        <div key={`l-${issue.id}`} className="flex items-center gap-1.5 h-[26px] text-[10px] text-gray-400 hover:bg-gantt-surface transition-colors group" style={{ paddingLeft: depth * 16 + 12, paddingRight: 8 }}>
          <span className="font-mono text-[8px] text-gantt-dim w-[46px] shrink-0">{issue.identifier}</span>
          <span className="flex-1 truncate min-w-0">{issue.title}</span>
          {hasPending && <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 shrink-0" title="Pending change" />}
          {isAdmin && start && end ? (
            <span className="flex items-center gap-1 shrink-0">
              <input type="date" value={start} onChange={(e) => onDateChange({ issueId: issue.id, issueIdentifier: issue.identifier, issueTitle: issue.title, field: "startDate", oldValue: issue.startDate, newValue: e.target.value, timestamp: new Date().toISOString() })} onClick={e => e.stopPropagation()} className="font-mono text-[8px] text-gantt-muted bg-transparent border border-transparent rounded px-0.5 w-[86px] cursor-pointer outline-none focus:border-gantt-accent" />
              <span className="text-gantt-dim text-[8px]">→</span>
              <input type="date" value={end} onChange={(e) => onDateChange({ issueId: issue.id, issueIdentifier: issue.identifier, issueTitle: issue.title, field: "dueDate", oldValue: issue.dueDate, newValue: e.target.value, timestamp: new Date().toISOString() })} onClick={e => e.stopPropagation()} className="font-mono text-[8px] text-gantt-muted bg-transparent border border-transparent rounded px-0.5 w-[86px] cursor-pointer outline-none focus:border-gantt-accent" />
            </span>
          ) : (
            start && end && <span className="font-mono text-[8px] text-gantt-dim shrink-0">{start.slice(5)} → {end.slice(5)}</span>
          )}
        </div>
      ),
      right: (
        <div key={`r-${issue.id}`} className="h-[26px] relative">
          {start && end && (
            <div
              className="absolute top-[5px] h-4 rounded cursor-pointer transition-all hover:opacity-100 hover:scale-y-150"
              style={{ left: dayX(start), width: barW(start, end), background: msColor, opacity: hasPending ? 0.85 : 0.55 }}
              title={`${issue.identifier}: ${issue.title}\n${start} → ${end}`}
            />
          )}
        </div>
      ),
    };
  }

  function renderMilestone(ms: TimelineMilestone, projColor: string, depth: number) {
    const key = `ms:${ms.id}`;
    const isC = collapsed[key];
    const color = getColor(key, ms.color);
    const filteredIssues = ms.issues.filter(filterIssue);
    if (filteredIssues.length === 0 && filters.labels.length > 0) return [];

    const rows: { left: React.ReactNode; right: React.ReactNode }[] = [];

    // Milestone header row
    rows.push({
      left: (
        <div key={`l-ms-${ms.id}`} className="flex items-center gap-1.5 h-[34px] cursor-pointer select-none" style={{ paddingLeft: depth * 16 + 8, background: `${color}08` }} onClick={() => onToggleCollapse(key)}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="#6b7280" style={{ transform: isC ? "rotate(-90deg)" : "none", transition: "transform 0.15s", flexShrink: 0 }}><path d="M4.5 5.5l3.5 4 3.5-4z" /></svg>
          {isAdmin ? (
            <input type="color" value={color} onChange={e => { e.stopPropagation(); onColorChange(key, e.target.value); }} onClick={e => e.stopPropagation()} className="w-3 h-3 shrink-0" />
          ) : (
            <div className="w-2 h-2 rounded-sm shrink-0" style={{ background: color }} />
          )}
          <span className="font-semibold text-[11px] flex-1 truncate">{ms.name}</span>
          <span className="font-mono text-[9px] text-gantt-muted shrink-0">{ms.targetDate?.slice(5) || "No date"}</span>
          <span className="text-[8px] text-gantt-dim shrink-0 ml-1">({filteredIssues.length})</span>
        </div>
      ),
      right: (
        <div key={`r-ms-${ms.id}`} className="h-[34px] relative">
          {ms.targetDate && (
            <>
              <div className="absolute top-[11px] h-3 rounded-sm" style={{ left: dayX(ms.targetDate) - 60, width: 60, background: color, opacity: 0.12 }} />
              <div className="absolute top-1/2 w-2.5 h-2.5 z-10" style={{ left: dayX(ms.targetDate), transform: "translate(-50%, -50%) rotate(45deg)", background: color, border: `2px solid ${color}` }} />
            </>
          )}
        </div>
      ),
    });

    // Issue rows (grouped by label)
    if (!isC) {
      const labelGroups = new Map<string, TimelineIssue[]>();
      for (const issue of filteredIssues) {
        const label = issue.labels[0] || "Uncategorized";
        const list = labelGroups.get(label) || [];
        list.push(issue);
        labelGroups.set(label, list);
      }

      for (const [label, groupIssues] of labelGroups) {
        // Label sub-header
        if (labelGroups.size > 1 || label !== "Uncategorized") {
          rows.push({
            left: <div key={`l-lbl-${ms.id}-${label}`} className="text-[8px] text-gantt-accent uppercase tracking-widest font-semibold opacity-60" style={{ paddingLeft: (depth + 1) * 16 + 12, paddingTop: 4, paddingBottom: 1 }}>{label}</div>,
            right: <div key={`r-lbl-${ms.id}-${label}`} className="h-[16px]" />,
          });
        }

        for (const issue of groupIssues) {
          const row = renderIssueRow(issue, color, depth + 1);
          if (row) rows.push(row);
        }
      }
    }

    return rows;
  }

  function renderProject(proj: TimelineProject, depth: number) {
    const key = `proj:${proj.id}`;
    const isC = collapsed[key];
    const color = getColor(key, proj.color);
    const rows: { left: React.ReactNode; right: React.ReactNode }[] = [];

    rows.push({
      left: (
        <div key={`l-proj-${proj.id}`} className="flex items-center gap-1.5 h-[34px] cursor-pointer select-none border-b border-gantt-border" style={{ paddingLeft: depth * 16 + 4 }} onClick={() => onToggleCollapse(key)}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="#6b7280" style={{ transform: isC ? "rotate(-90deg)" : "none", transition: "transform 0.15s" }}><path d="M4.5 5.5l3.5 4 3.5-4z" /></svg>
          {isAdmin ? (
            <input type="color" value={color} onChange={e => { e.stopPropagation(); onColorChange(key, e.target.value); }} onClick={e => e.stopPropagation()} className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: color }} />
          )}
          <span className="font-bold text-[12px] flex-1 truncate">{proj.name}</span>
          <span className="font-mono text-[9px] text-gantt-muted shrink-0">{proj.status}</span>
          {proj.targetDate && <span className="font-mono text-[9px] text-gantt-dim shrink-0 ml-2">{proj.targetDate.slice(5)}</span>}
        </div>
      ),
      right: (
        <div key={`r-proj-${proj.id}`} className="h-[34px] relative border-b border-gantt-border">
          {proj.startDate && proj.targetDate && (
            <div className="absolute top-[11px] h-3 rounded-sm" style={{ left: dayX(proj.startDate), width: barW(proj.startDate, proj.targetDate), background: color, opacity: 0.08 }} />
          )}
        </div>
      ),
    });

    if (!isC) {
      for (const ms of proj.milestones) {
        rows.push(...renderMilestone(ms, color, depth + 1));
      }
    }

    return rows;
  }

  function renderInitiative(init: TimelineInitiative) {
    const key = `init:${init.id}`;
    const isC = collapsed[key];
    const color = getColor(key, init.color);
    const rows: { left: React.ReactNode; right: React.ReactNode }[] = [];

    rows.push({
      left: (
        <div key={`l-init-${init.id}`} className="flex items-center gap-2 h-[38px] cursor-pointer select-none border-b border-gantt-border bg-gantt-surface/50" style={{ paddingLeft: 8 }} onClick={() => onToggleCollapse(key)}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="#9ca3af" style={{ transform: isC ? "rotate(-90deg)" : "none", transition: "transform 0.15s" }}><path d="M4.5 5.5l3.5 4 3.5-4z" /></svg>
          {isAdmin ? (
            <input type="color" value={color} onChange={e => { e.stopPropagation(); onColorChange(key, e.target.value); }} onClick={e => e.stopPropagation()} className="w-4 h-4 shrink-0" />
          ) : (
            <div className="w-3 h-3 rounded shrink-0" style={{ background: color }} />
          )}
          <span className="font-bold text-[13px] flex-1 truncate">{init.name}</span>
          <span className="text-[9px] text-gantt-dim shrink-0 mr-3">{init.projects.length} projects</span>
        </div>
      ),
      right: (
        <div key={`r-init-${init.id}`} className="h-[38px] border-b border-gantt-border bg-gantt-surface/30" />
      ),
    });

    if (!isC) {
      for (const proj of init.projects) {
        rows.push(...renderProject(proj, 1));
      }
    }

    return rows;
  }

  // Build all rows
  const allRows = useMemo(() => {
    const rows: { left: React.ReactNode; right: React.ReactNode }[] = [];
    for (const init of data.initiatives) {
      rows.push(...renderInitiative(init));
    }
    for (const proj of data.standaloneProjects) {
      rows.push(...renderProject(proj, 0));
    }
    return rows;
  }, [data, collapsed, colorOverrides, filters, isAdmin, pendingChanges]);

  return (
    <div className="flex h-full overflow-hidden">
      {/* LEFT PANEL — sticky, resizable */}
      <div className="shrink-0 border-r border-gantt-border relative overflow-y-auto" style={{ width: leftWidth }}>
        {/* Header */}
        <div className="sticky top-0 z-20 bg-gantt-bg h-[40px] flex items-center px-3.5 border-b border-gantt-border">
          <span className="font-mono text-[9px] text-gantt-muted uppercase tracking-widest font-semibold">Timeline Hierarchy</span>
          <button
            onClick={scrollToToday}
            className="ml-auto font-mono text-[9px] text-gantt-accent uppercase tracking-widest font-semibold px-2 py-1 rounded border border-gantt-accent/40 hover:border-gantt-accent hover:bg-gantt-accent/10 transition-colors"
          >
            Today
          </button>
        </div>
        {/* Rows */}
        <div>{allRows.map(r => r.left)}</div>
        {/* Resize handle */}
        <div className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-gantt-accent/30 active:bg-gantt-accent/50 z-30" onMouseDown={onResizeStart} />
      </div>

      {/* RIGHT PANEL — horizontal scroll */}
      <div className="flex-1 overflow-x-auto overflow-y-auto" ref={scrollRef}>
        <div style={{ width: chartW, minWidth: "100%" }}>
          {/* Month headers */}
          <div className="sticky top-0 z-20 bg-gantt-bg flex h-[40px] border-b border-gantt-border relative">
            {months.map((m, i) => (
              <div key={i} className="flex flex-col justify-center px-2 border-r border-gantt-border shrink-0" style={{ width: m.width }}>
                <span className="text-[11px] font-semibold">{m.label}</span>
                <span className="text-[8px] text-gantt-dim">{m.year}</span>
              </div>
            ))}
            {/* TODAY marker pinned in the header */}
            {todayX >= 0 && todayX <= chartW && (
              <div className="absolute top-0 h-full w-0.5 bg-gantt-accent pointer-events-none z-10" style={{ left: todayX }}>
                <span className="absolute top-1 left-1 font-mono text-[7px] text-gantt-accent tracking-widest font-bold whitespace-nowrap">TODAY</span>
              </div>
            )}
          </div>
          {/* Chart body */}
          <div className="relative">
            {/* Week grid lines */}
            {weekLines.map((x, i) => (
              <div key={i} className="absolute top-0 w-px bg-gantt-border/30 pointer-events-none" style={{ left: x, height: 99999 }} />
            ))}
            {/* Today line */}
            {todayX >= 0 && todayX <= chartW && (
              <div className="absolute top-0 w-0.5 bg-gantt-accent z-10 pointer-events-none" style={{ left: todayX, height: 99999 }} />
            )}
            {/* Rows */}
            {allRows.map(r => r.right)}
          </div>
        </div>
      </div>
    </div>
  );
}
