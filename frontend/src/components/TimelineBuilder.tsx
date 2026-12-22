import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Clock, Lock } from "lucide-react";
import type { TimelineChapter, TimelineChapterType } from "../types";
import { DarkSelect } from "./DarkSelect";

interface TimelineBuilderProps {
  chapters: TimelineChapter[];
  onChange: (chapters: TimelineChapter[]) => void;
}

const MAX_TOTAL_SECONDS = 60;

const ADDABLE_CHAPTERS: Array<{
  type: TimelineChapterType;
  label: string;
  defaultDuration: number;
  defaultTitle: string;
  defaultBody?: string;
  defaultConfig?: Record<string, unknown>;
}> = [
  {
    type: "message",
    label: "+ Message Slide",
    defaultDuration: 7,
    defaultTitle: "Special Note",
    defaultBody: "Wishing you the brightest year ahead, {name}!",
  },
  {
    type: "photos",
    label: "+ Photo Gallery",
    defaultDuration: 8,
    defaultTitle: "Memory Gallery",
    defaultConfig: { layout: "polaroid", fit: "cover" },
  },
  {
    type: "video",
    label: "+ Video Clip",
    defaultDuration: 8,
    defaultTitle: "Video Memory",
    defaultConfig: { fit: "cover" },
  },
  {
    type: "cake_cutting",
    label: "+ Cake Cutting",
    defaultDuration: 10,
    defaultTitle: "Make a Wish & Cut the Cake",
    defaultBody: "Make a wish, {name}! Every dream of yours is coming true.",
    defaultConfig: { cake_color: "vanilla-pink", candle_count: 3 },
  },
  {
    type: "mini_notes",
    label: "+ Mini Note Cards",
    defaultDuration: 8,
    defaultTitle: "Reasons We Celebrate You",
    defaultConfig: {
      notes: [
        "Your smile makes every day better",
        "Always up for an adventure",
        "Simply the best!",
      ],
    },
  },
];

export const TimelineBuilder: React.FC<TimelineBuilderProps> = ({
  chapters,
  onChange,
}) => {
  const totalSeconds = chapters.reduce(
    (sum, ch) => (ch.enabled ? sum + ch.duration_sec : sum),
    0
  );
  const remainingSeconds = Math.max(0, MAX_TOTAL_SECONDS - totalSeconds);

  const meterColor =
    totalSeconds >= 56
      ? "from-rose-500 to-amber-500"
      : totalSeconds >= 45
      ? "from-amber-400 to-pink-500"
      : "from-pink-500 to-violet-500";

  const updateChapter = (idx: number, patch: Partial<TimelineChapter>) => {
    const target = chapters[idx];
    if (!target) return;

    const nextEnabled = patch.enabled !== undefined ? patch.enabled : target.enabled;
    const nextDuration =
      patch.duration_sec !== undefined ? patch.duration_sec : target.duration_sec;

    const otherTotal = chapters.reduce(
      (sum, ch, i) => (i !== idx && ch.enabled ? sum + ch.duration_sec : sum),
      0
    );

    const clampedDuration = nextEnabled
      ? Math.min(nextDuration, Math.max(2, MAX_TOTAL_SECONDS - otherTotal))
      : nextDuration;

    if (nextEnabled && otherTotal + clampedDuration > MAX_TOTAL_SECONDS) {
      return;
    }

    onChange(
      chapters.map((ch, i) =>
        i === idx ? { ...ch, ...patch, duration_sec: clampedDuration } : ch
      )
    );
  };

  const moveChapter = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= chapters.length) return;
    const moving = chapters[idx];
    const swapTarget = chapters[target];
    // Prevent moving any wish chapter above the mandatory gate, or moving gate below content
    if (moving.type === "gate" || (swapTarget.type === "gate" && moving.type !== "intro")) {
      return;
    }
    const next = [...chapters];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    onChange(next);
  };

  const removeChapter = (idx: number) => {
    if (chapters[idx]?.type === "gate") return;
    onChange(chapters.filter((_, i) => i !== idx));
  };

  const addChapter = (template: (typeof ADDABLE_CHAPTERS)[number]) => {
    if (remainingSeconds < 2) return;
    const duration = Math.min(template.defaultDuration, remainingSeconds);
    const newCh: TimelineChapter = {
      id: `ch-${template.type}-${Date.now()}`,
      type: template.type,
      enabled: true,
      duration_sec: Math.max(2, duration),
      title: template.defaultTitle,
      body: template.defaultBody,
      config: template.defaultConfig ? { ...template.defaultConfig } : undefined,
    };
    onChange([...chapters, newCh]);
  };

  return (
    <div className="space-y-4">
      {/* 60-Second Story Length Meter */}
      <div className="rounded-xl border border-white/15 bg-black/30 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-white">
            <Clock className="h-3.5 w-3.5 text-pink-400" />
            Total Story Length: {totalSeconds}s / {MAX_TOTAL_SECONDS}s
          </span>
          <span className="text-slate-400">{remainingSeconds}s remaining</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            style={{ width: `${Math.min(100, (totalSeconds / MAX_TOTAL_SECONDS) * 100)}%` }}
            className={`h-full rounded-full bg-gradient-to-r ${meterColor} transition-all`}
          />
        </div>
        {remainingSeconds < 2 && (
          <p className="text-[11px] text-amber-300">
            60-second limit reached. Shorten or disable a chapter to add more time.
          </p>
        )}
      </div>

      {/* Add Chapter Buttons */}
      <div className="flex flex-wrap gap-1.5">
        {ADDABLE_CHAPTERS.map((tpl) => (
          <button
            type="button"
            key={tpl.type}
            disabled={remainingSeconds < 2}
            onClick={() => addChapter(tpl)}
            className="inline-flex items-center gap-1 rounded-lg border border-pink-400/30 bg-pink-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-pink-200 hover:bg-pink-500/25 disabled:opacity-40 transition"
          >
            <Plus className="h-3 w-3" />
            <span>{tpl.label.replace("+ ", "")}</span>
          </button>
        ))}
      </div>

      {/* Chapter List */}
      <div className="space-y-2.5">
        {chapters.map((ch, idx) => (
          <div
            key={ch.id}
            className={`rounded-xl border p-3 space-y-2.5 transition ${
              ch.enabled
                ? "border-white/15 bg-white/[0.04]"
                : "border-white/10 bg-white/[0.01] opacity-60"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {ch.type === "gate" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                    <Lock className="h-2.5 w-2.5" />
                    Required
                  </span>
                ) : (
                  <input
                    type="checkbox"
                    checked={ch.enabled}
                    onChange={(e) => updateChapter(idx, { enabled: e.target.checked })}
                    className="accent-pink-500"
                  />
                )}
                <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-pink-300">
                  {ch.type.replace("_", " ")}
                </span>
                <span className="text-xs font-semibold text-white">
                  {ch.title || ch.type}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-slate-300 mr-1">
                  {ch.duration_sec}s
                </span>
                <button
                  type="button"
                  onClick={() => moveChapter(idx, -1)}
                  disabled={
                    idx === 0 ||
                    ch.type === "gate" ||
                    (chapters[idx - 1]?.type === "gate" && ch.type !== "intro")
                  }
                  className="rounded p-1 text-slate-400 hover:bg-white/10 disabled:opacity-30"
                  aria-label="Move chapter up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveChapter(idx, 1)}
                  disabled={idx === chapters.length - 1 || ch.type === "gate"}
                  className="rounded p-1 text-slate-400 hover:bg-white/10 disabled:opacity-30"
                  aria-label="Move chapter down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                {chapters.length > 1 && ch.type !== "gate" && (
                  <button
                    type="button"
                    onClick={() => removeChapter(idx)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                    aria-label="Delete chapter"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-[11px] text-slate-400">Duration:</label>
              <input
                type="range"
                min={2}
                max={20}
                value={ch.duration_sec}
                onChange={(e) =>
                  updateChapter(idx, { duration_sec: Number(e.target.value) })
                }
                className="flex-1 accent-pink-500"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={ch.title ?? ""}
                onChange={(e) => updateChapter(idx, { title: e.target.value })}
                placeholder="Chapter title..."
                className="glass-input py-1.5 text-xs"
              />

              {ch.type === "photos" && (
                <DarkSelect
                  value={(ch.config?.fit as string) || "cover"}
                  onChange={(val) =>
                    updateChapter(idx, { config: { ...(ch.config ?? {}), fit: val } })
                  }
                  options={[
                    { value: "cover", label: "Photo Fit: Cover (Fill)" },
                    { value: "contain", label: "Photo Fit: Contain (Full)" },
                  ]}
                />
              )}

              {ch.type === "cake_cutting" && (
                <DarkSelect
                  value={(ch.config?.cake_color as string) || "vanilla-pink"}
                  onChange={(val) =>
                    updateChapter(idx, { config: { ...(ch.config ?? {}), cake_color: val } })
                  }
                  options={[
                    { value: "vanilla-pink", label: "Cake: Vanilla Pink" },
                    { value: "chocolate-fudge", label: "Cake: Chocolate Fudge" },
                    { value: "lavender-berry", label: "Cake: Lavender Berry" },
                    { value: "matcha-gold", label: "Cake: Matcha Gold" },
                  ]}
                />
              )}
            </div>

            {(ch.type === "message" || ch.type === "cake_cutting") && (
              <textarea
                rows={2}
                value={ch.body ?? ""}
                onChange={(e) => updateChapter(idx, { body: e.target.value })}
                placeholder={
                  ch.type === "cake_cutting"
                    ? "After-cut wish message (use {name})..."
                    : "Slide message text (leave blank to use main wish message)..."
                }
                className="glass-input py-1.5 text-xs"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
