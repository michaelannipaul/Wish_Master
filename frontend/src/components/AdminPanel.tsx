import React, { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, Trash2, Plus } from "lucide-react";
import { adminApi, templatesApi, extractApiError } from "../api/client";
import type { ScheduledWish, Template, User } from "../types";
import { GlassCard } from "./GlassCard";

export const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [failedWishes, setFailedWishes] = useState<ScheduledWish[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [category, setCategory] = useState("Romantic");
  const [contentText, setContentText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setError(null);
    try {
      const [u, f, t] = await Promise.all([
        adminApi.listUsers(),
        adminApi.listFailedWishes(),
        templatesApi.list(),
      ]);
      setUsers(u);
      setFailedWishes(f);
      setTemplates(t);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleRetry = async (wishId: number) => {
    try {
      await adminApi.retryWish(wishId);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await templatesApi.create({ category, content_text: contentText });
      setContentText("");
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    try {
      await templatesApi.remove(id);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-7 w-7 text-pink-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Superadmin Command Center</h1>
          <p className="text-sm text-slate-400">
            Manage users, retry failed deliveries, and curate global templates.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="font-display text-lg font-bold text-white mb-4">
            Failed Deliveries ({failedWishes.length})
          </h2>
          {failedWishes.length === 0 ? (
            <p className="text-sm text-slate-400">No failed deliveries right now.</p>
          ) : (
            <div className="space-y-3">
              {failedWishes.map((w) => (
                <div
                  key={w.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {w.recipient?.name ?? `Recipient #${w.recipient_id}`} ({w.delivery_method})
                    </div>
                    <div className="text-xs text-rose-200 mt-1">{w.error_message}</div>
                  </div>
                  <button
                    onClick={() => void handleRetry(w.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="font-display text-lg font-bold text-white mb-4">
            Registered Users ({users.length})
          </h2>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm"
              >
                <span className="text-white">{u.email}</span>
                <span className="rounded-full bg-pink-500/20 px-2.5 py-0.5 text-xs font-semibold text-pink-300">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <h2 className="font-display text-lg font-bold text-white mb-4">
          Global Templates ({templates.length})
        </h2>
        <form onSubmit={handleCreateTemplate} className="mb-6 grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="glass-input"
          />
          <input
            type="text"
            required
            value={contentText}
            onChange={(e) => setContentText(e.target.value)}
            placeholder="Template text (use {name} placeholder)"
            className="glass-input sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Template
          </button>
        </form>

        <div className="space-y-2">
          {templates.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm"
            >
              <div>
                <span className="mr-2 rounded bg-white/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                  {t.category}
                </span>
                <span className="text-slate-200">{t.content_text}</span>
              </div>
              <button
                onClick={() => void handleDeleteTemplate(t.id)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
