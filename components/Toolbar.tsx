"use client";

import { useState, useMemo } from "react";
import type { TimelineData, ViewFilters } from "@/lib/types";
import { extractAllLabels } from "@/lib/transform";

interface Props {
  data: TimelineData | null;
  isAdmin: boolean;
  syncing: boolean;
  filters: ViewFilters;
  pendingCount: number;
  lastSynced: string | null;
  onSync: () => void;
  onFilterChange: (f: ViewFilters) => void;
  onLoginClick: () => void;
  onLogout: () => void;
  onShowPending: () => void;
}

export function Toolbar({
  data, isAdmin, syncing, filters, pendingCount, lastSynced,
  onSync, onFilterChange, onLoginClick, onLogout, onShowPending,
}: Props) {
  const [showLabelFilter, setShowLabelFilter] = useState(false);
  const allLabels = useMemo(() => data ? extractAllLabels(data) : [], [data]);

  const toggleLabel = (label: string) => {
    const current = filters.labels;
    const updated = current.includes(label)
      ? current.filter(l => l !== label)
      : [...current, label];
    onFilterChange({ ...filters, labels: updated });
  };

  const lastSyncedText = lastSynced
    ? `Synced ${new Date(lastSynced).toLocaleTimeString()}`
    : "";

  return (
    <div className="sticky top-0 z-[200] bg-gantt-bg border-b border-gantt-border px-7 py-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-bold tracking-tight">
            <span className="text-gantt-accent">Project</span> Timeline
          </h1>
          <div className="flex items-center gap-3 mt-1 text-[10px] text-gantt-muted">
            <span>Powered by Linear</span>
            {lastSyncedText && <span className="text-gantt-dim">{lastSyncedText}</span>}
            {isAdmin && (
              <span className="px-1.5 py-0.5 bg-green-900/30 border border-green-700/30 rounded text-green-400 text-[9px]">
                Admin
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Search */}
          <input
            type="text"
            placeholder="Search issues..."
            value={filters.searchQuery}
            onChange={e => onFilterChange({ ...filters, searchQuery: e.target.value })}
            className="font-mono text-[10px] px-3 py-1.5 bg-gantt-surface border border-gantt-border rounded text-gantt-text placeholder-gantt-dim outline-none focus:border-gantt-accent w-40"
          />

          {/* Label filter */}
          <div className="relative">
            <button
              onClick={() => setShowLabelFilter(!showLabelFilter)}
              className={`font-mono text-[10px] px-3 py-1.5 border rounded transition-colors ${
                filters.labels.length > 0
                  ? "border-gantt-accent text-gantt-accent bg-gantt-accent/10"
                  : "border-gantt-border text-gantt-muted bg-gantt-surface hover:border-gantt-accent"
              }`}
            >
              Labels{filters.labels.length > 0 && ` (${filters.labels.length})`}
            </button>
            {showLabelFilter && (
              <div className="absolute right-0 top-full mt-1 bg-gantt-surface2 border border-gantt-border rounded-lg shadow-xl p-2 z-50 max-h-64 overflow-y-auto w-56">
                {filters.labels.length > 0 && (
                  <button onClick={() => onFilterChange({ ...filters, labels: [] })} className="w-full text-left px-2 py-1 text-[10px] text-red-400 hover:bg-gantt-surface rounded mb-1">
                    Clear all
                  </button>
                )}
                {allLabels.map(label => (
                  <label key={label} className="flex items-center gap-2 px-2 py-1 text-[10px] text-gantt-text hover:bg-gantt-surface rounded cursor-pointer">
                    <input type="checkbox" checked={filters.labels.includes(label)} onChange={() => toggleLabel(label)} className="rounded" />
                    {label}
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Pending changes badge */}
          {pendingCount > 0 && (
            <span className="font-mono text-[10px] px-2.5 py-1.5 bg-yellow-900/20 border border-yellow-700/30 rounded text-yellow-400">
              {pendingCount} pending
            </span>
          )}

          {/* Sync button */}
          <button
            onClick={onSync}
            disabled={syncing}
            className="font-mono text-[10px] px-3 py-1.5 border border-gantt-border bg-gantt-surface text-gantt-text rounded hover:border-gantt-accent transition-colors disabled:opacity-50"
          >
            {syncing ? (
              <span className="flex items-center gap-1.5">
                <span className="animate-spin w-3 h-3 border border-gantt-accent border-t-transparent rounded-full" />
                Syncing...
              </span>
            ) : (
              "⟳ Sync"
            )}
          </button>

          {/* Auth */}
          {isAdmin ? (
            <button onClick={onLogout} className="font-mono text-[10px] px-3 py-1.5 border border-gantt-border bg-gantt-surface text-gantt-muted rounded hover:text-red-400 hover:border-red-800 transition-colors">
              Logout
            </button>
          ) : (
            <button onClick={onLoginClick} className="font-mono text-[10px] px-3 py-1.5 border border-gantt-border bg-gantt-surface text-gantt-muted rounded hover:border-gantt-accent hover:text-gantt-accent transition-colors">
              Admin
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
