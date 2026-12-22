import React, { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type {
  MediaLayout,
  PublicWishData,
  TimelineChapter,
  WishCustomization,
} from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { DEFAULT_GATE_BY_GENRE, getGenreForTheme } from "../../config/genreGates";
import {
  getBgClass,
  getFontClass,
  MediaCollection,
  ParticleLayer,
} from "./TemplateEffects";
import { CakeCuttingScene, type CakeColorPalette } from "./CakeCuttingScene";
import { GenreGateScene } from "./GenreGateScene";
import { SurpriseMediaCard } from "./SurpriseMedia";

interface StoryPlayerProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
  initialChapterIndex?: number;
  externalElapsedSec?: number | null;
  autoPlay?: boolean;
  onActiveChapterChange?: (index: number, chapter: TimelineChapter) => void;
  onProgressChange?: (elapsedSec: number, totalSec: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  hideBuiltInTransport?: boolean;
}

export const StoryPlayer: React.FC<StoryPlayerProps> = ({
  wish,
  customization: rawCustomization,
  initialChapterIndex,
  externalElapsedSec = null,
  autoPlay = false,
  onActiveChapterChange,
  onProgressChange,
  onPlayingChange,
  hideBuiltInTransport = false,
}) => {
  const c = mergeCustomization(wish.template_theme, rawCustomization ?? wish.customization);

  const chapters = useMemo<TimelineChapter[]>(() => {
    const list = (c.timeline_chapters ?? []).filter((ch) => ch.enabled);
    if (list.length > 0) return list;
    return [
      {
        id: "fallback-finale",
        type: "finale",
        enabled: true,
        duration_sec: 10,
        title: "Birthday Wish",
      },
    ];
  }, [c.timeline_chapters]);

  const totalDuration = useMemo(
    () => Math.max(1, chapters.reduce((acc, ch) => acc + ch.duration_sec, 0)),
    [chapters]
  );

  // Build cumulative time ranges for accurate chapter mapping
  const chapterRanges = useMemo(() => {
    let cursor = 0;
    return chapters.map((ch) => {
      const start = cursor;
      const end = cursor + ch.duration_sec;
      cursor = end;
      return { ch, start, end };
    });
  }, [chapters]);

  const [playing, setPlaying] = useState(autoPlay);
  const [pausedForInteraction, setPausedForInteraction] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [flippedNotes, setFlippedNotes] = useState<Record<number, boolean>>({});
  const [typedCount, setTypedCount] = useState(0);
  const genrePreset = DEFAULT_GATE_BY_GENRE[getGenreForTheme(wish.template_theme)];

  // Sync external scrubber if provided (e.g. from TemplatePreviewModal)
  useEffect(() => {
    if (externalElapsedSec !== null && externalElapsedSec !== undefined) {
      setElapsedSec(Math.max(0, Math.min(totalDuration - 0.01, externalElapsedSec)));
    }
  }, [externalElapsedSec, totalDuration]);

  // Jump to initialChapterIndex when requested
  useEffect(() => {
    if (initialChapterIndex !== undefined && chapterRanges[initialChapterIndex]) {
      setElapsedSec(chapterRanges[initialChapterIndex].start);
    }
  }, [initialChapterIndex, chapterRanges]);

  // Determine exact active chapter from elapsedSec
  const activeIndex = useMemo(() => {
    const found = chapterRanges.findIndex(
      (r) => elapsedSec >= r.start && elapsedSec < r.end
    );
    return found >= 0 ? found : chapterRanges.length - 1;
  }, [chapterRanges, elapsedSec]);

  const activeChapter = chapters[activeIndex] ?? chapters[0];

  // Advance timer when playing and not paused by user interaction or waiting on mandatory gate
  useEffect(() => {
    if (!playing || pausedForInteraction) return;
    if (!hideBuiltInTransport && activeChapter?.type === "gate") return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.25;
        return next >= totalDuration ? 0 : next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [playing, pausedForInteraction, totalDuration, hideBuiltInTransport, activeChapter?.type]);

  useEffect(() => {
    onProgressChange?.(elapsedSec, totalDuration);
  }, [elapsedSec, totalDuration, onProgressChange]);

  useEffect(() => {
    if (activeChapter) {
      onActiveChapterChange?.(activeIndex, activeChapter);
    }
  }, [activeIndex, activeChapter, onActiveChapterChange]);

  // Reset typewriter & fire confetti on finale
  const activeMessageText = (
    activeChapter?.body?.trim() ||
    wish.message ||
    "Happy Birthday, {name}!"
  ).replaceAll("{name}", wish.recipient_name);

  useEffect(() => {
    if (activeChapter?.type === "finale" && c.confetti_enabled) {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: [c.primary_color, c.secondary_color, "#ffffff"],
      });
    }
    if (!c.typewriter_effect) {
      setTypedCount(activeMessageText.length);
      return;
    }
    setTypedCount(0);
    const t = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= activeMessageText.length) {
          window.clearInterval(t);
          return prev;
        }
        return prev + 1;
      });
    }, 22);
    return () => window.clearInterval(t);
  }, [activeChapter?.id, activeChapter?.type, activeMessageText, c.confetti_enabled, c.primary_color, c.secondary_color, c.typewriter_effect]);

  const jumpToChapter = (idx: number) => {
    const clamped = Math.max(0, Math.min(chapters.length - 1, idx));
    setPausedForInteraction(false);
    setElapsedSec(chapterRanges[clamped].start);
  };

  const pauseForInteraction = () => {
    setPausedForInteraction(true);
    setPlaying(false);
    onPlayingChange?.(false);
  };

  const resumeStory = () => {
    setPausedForInteraction(false);
    if (activeIndex < chapters.length - 1) {
      jumpToChapter(activeIndex + 1);
    }
    setPlaying(true);
    onPlayingChange?.(true);
  };

  const { wrapper: bgClass, isLight } = getBgClass(c.bg_style);
  const fontClass = getFontClass(c.font_style);
  const resolvedHeadline = c.reveal_headline.replaceAll("{name}", wish.recipient_name);
  const hasVisibleSender = c.show_sender_name && Boolean(wish.sender_name && wish.sender_name.trim());

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 pb-24 pt-6 ${bgClass} ${fontClass}`}>
      <ParticleLayer
        effect={c.particle_effect}
        primaryColor={c.primary_color}
        secondaryColor={c.secondary_color}
      />

      {/* Top Segmented Chapter Pill Bar (Accurately highlights active chapter!) */}
      <div className="relative z-20 mx-auto mb-6 flex max-w-3xl flex-wrap items-center justify-center gap-1.5">
        {chapters.map((ch, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              type="button"
              key={ch.id}
              onClick={() => jumpToChapter(idx)}
              style={
                isActive
                  ? {
                      background: `linear-gradient(135deg, ${c.primary_color}, ${c.secondary_color})`,
                    }
                  : undefined
              }
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                isActive
                  ? "text-white shadow-md scale-105"
                  : isLight
                  ? "bg-white/70 text-slate-600 hover:bg-white"
                  : "bg-white/10 text-slate-300 hover:bg-white/20"
              }`}
            >
              {ch.type === "gate"
                ? genrePreset.chapterLabel
                : ch.title || ch.type.replace("_", " ")}
            </button>
          );
        })}
      </div>

      {/* Main Active Chapter Stage */}
      <div className="relative z-10 mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {activeChapter.type === "intro" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              onClick={() => jumpToChapter(activeIndex + 1)}
              className={`w-full max-w-lg cursor-pointer rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
                isLight
                  ? "border-white bg-white/85 text-slate-800"
                  : "border-white/20 bg-white/10 text-white"
              }`}
            >
              <div
                style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color }}
                className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{c.intro_badge}</span>
              </div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">
                {activeChapter.title || c.intro_title}
              </h1>
              <p className="mt-4 text-sm opacity-80">{c.intro_subtitle}</p>
            </motion.div>
          )}

          {activeChapter.type === "gate" && (
            <GenreGateScene
              theme={wish.template_theme}
              customization={c}
              isLight={isLight}
              onNoInteract={pauseForInteraction}
              onUnlock={() => {
                setPausedForInteraction(false);
                jumpToChapter(activeIndex + 1);
                setPlaying(true);
                onPlayingChange?.(true);
              }}
            />
          )}

          {activeChapter.type === "message" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`w-full max-w-2xl rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
                isLight
                  ? "border-white bg-white/85 text-slate-800"
                  : "border-white/20 bg-white/10 text-white"
              }`}
            >
              <div
                style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color }}
                className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold uppercase tracking-widest"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{activeChapter.title || c.reveal_eyebrow}</span>
              </div>
              <p className="whitespace-pre-line text-lg leading-relaxed sm:text-xl">
                {activeMessageText.slice(0, typedCount)}
              </p>
            </motion.div>
          )}

          {activeChapter.type === "photos" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full space-y-5"
            >
              <h2 className="text-center text-2xl font-extrabold">
                {activeChapter.title || "Cherished Memories"}
              </h2>
              {wish.media_items.length > 0 ? (
                <MediaCollection
                  items={
                    activeChapter.media_indices && activeChapter.media_indices.length > 0
                      ? activeChapter.media_indices
                          .map((i) => wish.media_items[i])
                          .filter(Boolean)
                      : wish.media_items
                  }
                  layout={
                    ((activeChapter.config?.layout as MediaLayout) || c.media_layout) ?? "polaroid"
                  }
                  fit={(activeChapter.config?.fit as "cover" | "contain") || "cover"}
                  primaryColor={c.primary_color}
                  captionClassName={isLight ? "text-slate-700" : "text-slate-200"}
                  onVideoUnmute={pauseForInteraction}
                />
              ) : (
                <div
                  className={`rounded-2xl border p-8 text-center text-sm ${
                    isLight
                      ? "border-white bg-white/75 text-slate-600"
                      : "border-white/15 bg-white/10 text-slate-300"
                  }`}
                >
                  Upload photos or 5–10s videos in Step 3 to showcase them here!
                </div>
              )}
            </motion.div>
          )}

          {activeChapter.type === "video" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-2xl space-y-4"
            >
              <h2 className="text-center text-2xl font-extrabold">
                {activeChapter.title || "Birthday Video Clip"}
              </h2>
              {(() => {
                const videoItems = wish.media_items.filter((m) => m.type === "video");
                const chosen =
                  activeChapter.media_indices && activeChapter.media_indices.length > 0
                    ? wish.media_items[activeChapter.media_indices[0]]
                    : videoItems[0];
                if (!chosen) {
                  return (
                    <div
                      className={`rounded-2xl border p-8 text-center text-sm ${
                        isLight
                          ? "border-white bg-white/75 text-slate-600"
                          : "border-white/15 bg-white/10 text-slate-300"
                      }`}
                    >
                      No 5–10s video clip uploaded yet.
                    </div>
                  );
                }
                return (
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-xl">
                    <SurpriseMediaCard
                      item={chosen}
                      index={0}
                      fit={(activeChapter.config?.fit as "cover" | "contain") || "cover"}
                      onVideoUnmute={pauseForInteraction}
                      captionClassName={isLight ? "text-slate-700" : "text-slate-200"}
                    />
                  </div>
                );
              })()}
            </motion.div>
          )}

          {activeChapter.type === "cake_cutting" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex w-full justify-center"
            >
              <CakeCuttingScene
                recipientName={wish.recipient_name}
                title={activeChapter.title}
                afterCutMessage={activeChapter.body}
                cakeColor={(activeChapter.config?.cake_color as CakeColorPalette) || "vanilla-pink"}
                candleCount={Number(activeChapter.config?.candle_count ?? 3)}
                primaryColor={c.primary_color}
                secondaryColor={c.secondary_color}
                isLight={isLight}
                onInteract={pauseForInteraction}
                onContinue={resumeStory}
              />
            </motion.div>
          )}

          {activeChapter.type === "mini_notes" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-2xl space-y-5"
            >
              <h2 className="text-center text-2xl font-extrabold">
                {activeChapter.title || "Tap Each Card to Reveal"}
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {((activeChapter.config?.notes as string[]) ?? [
                  "Always makes everyone smile",
                  "Best memories ever",
                  "Cheers to another year!",
                ]).map((note, idx) => {
                  const flipped = Boolean(flippedNotes[idx]);
                  return (
                    <motion.button
                      type="button"
                      key={idx}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        pauseForInteraction();
                        setFlippedNotes((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      }}
                      style={
                        flipped
                          ? { borderColor: c.primary_color }
                          : undefined
                      }
                      className={`min-h-[140px] rounded-2xl border p-5 text-center shadow-xl backdrop-blur-xl transition ${
                        isLight
                          ? "border-white bg-white/85 text-slate-800"
                          : "border-white/20 bg-white/10 text-white"
                      }`}
                    >
                      {!flipped ? (
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Sparkles style={{ color: c.primary_color }} className="h-6 w-6" />
                          <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                            Tap Note #{idx + 1}
                          </span>
                        </div>
                      ) : (
                        <p className="text-sm font-semibold leading-relaxed">{note}</p>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {activeChapter.type === "finale" && (
            <motion.div
              key={activeChapter.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`w-full max-w-2xl rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
                isLight
                  ? "border-white bg-white/85 text-slate-800"
                  : "border-white/20 bg-white/10 text-white"
              }`}
            >
              <div
                style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color }}
                className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{c.reveal_eyebrow}</span>
              </div>

              <h1
                style={{ color: isLight ? c.primary_color : "#ffffff" }}
                className="text-4xl font-extrabold sm:text-5xl"
              >
                {resolvedHeadline}
              </h1>

              <p className="mx-auto mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed opacity-90">
                {activeMessageText}
              </p>

              {hasVisibleSender && (
                <div style={{ color: c.secondary_color }} className="mt-7 text-sm font-bold">
                  {c.signature_prefix} {wish.sender_name}
                </div>
              )}

              {c.footer_note && (
                <p className="mt-5 border-t border-current/10 pt-4 text-xs opacity-65">
                  {c.footer_note}
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  jumpToChapter(0);
                  setPlaying(true);
                  onPlayingChange?.(true);
                }}
                className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-white/15 px-5 py-2 text-xs font-bold hover:bg-white/25 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay Story</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Transport Controls (for standalone /wish/:slug route) */}
      {!hideBuiltInTransport && (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto max-w-md px-4">
          <div className="flex items-center justify-between gap-3 rounded-full border border-white/20 bg-slate-950/85 px-4 py-2 text-white shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => jumpToChapter(activeIndex - 1)}
              disabled={activeIndex === 0}
              className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30"
              aria-label="Previous chapter"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPausedForInteraction(false);
                setPlaying((p) => !p);
              }}
              style={{ backgroundColor: c.primary_color }}
              className="rounded-full p-2 text-white shadow"
              aria-label={playing ? "Pause story" : "Play story"}
            >
              {playing && !pausedForInteraction ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>

            <div className="flex-1 text-center text-[11px] font-semibold text-slate-200 truncate">
              {activeIndex + 1}/{chapters.length} • {activeChapter.title || activeChapter.type}
            </div>

            <button
              type="button"
              onClick={() => jumpToChapter(activeIndex + 1)}
              disabled={activeIndex === chapters.length - 1}
              className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30"
              aria-label="Next chapter"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
