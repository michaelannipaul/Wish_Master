import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { getBgClass, getFontClass, MediaCollection, ParticleLayer } from "./TemplateEffects";

interface TemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
}

export const RomanticTemplate: React.FC<TemplateProps> = ({ wish, customization }) => {
  const c = mergeCustomization("ROMANTIC", customization ?? wish.customization);
  const [typedCount, setTypedCount] = useState(c.typewriter_effect ? 0 : wish.message.length);

  useEffect(() => {
    if (c.confetti_enabled) {
      confetti({
        particleCount: 60,
        spread: 70,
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
    const timer = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= wish.message.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 28);
    return () => window.clearInterval(timer);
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

      <div className="relative z-10 mx-auto max-w-3xl space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className={`rounded-3xl border p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12 ${
            isLight
              ? "border-white bg-white/80 text-slate-800 shadow-rose-200/60"
              : "border-rose-300/20 bg-white/[0.05] text-rose-50 shadow-rose-950/70"
          }`}
        >
          <Heart
            style={{ color: c.primary_color, fill: c.primary_color }}
            className="mx-auto mb-4 h-9 w-9 animate-pulse"
          />

          <p style={{ color: c.secondary_color }} className="mb-2 text-xs font-bold uppercase tracking-widest">
            {c.reveal_eyebrow}
          </p>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{headline}</h1>

          <p className="mx-auto mt-7 min-h-[5rem] max-w-2xl whitespace-pre-line text-lg leading-relaxed opacity-90">
            {wish.message.slice(0, typedCount)}
            {c.typewriter_effect && typedCount < wish.message.length && (
              <span
                style={{ backgroundColor: c.primary_color }}
                className="ml-0.5 inline-block h-5 w-0.5 animate-pulse align-middle"
              />
            )}
          </p>

          {c.show_sender_name && (
            <div style={{ color: c.primary_color }} className="mt-8 text-sm font-medium italic">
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
          captionClassName={isLight ? "text-rose-700" : "text-rose-200"}
        />
      </div>
    </div>
  );
};
