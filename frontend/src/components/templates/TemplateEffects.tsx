import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Heart, RotateCcw, Sparkles } from "lucide-react";
import { resolveMediaUrl } from "../../api/client";
import type {
  BgStyle,
  FontStyle,
  MediaItem,
  MediaLayout,
  ParticleEffect,
  PromptCharacter,
} from "../../types";
import { SurpriseMediaCard } from "./SurpriseMedia";

export function getBgClass(bgStyle: BgStyle): { wrapper: string; isLight: boolean } {
  switch (bgStyle) {
    case "pastel-clouds":
      return {
        wrapper: "bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100 text-slate-800",
        isLight: true,
      };
    case "soft-sunset":
      return {
        wrapper: "bg-gradient-to-br from-orange-100 via-rose-100 to-purple-200 text-slate-800",
        isLight: true,
      };
    case "midnight-rose":
      return {
        wrapper: "bg-gradient-to-b from-[#19051e] via-[#2b092c] to-[#0f0417] text-rose-50",
        isLight: false,
      };
    case "neon-party":
      return {
        wrapper:
          "bg-slate-950 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.22),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(232,121,249,0.25),_transparent_45%)] text-white",
        isLight: false,
      };
    case "obsidian-gold":
      return {
        wrapper:
          "bg-[#070709] bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.16),_transparent_50%)] text-amber-50",
        isLight: false,
      };
    case "starry-pixel":
    default:
      return {
        wrapper:
          "bg-[#090d1f] bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.18),_transparent_45%),radial-gradient(circle_at_bottom,_rgba(244,114,182,0.15),_transparent_50%)] text-sky-50",
        isLight: false,
      };
  }
}

export function getFontClass(fontStyle: FontStyle): string {
  switch (fontStyle) {
    case "romantic-serif":
    case "elegant-display":
      return "font-serif";
    case "pixel-arcade":
      return "font-mono";
    case "playful":
    case "modern-clean":
    default:
      return "font-display";
  }
}

export const ParticleLayer: React.FC<{
  effect: ParticleEffect;
  primaryColor: string;
  secondaryColor: string;
}> = ({ effect, primaryColor, secondaryColor }) => {
  if (effect === "none") return null;

  const positions = [8, 22, 38, 56, 74, 88];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {positions.map((left, idx) => {
        const color = idx % 2 === 0 ? primaryColor : secondaryColor;
        const duration = 9 + (idx % 4) * 2;
        const delay = idx * 0.65;

        if (effect === "balloons") {
          return (
            <motion.div
              key={idx}
              initial={{ y: "110vh", opacity: 0.85 }}
              animate={{ y: "-20vh", opacity: [0.75, 0.95, 0] }}
              transition={{ duration, repeat: Infinity, delay, ease: "easeInOut" }}
              style={{ left: `${left}%` }}
              className="absolute bottom-0 flex flex-col items-center"
            >
              <div
                style={{ backgroundColor: color }}
                className="h-14 w-11 rounded-full opacity-80 shadow-lg"
              />
              <div className="h-10 w-0.5 bg-slate-400/40" />
            </motion.div>
          );
        }

        if (effect === "hearts") {
          return (
            <motion.div
              key={idx}
              initial={{ y: "105vh", opacity: 0 }}
              animate={{ y: "-15vh", opacity: [0, 0.6, 0] }}
              transition={{ duration, repeat: Infinity, delay }}
              style={{ left: `${left}%`, color }}
              className="absolute bottom-0"
            >
              <Heart className="h-7 w-7 fill-current opacity-65" />
            </motion.div>
          );
        }

        if (effect === "petals" || effect === "confetti") {
          return (
            <motion.div
              key={idx}
              initial={{ y: "-10vh", rotate: 0, opacity: 0.85 }}
              animate={{
                y: "110vh",
                x: [0, idx % 2 === 0 ? 28 : -28, 0],
                rotate: 360,
                opacity: [0.85, 0.9, 0],
              }}
              transition={{ duration: duration - 1, repeat: Infinity, delay, ease: "linear" }}
              style={{ left: `${left}%`, backgroundColor: color }}
              className={`absolute top-0 ${
                effect === "petals"
                  ? "h-4 w-3 rounded-tl-full rounded-br-full opacity-75"
                  : "h-3 w-2 rounded-sm opacity-85"
              }`}
            />
          );
        }

        // sparkles or stars
        if (effect === "stars") {
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0.2 }}
              animate={{ opacity: [0.2, 1, 0.2], scale: [0.85, 1.15, 0.85] }}
              transition={{ duration: 2 + idx * 0.35, repeat: Infinity, delay }}
              style={{ left: `${left}%`, top: `${10 + ((idx * 17) % 75)}%`, backgroundColor: color }}
              className="absolute h-2 w-2 shadow-[0_0_8px_currentColor]"
            />
          );
        }

        return (
          <motion.div
            key={idx}
            initial={{ opacity: 0.2, scale: 0.7 }}
            animate={{ opacity: [0.2, 0.9, 0.2], scale: [0.7, 1.2, 0.7] }}
            transition={{ duration: 3 + idx * 0.4, repeat: Infinity, delay }}
            style={{ left: `${left}%`, top: `${15 + ((idx * 13) % 70)}%`, color }}
            className="absolute"
          >
            <Sparkles className="h-5 w-5" />
          </motion.div>
        );
      })}
    </div>
  );
};

export const MascotIllustration: React.FC<{
  character: PromptCharacter;
  imageUrl?: string | null;
  pleading: boolean;
  primaryColor: string;
}> = ({ character, imageUrl, pleading, primaryColor }) => {
  if (character === "custom_image" && imageUrl) {
    return (
      <motion.img
        src={resolveMediaUrl(imageUrl)}
        alt="Surprise mascot"
        animate={{ y: [0, -6, 0], rotate: pleading ? [-2, 2, -2] : 0 }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="h-28 w-28 rounded-2xl object-cover shadow-lg border-2 border-white/70"
      />
    );
  }

  return (
    <motion.div
      animate={{ y: [0, -6, 0], rotate: pleading ? [-3, 3, -3] : 0 }}
      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      className="flex h-28 w-28 items-center justify-center"
    >
      {character === "bunny" && (
        <svg viewBox="0 0 120 120" className="h-28 w-28">
          <ellipse cx="42" cy="28" rx="10" ry="24" fill="#fff" stroke={primaryColor} strokeWidth="3" />
          <ellipse cx="78" cy="28" rx="10" ry="24" fill="#fff" stroke={primaryColor} strokeWidth="3" />
          <ellipse cx="42" cy="28" rx="5" ry="15" fill={primaryColor} opacity="0.35" />
          <ellipse cx="78" cy="28" rx="5" ry="15" fill={primaryColor} opacity="0.35" />
          <circle cx="60" cy="72" r="32" fill="#fff" stroke={primaryColor} strokeWidth="3" />
          <circle cx="48" cy="68" r={pleading ? 5 : 4} fill="#1e293b" />
          <circle cx="72" cy="68" r={pleading ? 5 : 4} fill="#1e293b" />
          {pleading && (
            <>
              <circle cx="46" cy="66" r="1.8" fill="#fff" />
              <circle cx="70" cy="66" r="1.8" fill="#fff" />
            </>
          )}
          <ellipse cx="39" cy="77" rx="5" ry="3" fill={primaryColor} opacity="0.4" />
          <ellipse cx="81" cy="77" rx="5" ry="3" fill={primaryColor} opacity="0.4" />
          <path
            d={pleading ? "M54 83 Q60 79 66 83" : "M53 80 Q60 87 67 80"}
            fill="none"
            stroke="#1e293b"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {character === "cat" && (
        <svg viewBox="0 0 120 120" className="h-28 w-28">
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
        </svg>
      )}

      {character === "bear" && (
        <svg viewBox="0 0 120 120" className="h-28 w-28">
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
        </svg>
      )}

      {character === "heart" && (
        <svg viewBox="0 0 120 120" className="h-28 w-28">
          <path
            d="M60 100 C60 100 16 72 16 42 C16 25 30 16 44 16 C53 16 58 22 60 27 C62 22 67 16 76 16 C90 16 104 25 104 42 C104 72 60 100 60 100 Z"
            fill={primaryColor}
            opacity="0.9"
          />
          <circle cx="47" cy="48" r={pleading ? 4.5 : 3.5} fill="#fff" />
          <circle cx="73" cy="48" r={pleading ? 4.5 : 3.5} fill="#fff" />
          <path
            d={pleading ? "M54 63 Q60 58 66 63" : "M52 59 Q60 67 68 59"}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}
    </motion.div>
  );
};

export const MediaCollection: React.FC<{
  items: MediaItem[];
  layout: MediaLayout;
  primaryColor: string;
  captionClassName?: string;
  fit?: "cover" | "contain";
  onVideoUnmute?: () => void;
}> = ({
  items,
  layout,
  primaryColor,
  captionClassName = "text-slate-200",
  fit = "cover",
  onVideoUnmute,
}) => {
  const [idx, setIdx] = useState(0);

  if (items.length === 0) return null;

  if (layout === "filmstrip") {
    return (
      <div className="rounded-2xl border-y-8 border-dashed border-amber-300/60 bg-black/80 p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-amber-300/80">
          <span>35MM BIRTHDAY REEL</span>
          <span>{items.length} FRAMES</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item, i) => (
            <div
              key={`${item.url}-${i}`}
              className="rounded-lg border border-white/15 bg-slate-950 p-2"
            >
              <SurpriseMediaCard
                item={item}
                index={i}
                fit={fit}
                onVideoUnmute={onVideoUnmute}
                captionClassName="text-amber-200 font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (layout === "slideshow") {
    const safeIdx = idx % items.length;
    return (
      <div className="rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-xl shadow-xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={safeIdx}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          >
            <SurpriseMediaCard
              item={items[safeIdx]}
              index={safeIdx}
              fit={fit}
              onVideoUnmute={onVideoUnmute}
              captionClassName={captionClassName}
            />
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev - 1 + items.length) % items.length)}
              className="rounded-full bg-white/15 p-2 hover:bg-white/25 transition"
              aria-label="Previous memory"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {items.map((_, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setIdx(i)}
                  style={i === safeIdx ? { backgroundColor: primaryColor } : undefined}
                  className={`h-2 rounded-full transition-all ${
                    i === safeIdx ? "w-6" : "w-2 bg-white/30"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev + 1) % items.length)}
              className="rounded-full bg-white/15 p-2 hover:bg-white/25 transition"
              aria-label="Next memory"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  if (layout === "deck") {
    const safeIdx = idx % items.length;
    return (
      <div className="space-y-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={safeIdx}
            initial={{ x: 70, opacity: 0, rotate: 3 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: -70, opacity: 0, rotate: -3 }}
            transition={{ type: "spring", stiffness: 250, damping: 20 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50 || info.offset.x > 50) {
                setIdx((prev) => (prev + 1) % items.length);
              }
            }}
            className="cursor-grab active:cursor-grabbing rounded-3xl border border-white/20 bg-white/10 p-4 backdrop-blur-xl shadow-2xl"
          >
            <SurpriseMediaCard
              item={items[safeIdx]}
              index={safeIdx}
              fit={fit}
              onVideoUnmute={onVideoUnmute}
              captionClassName={captionClassName}
            />
          </motion.div>
        </AnimatePresence>

        {items.length > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setIdx(0)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <span className="text-xs font-semibold opacity-75">
              Card {safeIdx + 1} of {items.length} (Swipe or Tap Next)
            </span>
            <button
              type="button"
              onClick={() => setIdx((prev) => (prev + 1) % items.length)}
              style={{ backgroundColor: primaryColor }}
              className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-bold text-white"
            >
              Next Card
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  if (layout === "polaroid") {
    return (
      <div className="grid gap-8 sm:grid-cols-2">
        {items.map((item, i) => (
          <motion.div
            key={`${item.url}-${i}`}
            whileHover={{ rotate: 0, scale: 1.03 }}
            style={{ rotate: i % 2 === 0 ? -2 : 2 }}
            className="rounded-2xl bg-white p-3.5 pb-5 shadow-xl border border-rose-100"
          >
            <SurpriseMediaCard
              item={item}
              index={i}
              captionClassName="text-slate-700 font-semibold"
            />
          </motion.div>
        ))}
      </div>
    );
  }

  // grid
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {items.map((item, i) => (
        <div
          key={`${item.url}-${i}`}
          className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xl shadow-xl"
        >
          <SurpriseMediaCard
            item={item}
            index={i}
            captionClassName={captionClassName}
          />
        </div>
      ))}
    </div>
  );
};
