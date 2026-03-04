"use client";

import type { PendingChange } from "@/lib/types";

interface Props {
  changes: PendingChange[];
  onRemove: (index: number) => void;
  onCommit: () => void;
  onDiscard: () => void;
}

export function PendingChangesPanel({ changes, onRemove, onCommit, onDiscard }: Props) {
  return (
    <div className="sticky bottom-0 z-[150] bg-gantt-surface2 border-t border-yellow-700/30 px-7 py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
          <span className="text-[11px] font-semibold text-yellow-300">
            {changes.length} pending change{changes.length !== 1 ? "s" : ""}
          </span>
          <span className="text-[9px] text-gantt-dim">Review before pushing to Linear</span>
        </div>
        <div className="flex gap-2">
          <button onClick={onDiscard} className="font-mono text-[10px] px-3 py-1.5 border border-gantt-border bg-gantt-surface text-gantt-muted rounded hover:text-red-400 hover:border-red-800 transition-colors">
            Discard All
          </button>
          <button onClick={onCommit} className="font-mono text-[10px] px-3 py-1.5 border border-green-700/40 bg-green-900/20 text-green-400 rounded hover:bg-green-900/40 transition-colors">
            Commit to Linear →
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {changes.map((change, i) => (
          <div key={`${change.issueId}-${change.field}-${i}`} className="flex items-center gap-2 bg-gantt-bg border border-gantt-border rounded px-2.5 py-1.5 shrink-0">
            <span className="font-mono text-[9px] text-gantt-dim">{change.issueIdentifier}</span>
            <span className="text-[9px] text-gantt-muted truncate max-w-[120px]">{change.issueTitle}</span>
            <span className="font-mono text-[8px] text-yellow-400/70">
              {change.field}: {change.oldValue?.slice(5) || "—"} → {change.newValue?.slice(5) || "—"}
            </span>
            <button onClick={() => onRemove(i)} className="text-gantt-dim hover:text-red-400 text-[10px] transition-colors">✕</button>
          </div>
        ))}
      </div>
    </div>
  );
}
