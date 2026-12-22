import React, { useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import {
  Camera,
  Crown,
  Gift,
  Heart,
  Moon,
  Sparkles,
  Trophy,
  Zap,
  Flower2,
  Glasses,
  Award,
  Cake,
  Users,
} from "lucide-react";
import { resolveMediaUrl } from "../../api/client";
import type { PromptCharacter, TemplateTheme, WishCustomization } from "../../types";
import { DEFAULT_GATE_BY_GENRE, getGenreForTheme } from "../../config/genreGates";

interface GenreGateSceneProps {
  theme: TemplateTheme;
  customization: WishCustomization;
  isLight: boolean;
  onUnlock: () => void;
  onNoInteract?: () => void;
}

const GenreEmblem: React.FC<{
  character: PromptCharacter;
  imageUrl?: string | null;
  primaryColor: string;
  secondaryColor: string;
  pleading: boolean;
}> = ({ character, imageUrl, primaryColor, secondaryColor, pleading }) => {
  if (character === "custom_image" && imageUrl) {
    return (
      <motion.img
        src={resolveMediaUrl(imageUrl)}
        alt="Surprise emblem"
        animate={{ y: [0, -6, 0], rotate: pleading ? [-3, 3, -3] : 0 }}
        transition={{ duration: pleading ? 0.5 : 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="h-24 w-24 rounded-2xl object-cover shadow-lg border-2 border-white/70"
      />
    );
  }

  // Cute inline SVG mascots
  if (character === "bunny") {
    return (
      <motion.svg
        viewBox="0 0 120 120"
        className="h-24 w-24"
        animate={{ y: [0, -5, 0], rotate: pleading ? [-3, 3, -3] : 0 }}
        transition={{ duration: pleading ? 0.5 : 2.2, repeat: Infinity }}
      >
        <ellipse cx="42" cy="28" rx="10" ry="24" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <ellipse cx="78" cy="28" rx="10" ry="24" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <ellipse cx="42" cy="28" rx="5" ry="15" fill={primaryColor} opacity="0.35" />
        <ellipse cx="78" cy="28" rx="5" ry="15" fill={primaryColor} opacity="0.35" />
        <circle cx="60" cy="72" r="32" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <circle cx="48" cy="68" r={pleading ? 5 : 4} fill="#1e293b" />
        <circle cx="72" cy="68" r={pleading ? 5 : 4} fill="#1e293b" />
        <ellipse cx="39" cy="77" rx="5" ry="3" fill={primaryColor} opacity="0.4" />
        <ellipse cx="81" cy="77" rx="5" ry="3" fill={primaryColor} opacity="0.4" />
        <path
          d={pleading ? "M54 83 Q60 79 66 83" : "M53 80 Q60 87 67 80"}
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </motion.svg>
    );
  }

  if (character === "teddy" || character === "bear") {
    return (
      <motion.svg
        viewBox="0 0 120 120"
        className="h-24 w-24"
        animate={{ y: [0, -5, 0], rotate: pleading ? [-3, 3, -3] : 0 }}
        transition={{ duration: pleading ? 0.5 : 2.2, repeat: Infinity }}
      >
        <circle cx="34" cy="40" r="14" fill="#fde68a" stroke={primaryColor} strokeWidth="3" />
        <circle cx="86" cy="40" r="14" fill="#fde68a" stroke={primaryColor} strokeWidth="3" />
        <circle cx="60" cy="68" r="34" fill="#fef3c7" stroke={primaryColor} strokeWidth="3" />
        <ellipse cx="60" cy="76" rx="13" ry="10" fill="#fff" />
        <circle cx="48" cy="62" r={pleading ? 5 : 4} fill="#1e293b" />
        <circle cx="72" cy="62" r={pleading ? 5 : 4} fill="#1e293b" />
        <circle cx="60" cy="73" r="3.5" fill="#1e293b" />
        <path
          d={pleading ? "M54 82 Q60 78 66 82" : "M54 79 Q60 85 66 79"}
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </motion.svg>
    );
  }

  if (character === "cat") {
    return (
      <motion.svg
        viewBox="0 0 120 120"
        className="h-24 w-24"
        animate={{ y: [0, -5, 0], rotate: pleading ? [-3, 3, -3] : 0 }}
        transition={{ duration: pleading ? 0.5 : 2.2, repeat: Infinity }}
      >
        <polygon points="28,54 36,20 56,42" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <polygon points="92,54 84,20 64,42" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <circle cx="60" cy="70" r="32" fill="#fff" stroke={primaryColor} strokeWidth="3" />
        <circle cx="48" cy="66" r={pleading ? 5 : 4} fill="#1e293b" />
        <circle cx="72" cy="66" r={pleading ? 5 : 4} fill="#1e293b" />
        <polygon points="57,74 63,74 60,78" fill={primaryColor} />
        <path
          d={pleading ? "M54 85 Q60 81 66 85" : "M52 82 Q60 88 68 82"}
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </motion.svg>
    );
  }

  // Genre icon emblems with expressive motion
  const IconMap: Record<string, React.ReactNode> = {
    cake: <Cake className="h-12 w-12" style={{ color: primaryColor }} />,
    heart: <Heart className="h-12 w-12 fill-current" style={{ color: primaryColor }} />,
    sealed_heart: <Heart className="h-12 w-12 fill-current" style={{ color: primaryColor }} />,
    moon_stars: <Moon className="h-12 w-12" style={{ color: primaryColor }} />,
    rose: <Flower2 className="h-12 w-12" style={{ color: primaryColor }} />,
    couple_silhouette: <Users className="h-12 w-12" style={{ color: secondaryColor }} />,
    party_shades: <Glasses className="h-12 w-12" style={{ color: primaryColor }} />,
    polaroid_cam: <Camera className="h-12 w-12" style={{ color: primaryColor }} />,
    trophy: <Trophy className="h-12 w-12" style={{ color: secondaryColor }} />,
    lightning_star: <Zap className="h-12 w-12" style={{ color: primaryColor }} />,
    gold_crest: <Crown className="h-12 w-12" style={{ color: primaryColor }} />,
    champagne_star: <Sparkles className="h-12 w-12" style={{ color: primaryColor }} />,
    laurel_seal: <Award className="h-12 w-12" style={{ color: primaryColor }} />,
    pixel_gift: <Gift className="h-12 w-12" style={{ color: primaryColor }} />,
    pixel_cake: <Cake className="h-12 w-12" style={{ color: secondaryColor }} />,
    pixel_heart: <Heart className="h-12 w-12 fill-current" style={{ color: secondaryColor }} />,
  };

  return (
    <motion.div
      animate={{
        y: [0, -6, 0],
        scale: pleading ? [1, 1.08, 0.96, 1] : 1,
        rotate: pleading ? [-4, 4, -4, 0] : 0,
      }}
      transition={{ duration: pleading ? 0.55 : 2.4, repeat: Infinity, ease: "easeInOut" }}
      className="flex h-24 w-24 items-center justify-center"
    >
      {IconMap[character] ?? <Gift className="h-12 w-12" style={{ color: primaryColor }} />}
    </motion.div>
  );
};

export const GenreGateScene: React.FC<GenreGateSceneProps> = ({
  theme,
  customization: c,
  isLight,
  onUnlock,
  onNoInteract,
}) => {
  const genre = getGenreForTheme(theme);
  const preset = DEFAULT_GATE_BY_GENRE[genre];
  const [noClicks, setNoClicks] = useState(0);

  const yesScale = Math.min(1 + noClicks * 0.1, 1.38);
  const noScale = Math.max(1 - noClicks * 0.1, 0.65);

  const responses = c.no_responses?.length ? c.no_responses : preset.noResponses;
  const currentNoResponse =
    noClicks > 0 ? responses[(noClicks - 1) % responses.length] : null;

  const handleYes = () => {
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.65 },
      colors: [c.primary_color, c.secondary_color, "#ffffff"],
    });
    onUnlock();
  };

  const handleNo = () => {
    onNoInteract?.();
    setNoClicks((prev) => prev + 1);
  };

  // Distinct shell styling per genre
  const shellClass = (() => {
    switch (genre) {
      case "romantic":
        return "rounded-3xl border border-rose-300/35 bg-gradient-to-b from-[#2a0929]/90 to-[#140417]/95 text-rose-50 shadow-[0_0_50px_rgba(244,63,94,0.25)] backdrop-blur-xl";
      case "friends":
        return "rounded-3xl border-2 border-cyan-400/60 bg-slate-950/90 text-white shadow-[0_0_45px_rgba(34,211,238,0.28)] backdrop-blur-xl";
      case "elegant":
        return "rounded-2xl border border-amber-400/45 bg-[#0c0c0f]/95 text-amber-50 shadow-2xl ring-1 ring-inset ring-amber-300/20 backdrop-blur-xl";
      case "retro":
        return "rounded-lg border-4 border-sky-400 bg-[#0b1026]/95 text-sky-50 font-mono shadow-[0_0_32px_rgba(56,189,248,0.3)]";
      case "cute":
      default:
        return isLight
          ? "rounded-3xl border-2 border-white bg-white/90 text-slate-800 shadow-2xl shadow-pink-200/60 backdrop-blur-xl"
          : "rounded-3xl border border-white/20 bg-slate-900/85 text-white shadow-2xl backdrop-blur-xl";
    }
  })();

  return (
    <motion.div
      key={`gate-${genre}`}
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 240, damping: 20 }}
      className={`w-full max-w-lg overflow-hidden ${shellClass}`}
    >
      {/* Top Window / Header Bar */}
      <div
        className={`flex items-center gap-3 border-b px-4 py-3 ${
          genre === "cute" && isLight
            ? "border-slate-200/80 bg-slate-100/80"
            : genre === "retro"
            ? "border-sky-400/40 bg-sky-950/60"
            : "border-white/10 bg-white/[0.04]"
        }`}
      >
        {(genre === "cute" || genre === "friends") && (
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-400" />
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="h-3 w-3 rounded-full bg-emerald-400" />
          </div>
        )}
        <div
          className={`flex-1 truncate rounded-full px-3 py-1 text-center text-[11px] font-semibold tracking-wider ${
            genre === "cute" && isLight
              ? "bg-white text-slate-500"
              : genre === "elegant"
              ? "text-amber-300 uppercase tracking-[0.25em]"
              : genre === "retro"
              ? "bg-black/40 text-sky-300"
              : "bg-black/30 text-slate-200"
          }`}
        >
          {c.prompt_bar_url || preset.barUrl}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-7 text-center sm:p-9">
        <span
          style={{
            backgroundColor: `${c.secondary_color}24`,
            color: genre === "cute" && isLight ? c.primary_color : c.secondary_color,
          }}
          className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest"
        >
          {c.prompt_badge || preset.badge}
        </span>

        <h2 className="mt-3 text-balance text-2xl font-extrabold leading-tight sm:text-3xl">
          {c.prompt_title || preset.title}
        </h2>

        <div className="my-5 flex justify-center">
          <div
            style={{ borderColor: `${c.primary_color}4D` }}
            className={`rounded-3xl border-2 p-4 shadow-inner ${
              genre === "cute" && isLight ? "bg-white/70" : "bg-white/[0.06]"
            }`}
          >
            <GenreEmblem
              character={c.prompt_character || preset.defaultMascot}
              imageUrl={c.prompt_character_image_url}
              primaryColor={c.primary_color}
              secondaryColor={c.secondary_color}
              pleading={noClicks > 0}
            />
          </div>
        </div>

        <p className="text-balance text-base font-semibold opacity-90">
          {c.prompt_question || preset.question}
        </p>

        {currentNoResponse && (
          <motion.div
            key={noClicks}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ borderColor: c.primary_color }}
            className={`mx-auto mt-4 max-w-xs rounded-2xl border px-4 py-2 text-xs font-bold shadow-md ${
              genre === "cute" && isLight
                ? "bg-pink-50 text-rose-600"
                : "bg-white/10 text-pink-100"
            }`}
          >
            {currentNoResponse}
          </motion.div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <motion.button
            type="button"
            animate={{ scale: yesScale }}
            whileHover={{ scale: yesScale * 1.04 }}
            whileTap={{ scale: yesScale * 0.96 }}
            onClick={handleYes}
            style={{
              background: `linear-gradient(135deg, ${c.primary_color}, ${c.secondary_color})`,
            }}
            className="rounded-full px-7 py-3 text-sm font-extrabold text-white shadow-lg"
          >
            {c.yes_button_text || preset.yesText}
          </motion.button>

          {c.no_button_enabled && (
            <motion.button
              type="button"
              animate={{ scale: noScale }}
              onClick={handleNo}
              className={`rounded-full border px-5 py-2.5 text-xs font-bold transition ${
                genre === "cute" && isLight
                  ? "border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200"
                  : "border-white/25 bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              {c.no_button_text || preset.noText}
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
