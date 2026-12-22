import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Cake,
  Clock,
  Mail,
  MessageSquare,
  Plus,
  Trash2,
  Sparkles,
  ExternalLink,
  Send,
  CheckCircle2,
  Copy,
  Check,
} from "lucide-react";
import { recipientsApi, wishesApi, extractApiError } from "../api/client";
import { formatIstDateTime } from "../utils/istDate";
import { useAuth } from "../context/AuthContext";
import type { DeliveryMethod, ScheduledWish, UpcomingBirthdayItem } from "../types";
import { GlassCard } from "./GlassCard";

interface DashboardProps {
  onScheduleNew: (recipientId?: number) => void;
}

const STATUS_BADGES: Record<string, string> = {
  PENDING: "bg-amber-500/20 text-amber-300 border-amber-400/30",
  SENT: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30",
  PARTIAL: "bg-sky-500/20 text-sky-300 border-sky-400/30",
  FAILED: "bg-rose-500/20 text-rose-300 border-rose-400/30",
  SKIPPED: "bg-slate-500/20 text-slate-400 border-slate-500/30",
};

export const Dashboard: React.FC<DashboardProps> = ({ onScheduleNew }) => {
  const { user } = useAuth();
  const [upcoming, setUpcoming] = useState<UpcomingBirthdayItem[]>([]);
  const [wishes, setWishes] = useState<ScheduledWish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Instant Test Email state
  const [showTestEmailBox, setShowTestEmailBox] = useState(false);
  const [testEmail, setTestEmail] = useState(user?.email ?? "");
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingKey, setSendingKey] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [upcomingData, wishesData] = await Promise.all([
        wishesApi.upcoming(),
        wishesApi.list(),
      ]);
      setUpcoming(upcomingData);
      setWishes(wishesData);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleDeleteRecipient = async (id: number, name: string) => {
    if (!window.confirm(`Remove ${name} and their scheduled wishes?`)) return;
    try {
      await recipientsApi.remove(id);
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleDeleteWish = async (id: number) => {
    try {
      await wishesApi.remove(id);
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSendingTest(true);
    try {
      const res = await wishesApi.sendTestEmail(testEmail.trim());
      setSuccessMsg(res.message);
      setShowTestEmailBox(false);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendChannel = async (wishId: number, channel: DeliveryMethod) => {
    setError(null);
    setSuccessMsg(null);
    const key = `${wishId}-${channel}`;
    setSendingKey(key);
    try {
      const res = await wishesApi.sendNow(wishId, channel);
      setSuccessMsg(res.message);
      await loadData();
    } catch (err) {
      setError(extractApiError(err));
      await loadData();
    } finally {
      setSendingKey(null);
    }
  };

  const handleCopyShareLink = async (wish: ScheduledWish) => {
    const url = wish.share_url || `${window.location.origin}/wish/${wish.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(wish.slug);
      window.setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      setError("Could not copy link to clipboard.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Birthday Countdown Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track upcoming celebrations, share surprise links, and dispatch via Email or SMS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setTestEmail((prev) => prev || user?.email || "");
              setShowTestEmailBox((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/15 transition"
          >
            <Mail className="h-4 w-4 text-pink-400" />
            <span>Send Test Email</span>
          </button>

          <button
            onClick={() => onScheduleNew()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 hover:brightness-110 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Schedule a Wish</span>
          </button>
        </div>
      </div>

      {showTestEmailBox && (
        <GlassCard className="p-4">
          <form onSubmit={handleSendTestEmail} className="flex flex-wrap items-center gap-3">
            <input
              type="email"
              required
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="recipient@gmail.com"
              className="glass-input max-w-sm flex-1"
            />
            <button
              type="submit"
              disabled={sendingTest}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sendingTest ? "Sending..." : "Send Sample Surprise"}</span>
            </button>
          </form>
        </GlassCard>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-panel h-48 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Upcoming Birthdays Countdown Grid */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-white flex items-center gap-2">
              <Cake className="h-5 w-5 text-pink-400" />
              Upcoming Birthdays ({upcoming.length})
            </h2>

            {upcoming.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Sparkles className="mx-auto h-10 w-10 text-pink-400 mb-3" />
                <p className="text-base font-medium text-white">No Special Ones added yet</p>
                <p className="mt-1 text-sm text-slate-400">
                  Add your first recipient and schedule a birthday surprise in under a minute.
                </p>
                <button
                  onClick={() => onScheduleNew()}
                  className="mt-5 rounded-xl bg-white/10 px-5 py-2 text-sm font-semibold text-white hover:bg-white/20 transition"
                >
                  Add Recipient & Schedule
                </button>
              </GlassCard>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((item, idx) => (
                  <motion.div
                    key={item.recipient.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <GlassCard hover className="flex h-full flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-lg font-bold text-white">
                              {item.recipient.name}
                            </h3>
                            <p className="text-xs text-slate-400">
                              Turning {item.turning_age} • {item.next_birthday_date}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              item.days_until_birthday === 0
                                ? "bg-gradient-to-r from-pink-500 to-amber-400 text-white"
                                : "bg-white/10 text-pink-300 border border-white/15"
                            }`}
                          >
                            {item.days_until_birthday === 0
                              ? "Today!"
                              : `${item.days_until_birthday}d left`}
                          </span>
                        </div>

                        <div className="mt-4 space-y-1.5 text-xs text-slate-300">
                          {item.recipient.phone_number && (
                            <div className="flex items-center gap-2">
                              <MessageSquare className="h-3.5 w-3.5 text-violet-400" />
                              <span>{item.recipient.phone_number}</span>
                            </div>
                          )}
                          {item.recipient.email && (
                            <div className="flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5 text-pink-400" />
                              <span>{item.recipient.email}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-slate-400">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{item.recipient.timezone}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                        <button
                          onClick={() => onScheduleNew(item.recipient.id)}
                          className="text-xs font-semibold text-pink-400 hover:text-pink-300"
                        >
                          + Schedule Wish ({item.scheduled_wishes_count})
                        </button>
                        <button
                          onClick={() =>
                            void handleDeleteRecipient(item.recipient.id, item.recipient.name)
                          }
                          aria-label={`Delete ${item.recipient.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </GlassCard>
                  </motion.div>
                ))}
              </div>
            )}
          </section>

          {/* Scheduled Wishes Cards (Per-Channel Status, Copyable Share Link, Instant Send) */}
          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Scheduled Wishes ({wishes.length})
            </h2>
            {wishes.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-2">
                {wishes.map((wish) => {
                  const emailStatus = wish.email_status ?? "PENDING";
                  const smsStatus = wish.sms_status ?? "PENDING";
                  const isCopied = copiedSlug === wish.slug;

                  return (
                    <GlassCard key={wish.id} className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-bold text-white">
                              {wish.recipient?.name ?? `Recipient #${wish.recipient_id}`}
                            </h3>
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                STATUS_BADGES[wish.status] ?? ""
                              }`}
                            >
                              {wish.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {wish.delivery_method} • {formatIstDateTime(wish.scheduled_time) || "Scheduled"}
                          </p>
                        </div>

                        <button
                          onClick={() => void handleDeleteWish(wish.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                          aria-label="Delete wish"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Per-Channel Status Badges */}
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                            STATUS_BADGES[emailStatus] ?? ""
                          }`}
                        >
                          <Mail className="h-3 w-3" /> Email: {emailStatus}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                            STATUS_BADGES[smsStatus] ?? ""
                          }`}
                        >
                          <MessageSquare className="h-3 w-3" /> SMS: {smsStatus}
                        </span>
                      </div>

                      {(wish.email_error || wish.sms_error) && (
                        <div className="space-y-1 text-[11px] text-rose-300">
                          {wish.email_error && <p>Email: {wish.email_error}</p>}
                          {wish.sms_error && <p>SMS: {wish.sms_error}</p>}
                        </div>
                      )}

                      {/* Shareable Surprise Link Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
                        <code className="truncate text-xs text-pink-300">
                          /wish/{wish.slug}
                        </code>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyShareLink(wish)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20 transition"
                          >
                            {isCopied ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{isCopied ? "Copied!" : "Copy Link"}</span>
                          </button>
                          <a
                            href={`/wish/${wish.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-pink-200 hover:bg-white/20 transition"
                          >
                            <span>Open Preview</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>

                      {/* Per-Channel Send & WhatsApp Handoff Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {wish.whatsapp_share_url && (
                          <a
                            href={wish.whatsapp_share_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 transition"
                          >
                            <MessageSquare className="h-3 w-3" />
                            <span>Send on WhatsApp</span>
                          </a>
                        )}
                        {(["EMAIL", "SMS", "BOTH"] as DeliveryMethod[]).map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            disabled={sendingKey === `${wish.id}-${ch}`}
                            onClick={() => void handleSendChannel(wish.id, ch)}
                            className="inline-flex items-center gap-1 rounded-lg border border-pink-400/35 bg-pink-500/15 px-3 py-1.5 text-xs font-semibold text-pink-200 hover:bg-pink-500/30 disabled:opacity-50 transition"
                          >
                            <Send className="h-3 w-3" />
                            <span>
                              {sendingKey === `${wish.id}-${ch}`
                                ? "Sending..."
                                : ch === "EMAIL"
                                ? "Send Email"
                                : ch === "SMS"
                                ? "Send SMS"
                                : "Send Both"}
                            </span>
                          </button>
                        ))}
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
