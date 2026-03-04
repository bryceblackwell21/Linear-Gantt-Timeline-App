"use client";

import { useState, useEffect } from "react";
import type { TimelineData, PendingChange, CollapsedState, ColorOverrides, ViewFilters } from "@/lib/types";
import { GanttChart } from "@/components/GanttChart";
import { Toolbar } from "@/components/Toolbar";
import { LoginModal } from "@/components/LoginModal";
import { PendingChangesPanel } from "@/components/PendingChangesPanel";

export default function Home() {
  const [data, setData] = useState<TimelineData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([]);
  const [collapsed, setCollapsed] = useState<CollapsedState>({});
  const [colorOverrides, setColorOverrides] = useState<ColorOverrides>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage?.getItem("timeline_colors");
      return saved ? JSON.parse(saved) : {};
    }
    return {};
  });
  const [filters, setFilters] = useState<ViewFilters>({ labels: [], searchQuery: "" });
  const [leftWidth, setLeftWidth] = useState(520);

  // Check auth status on mount
  useEffect(() => {
    fetch("/api/auth/status").then(r => r.json()).then(d => setIsAdmin(d.isAdmin)).catch(() => {});
    syncData(false);
  }, []);

  // Persist color overrides
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage?.setItem("timeline_colors", JSON.stringify(colorOverrides));
    }
  }, [colorOverrides]);

  async function syncData(force: boolean) {
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/linear/sync?force=${force}`);
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      setData(json.data);
    } catch (err: any) {
      setError(err.message || "Failed to sync");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }

  function addPendingChange(change: PendingChange) {
    setPendingChanges(prev => {
      // Replace existing change for same issue+field
      const existing = prev.findIndex(c => c.issueId === change.issueId && c.field === change.field);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = change;
        return updated;
      }
      return [...prev, change];
    });
  }

  function removePendingChange(index: number) {
    setPendingChanges(prev => prev.filter((_, i) => i !== index));
  }

  async function commitChanges() {
    if (pendingChanges.length === 0) return;
    try {
      const res = await fetch("/api/linear/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          changes: pendingChanges.map(c => ({
            issueId: c.issueId,
            field: c.field,
            newValue: c.newValue,
          })),
        }),
      });
      if (!res.ok) throw new Error("Failed to commit changes");
      const json = await res.json();
      if (json.allSucceeded) {
        setPendingChanges([]);
        await syncData(true);
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function handleLogin(password: string) {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setIsAdmin(true);
      setShowLogin(false);
    } else {
      throw new Error("Invalid password");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth", { method: "DELETE" });
    setIsAdmin(false);
  }

  function toggleCollapse(key: string) {
    setCollapsed(prev => ({ ...prev, [key]: !prev[key] }));
  }

  function setColor(key: string, color: string) {
    setColorOverrides(prev => ({ ...prev, [key]: color }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-gantt-accent border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gantt-muted text-sm">Syncing with Linear...</p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={() => syncData(true)} className="px-4 py-2 bg-gantt-surface border border-gantt-border rounded text-sm hover:border-gantt-accent transition-colors">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Toolbar
        data={data}
        isAdmin={isAdmin}
        syncing={syncing}
        filters={filters}
        pendingCount={pendingChanges.length}
        lastSynced={data?.lastSyncedAt || null}
        onSync={() => syncData(true)}
        onFilterChange={setFilters}
        onLoginClick={() => setShowLogin(true)}
        onLogout={handleLogout}
        onShowPending={() => {/* handled by PendingChangesPanel visibility */}}
      />

      {error && (
        <div className="px-7 py-2 bg-red-900/20 border-b border-red-800/30 text-red-400 text-xs">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        {data && (
          <GanttChart
            data={data}
            collapsed={collapsed}
            colorOverrides={colorOverrides}
            filters={filters}
            isAdmin={isAdmin}
            leftWidth={leftWidth}
            onToggleCollapse={toggleCollapse}
            onColorChange={setColor}
            onDateChange={addPendingChange}
            onLeftWidthChange={setLeftWidth}
            pendingChanges={pendingChanges}
          />
        )}
      </div>

      {isAdmin && pendingChanges.length > 0 && (
        <PendingChangesPanel
          changes={pendingChanges}
          onRemove={removePendingChange}
          onCommit={commitChanges}
          onDiscard={() => setPendingChanges([])}
        />
      )}

      {showLogin && (
        <LoginModal onLogin={handleLogin} onClose={() => setShowLogin(false)} />
      )}
    </div>
  );
}
