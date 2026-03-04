"use client";

import { useState } from "react";

interface Props {
  onLogin: (password: string) => Promise<void>;
  onClose: () => void;
}

export function LoginModal({ onLogin, onClose }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onLogin(password);
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] flex items-center justify-center" onClick={onClose}>
      <div className="bg-gantt-surface2 border border-gantt-border rounded-xl p-6 w-80 shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-sm font-bold mb-1">Admin Login</h2>
        <p className="text-[10px] text-gantt-muted mb-4">Enter your password to enable editing.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full px-3 py-2 bg-gantt-bg border border-gantt-border rounded text-sm text-gantt-text placeholder-gantt-dim outline-none focus:border-gantt-accent mb-3"
          />

          {error && <p className="text-red-400 text-[10px] mb-3">{error}</p>}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="flex-1 px-3 py-2 bg-gantt-surface border border-gantt-border rounded text-[11px] text-gantt-muted hover:text-gantt-text transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading || !password} className="flex-1 px-3 py-2 bg-gantt-accent/20 border border-gantt-accent/40 rounded text-[11px] text-gantt-accent hover:bg-gantt-accent/30 transition-colors disabled:opacity-50">
              {loading ? "..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
