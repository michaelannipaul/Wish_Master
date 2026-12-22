import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { PublicWishData, TemplateTheme } from "../types";
import {
  getSampleMemories,
  type TemplateCatalogItem,
} from "../config/templateCatalog";
import { mergeCustomization } from "../config/templateDefaults";
import { SurpriseExperience } from "./templates/SurpriseExperience";

interface TemplatePreviewModalProps {
  template: TemplateCatalogItem | null;
  previewName: string;
  onPreviewNameChange: (name: string) => void;
  onClose: () => void;
  onCustomizeTemplate: (theme: TemplateTheme) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  previewName,
  onPreviewNameChange,
  onClose,
  onCustomizeTemplate,
}) => {
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [scrubSec, setScrubSec] = useState<number | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  const customization = useMemo(
    () => (template ? mergeCustomization(template.id) : null),
    [template]
  );

  const chapters = useMemo(
    () => (customization?.timeline_chapters ?? []).filter((ch) => ch.enabled),
    [customization]
  );

  const totalSec = useMemo(
    () => Math.max(1, chapters.reduce((acc, ch) => acc + ch.duration_sec, 0)),
    [chapters]
  );

  const chapterStarts = useMemo(() => {
    let cursor = 0;
    return chapters.map((ch) => {
      const start = cursor;
      cursor += ch.duration_sec;
      return start;
    });
  }, [chapters]);

  useEffect(() => {
    if (!template) return;
    setElapsedSec(0);
    setScrubSec(null);
    setActiveChapterIdx(0);
    setPlaying(true);
  }, [template]);

  useEffect(() => {
    if (!template) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [template, onClose]);

  if (!template || !customization) return null;

  const safeName = previewName.trim() || "Alex";
  const previewWish: PublicWishData = {
    slug: "template-preview",
    recipient_name: safeName,
    sender_name: "",
    message: template.sampleMessage.replaceAll("{name}", safeName),
    template_theme: template.id,
    media_items: getSampleMemories(safeName),
    customization,
    scheduled_time: new Date().toISOString(),
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md overflow-y-auto"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="glass-panel relative grid w-full max-w-5xl gap-6 rounded-3xl p-5 sm:p-7 lg:grid-cols-12 bg-[#110d1d]/95"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="absolute right-4 top-4 z-20 rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>

          {/* LEFT SIDE: Vertical 9:16 Phone Reel Stage */}
          <div className="lg:col-span-6 flex flex-col items-center space-y-4">
            <div className="relative w-full max-w-[330px] aspect-[9/16] overflow-hidden rounded-[2rem] border-4 border-white/15 bg-slate-950 shadow-2xl">
              <div className="h-full w-full overflow-y-auto overflow-x-hidden pb-16">
                <div className="origin-top scale-[0.82] w-[122%] -ml-[11%]">
                  <SurpriseExperience
                    wish={previewWish}
                    customization={customization}
                    startOpened
                    externalElapsedSec={scrubSec}
                    autoPlay={playing}
                    hideBuiltInTransport
                    onActiveChapterChange={(idx) => setActiveChapterIdx(idx)}
                    onProgressChange={(sec) => {
                      setElapsedSec(sec);
                      setScrubSec(null);
                    }}
                    onPlayingChange={(p) => setPlaying(p)}
                  />
                </div>
              </div>

              {/* Bottom Player Controls */}
              <div className="absolute inset-x-0 bottom-0 z-30 border-t border-white/15 bg-slate-950/90 px-3.5 py-2.5 backdrop-blur-xl">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? "Pause preview" : "Play preview"}
                    className="rounded-full bg-pink-500 p-1.5 text-white hover:bg-pink-400 transition"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={totalSec}
                    step={0.25}
                    value={elapsedSec}
                    onChange={(e) => {
                      setScrubSec(Number(e.target.value));
                      setPlaying(false);
                    }}
                    className="h-1.5 flex-1 cursor-pointer accent-pink-500"
                  />

                  <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                    {formatClock(elapsedSec)} / {formatClock(totalSec)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? "Unmute chime" : "Mute chime"}
                    className="rounded-full bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
                  >
                    {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Clickable Chapter Storyboard Thumbnails */}
            <div className="flex w-full max-w-[360px] flex-wrap justify-center gap-1.5">
              {chapters.map((ch, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <button
                    type="button"
                    key={ch.id}
                    onClick={() => {
                      setScrubSec(chapterStarts[idx] ?? 0);
                      setPlaying(false);
                    }}
                    className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      isActive
                        ? "border-pink-400 bg-pink-500/20 text-white shadow"
                        : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10"
                    }`}
                  >
                    {ch.title || ch.type.replace("_", " ")} ({ch.duration_sec}s)
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT SIDE: Details & Actions Panel */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6 pt-2">
            <div className="space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-pink-400/30 bg-pink-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-pink-300">
                  <Sparkles className="h-3 w-3" />
                  <span>{template.badge}</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                  {template.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {template.description}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Interactive • Total Default Story: {totalSec}s (Expandable to 60s)
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Preview Recipient Name
                </label>
                <input
                  type="text"
                  value={previewName}
                  onChange={(e) => onPreviewNameChange(e.target.value)}
                  placeholder="Alex"
                  className="glass-input"
                />
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Updates <code className="text-pink-300">{"{name}"}</code> live inside the stage.
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Template Features
                </h3>
                <ul className="space-y-2">
                  {template.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 text-sm text-slate-200">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-pink-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => onCustomizeTemplate(template.id)}
                className="flex-1 rounded-xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 hover:brightness-110 transition"
              >
                Customize This Template
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/15 transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
