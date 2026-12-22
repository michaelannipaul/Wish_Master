import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { getBgClass, getFontClass, MediaCollection, ParticleLayer } from "./TemplateEffects";

interface TemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
}

export const FriendsTemplate: React.FC<TemplateProps> = ({ wish, customization }) => {
  const c = mergeCustomization("FRIENDS", customization ?? wish.customization);
  const [typedCount, setTypedCount] = useState(c.typewriter_effect ? 0 : wish.message.length);

  useEffect(() => {
    if (c.confetti_enabled) {
      confetti({
        particleCount: 110,
        spread: 85,
        origin: { y: 0.6 },
        colors: [c.primary_color, c.secondary_color, "#ffffff"],
      });
    }
  }, [c.confetti_enabled, c.primary_color, c.secondary_color]);

  useEffect(() => {
    if (!c.typewriter_effect) {
      setTypedCount(wish.message.length);
      return;
    }
    setTypedCount(0);
    const t = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= wish.message.length) {
          window.clearInterval(t);
          return prev;
        }
        return prev + 1;
      });
    }, 22);
    return () => window.clearInterval(t);
  }, [c.typewriter_effect, wish.message]);

  const { wrapper: bgClass, isLight } = getBgClass(c.bg_style);
  const fontClass = getFontClass(c.font_style);
  const headline = c.reveal_headline.replaceAll("{name}", wish.recipient_name.toUpperCase());

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 py-14 ${bgClass} ${fontClass}`}>
      <ParticleLayer
        effect={c.particle_effect}
        primaryColor={c.primary_color}
        secondaryColor={c.secondary_color}
      />

      <div className="relative z-10 mx-auto max-w-3xl space-y-10">
        <motion.div
          initial={{ scale: 0.8, rotate: -2, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 14 }}
          style={{ borderColor: `${c.primary_color}80` }}
          className={`rounded-3xl border-2 p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
            isLight ? "bg-white/85 text-slate-800" : "bg-slate-900/80 text-white"
          }`}
        >
          <div
            style={{
              background: `linear-gradient(90deg, ${c.primary_color}, ${c.secondary_color})`,
            }}
            className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{c.reveal_eyebrow}</span>
          </div>

          <h1
            style={{
              backgroundImage: `linear-gradient(90deg, ${c.primary_color}, ${c.secondary_color})`,
            }}
            className="bg-clip-text text-4xl font-black tracking-tight text-transparent sm:text-6xl"
          >
            {headline}
          </h1>

          <p className="mx-auto mt-6 max-w-xl whitespace-pre-line text-lg font-medium leading-relaxed opacity-90">
            {wish.message.slice(0, typedCount)}
          </p>

          <div className="mt-6 flex items-center justify-center gap-4">
            {c.show_sender_name && (
              <span style={{ color: c.primary_color }} className="text-sm font-bold">
                {c.signature_prefix} {wish.sender_name}
              </span>
            )}
            {c.confetti_enabled && (
              <button
                type="button"
                onClick={() =>
                  confetti({
                    particleCount: 70,
                    spread: 70,
                    origin: { y: 0.7 },
                    colors: [c.primary_color, c.secondary_color, "#ffffff"],
                  })
                }
                style={{ borderColor: `${c.secondary_color}66`, color: c.secondary_color }}
                className="rounded-full border bg-white/10 px-3.5 py-1 text-xs font-bold hover:bg-white/20 transition"
              >
                More Confetti!
              </button>
            )}
          </div>

          {c.footer_note && (
            <p className="mt-5 border-t border-current/10 pt-4 text-xs opacity-65">
              {c.footer_note}
            </p>
          )}
        </motion.div>

        <MediaCollection
          items={wish.media_items}
          layout={c.media_layout}
          primaryColor={c.primary_color}
          captionClassName={isLight ? "text-slate-700 font-bold" : "text-cyan-200 font-bold"}
        />
      </div>
    </div>
  );
};
