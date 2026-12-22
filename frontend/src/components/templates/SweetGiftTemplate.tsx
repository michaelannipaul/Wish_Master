import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import {
  getBgClass,
  getFontClass,
  MascotIllustration,
  MediaCollection,
  ParticleLayer,
} from "./TemplateEffects";

interface SweetGiftTemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
  initialStage?: 1 | 2 | 3;
}

function getInitialStage(c: WishCustomization, requested?: 1 | 2 | 3): 1 | 2 | 3 {
  if (requested) return requested;
  if (c.intro_enabled) return 1;
  if (c.prompt_enabled) return 2;
  return 3;
}

export const SweetGiftTemplate: React.FC<SweetGiftTemplateProps> = ({
  wish,
  customization: rawCustomization,
  initialStage,
}) => {
  const c = mergeCustomization("SWEET_GIFT", rawCustomization ?? wish.customization);
  const [stage, setStage] = useState<1 | 2 | 3>(() => getInitialStage(c, initialStage));
  const [countdown, setCountdown] = useState<number>(c.intro_countdown_seconds);
  const [noClicks, setNoClicks] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  // Sync when Live Preview jumps stages or updates countdown
  useEffect(() => {
    setStage(getInitialStage(c, initialStage));
    setNoClicks(0);
  }, [initialStage, c.intro_enabled, c.prompt_enabled]);

  useEffect(() => {
    setCountdown(c.intro_countdown_seconds);
  }, [c.intro_countdown_seconds, stage]);

  // Stage 1 optional auto-countdown
  useEffect(() => {
    if (stage !== 1 || c.intro_countdown_seconds <= 0) return;
    if (countdown <= 0) {
      setStage(c.prompt_enabled ? 2 : 3);
      return;
    }
    const timer = window.setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, countdown, c.intro_countdown_seconds, c.prompt_enabled]);

  // Stage 3 confetti & optional typewriter
  useEffect(() => {
    if (stage !== 3) return;
    if (c.confetti_enabled) {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: [c.primary_color, c.secondary_color, "#ffffff"],
      });
    }
    if (!c.typewriter_effect) {
      setTypedCount(wish.message.length);
      return;
    }
    setTypedCount(0);
    const interval = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= wish.message.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 24);
    return () => window.clearInterval(interval);
  }, [stage, c.confetti_enabled, c.primary_color, c.secondary_color, c.typewriter_effect, wish.message]);

  const { wrapper: bgClass, isLight } = getBgClass(c.bg_style);
  const fontClass = getFontClass(c.font_style);
  const resolvedHeadline = c.reveal_headline.replaceAll("{name}", wish.recipient_name);

  const yesScale = Math.min(1 + noClicks * 0.12, 1.5);
  const noScale = Math.max(1 - noClicks * 0.12, 0.55);
  const currentNoResponse =
    noClicks > 0 && c.no_responses.length > 0
      ? c.no_responses[(noClicks - 1) % c.no_responses.length]
      : null;

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 py-12 ${bgClass} ${fontClass}`}>
      <ParticleLayer
        effect={c.particle_effect}
        primaryColor={c.primary_color}
        secondaryColor={c.secondary_color}
      />

      <div className="relative z-10 mx-auto flex min-h-[82vh] max-w-3xl flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {/* STAGE 1: INTRO SCREEN */}
          {stage === 1 && (
            <motion.div
              key="stage-intro"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.45 }}
              onClick={() => setStage(c.prompt_enabled ? 2 : 3)}
              className={`w-full max-w-lg cursor-pointer rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
                isLight
                  ? "border-white bg-white/80 text-slate-800 shadow-pink-200/60"
                  : "border-white/20 bg-white/10 text-white shadow-black/50"
              }`}
            >
              <div
                style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color }}
                className="mx-auto mb-5 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{c.intro_badge}</span>
              </div>

              <h1 className="text-3xl font-extrabold sm:text-4xl">{c.intro_title}</h1>
              <p className="mt-4 text-sm opacity-80">{c.intro_subtitle}</p>

              {c.intro_countdown_seconds > 0 && (
                <div
                  style={{ color: c.secondary_color }}
                  className="mt-6 text-xs font-bold uppercase tracking-widest"
                >
                  Opening in {countdown}s...
                </div>
              )}
            </motion.div>
          )}

          {/* STAGE 2: PLAYFUL PROMPT GATE (BROWSER WINDOW) */}
          {stage === 2 && (
            <motion.div
              key="stage-prompt"
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 240, damping: 20 }}
              className={`w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl ${
                isLight
                  ? "border-white bg-white/90 text-slate-800 shadow-pink-200/60"
                  : "border-white/20 bg-slate-900/85 text-white shadow-black/60"
              }`}
            >
              {/* macOS Retro Browser Top Bar */}
              <div
                className={`flex items-center gap-3 border-b px-4 py-3 ${
                  isLight ? "border-slate-200/80 bg-slate-100/80" : "border-white/10 bg-white/5"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-rose-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                </div>
                <div
                  className={`flex-1 truncate rounded-full px-3 py-1 text-center text-[11px] font-medium ${
                    isLight ? "bg-white text-slate-500" : "bg-black/30 text-slate-300"
                  }`}
                >
                  {c.prompt_bar_url}
                </div>
              </div>

              <div className="p-7 text-center sm:p-9">
                <span
                  style={{ backgroundColor: `${c.secondary_color}22`, color: c.secondary_color }}
                  className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest"
                >
                  {c.prompt_badge}
                </span>

                <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{c.prompt_title}</h2>

                <div className="my-6 flex flex-col items-center justify-center">
                  <div
                    style={{ borderColor: `${c.primary_color}44` }}
                    className="rounded-3xl border-2 bg-white/40 p-4 shadow-inner"
                  >
                    <MascotIllustration
                      character={c.prompt_character}
                      imageUrl={c.prompt_character_image_url}
                      pleading={noClicks > 0}
                      primaryColor={c.primary_color}
                    />
                  </div>
                </div>

                <p className="text-base font-semibold opacity-90">{c.prompt_question}</p>

                {currentNoResponse && (
                  <motion.div
                    key={noClicks}
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    style={{ borderColor: c.primary_color }}
                    className={`mx-auto mt-4 max-w-xs rounded-2xl border px-4 py-2 text-xs font-bold shadow-md ${
                      isLight ? "bg-pink-50 text-rose-600" : "bg-white/10 text-pink-200"
                    }`}
                  >
                    {currentNoResponse}
                  </motion.div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
                  <motion.button
                    type="button"
                    animate={{ scale: yesScale }}
                    whileHover={{ scale: yesScale * 1.05 }}
                    whileTap={{ scale: yesScale * 0.96 }}
                    onClick={() => setStage(3)}
                    style={{
                      background: `linear-gradient(135deg, ${c.primary_color}, ${c.secondary_color})`,
                    }}
                    className="rounded-full px-7 py-3 text-sm font-extrabold text-white shadow-lg"
                  >
                    {c.yes_button_text}
                  </motion.button>

                  {c.no_button_enabled && (
                    <motion.button
                      type="button"
                      animate={{ scale: noScale }}
                      onClick={() => setNoClicks((prev) => prev + 1)}
                      className={`rounded-full border px-5 py-2.5 text-xs font-bold transition ${
                        isLight
                          ? "border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200"
                          : "border-white/20 bg-white/10 text-slate-300 hover:bg-white/20"
                      }`}
                    >
                      {c.no_button_text}
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 3: FINAL BIRTHDAY REVEAL */}
          {stage === 3 && (
            <motion.div
              key="stage-reveal"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="w-full space-y-10"
            >
              <div
                className={`rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
                  isLight
                    ? "border-white bg-white/80 text-slate-800 shadow-pink-200/60"
                    : "border-white/20 bg-white/10 text-white shadow-black/50"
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
                  className="text-4xl font-extrabold sm:text-6xl"
                >
                  {resolvedHeadline}
                </h1>

                <p className="mx-auto mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed opacity-90">
                  {wish.message.slice(0, typedCount)}
                  {c.typewriter_effect && typedCount < wish.message.length && (
                    <span
                      style={{ backgroundColor: c.primary_color }}
                      className="ml-0.5 inline-block h-5 w-0.5 animate-pulse align-middle"
                    />
                  )}
                </p>

                {c.show_sender_name && (
                  <div
                    style={{ color: c.secondary_color }}
                    className="mt-7 text-sm font-bold"
                  >
                    {c.signature_prefix} {wish.sender_name}
                  </div>
                )}

                {c.footer_note && (
                  <p className="mt-5 border-t border-current/10 pt-4 text-xs opacity-65">
                    {c.footer_note}
                  </p>
                )}
              </div>

              <MediaCollection
                items={wish.media_items}
                layout={c.media_layout}
                primaryColor={c.primary_color}
                captionClassName={isLight ? "text-slate-700" : "text-slate-200"}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
