import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Sparkles, PartyPopper } from "lucide-react";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { getBgClass, getFontClass, MediaCollection, ParticleLayer } from "./TemplateEffects";

interface TemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
}

export const CuteTemplate: React.FC<TemplateProps> = ({ wish, customization }) => {
  const c = mergeCustomization("CUTE", customization ?? wish.customization);
  const [typedCount, setTypedCount] = useState(c.typewriter_effect ? 0 : wish.message.length);

  useEffect(() => {
    if (c.confetti_enabled) {
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.65 },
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
    }, 24);
    return () => window.clearInterval(t);
  }, [c.typewriter_effect, wish.message]);

  const { wrapper: bgClass, isLight } = getBgClass(c.bg_style);
  const fontClass = getFontClass(c.font_style);
  const headline = c.reveal_headline.replaceAll("{name}", wish.recipient_name);

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 py-14 ${bgClass} ${fontClass}`}>
      <ParticleLayer
        effect={c.particle_effect}
        primaryColor={c.primary_color}
        secondaryColor={c.secondary_color}
      />

      <div className="relative z-10 mx-auto max-w-4xl space-y-10">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 220, damping: 16 }}
          className={`rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
            isLight
              ? "border-white bg-white/75 text-slate-800 shadow-pink-200/60"
              : "border-white/20 bg-white/10 text-white shadow-black/50"
          }`}
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.2, repeat: Infinity }}
            style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color }}
            className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
          >
            <PartyPopper className="h-4 w-4" />
            <span>{c.reveal_eyebrow}</span>
            <Sparkles className="h-4 w-4" />
          </motion.div>

          <h1
            style={{ color: isLight ? c.primary_color : "#ffffff" }}
            className="text-4xl font-extrabold sm:text-6xl"
          >
            {headline}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl whitespace-pre-line text-lg leading-relaxed opacity-90">
            {wish.message.slice(0, typedCount)}
          </p>

          {c.show_sender_name && (
            <div style={{ color: c.secondary_color }} className="mt-6 text-sm font-semibold">
              {c.signature_prefix} {wish.sender_name}
            </div>
          )}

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
          captionClassName={isLight ? "text-rose-700 font-semibold" : "text-slate-200"}
        />
      </div>
    </div>
  );
};
