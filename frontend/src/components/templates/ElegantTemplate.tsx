import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { getBgClass, getFontClass, MediaCollection, ParticleLayer } from "./TemplateEffects";

interface TemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
}

export const ElegantTemplate: React.FC<TemplateProps> = ({ wish, customization }) => {
  const c = mergeCustomization("ELEGANT", customization ?? wish.customization);
  const [typedCount, setTypedCount] = useState(c.typewriter_effect ? 0 : wish.message.length);

  useEffect(() => {
    if (c.confetti_enabled) {
      confetti({
        particleCount: 65,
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
    const t = window.setInterval(() => {
      setTypedCount((prev) => {
        if (prev >= wish.message.length) {
          window.clearInterval(t);
          return prev;
        }
        return prev + 1;
      });
    }, 26);
    return () => window.clearInterval(t);
  }, [c.typewriter_effect, wish.message]);

  const { wrapper: bgClass, isLight } = getBgClass(c.bg_style);
  const fontClass = getFontClass(c.font_style);
  const headline = c.reveal_headline.replaceAll("{name}", wish.recipient_name);

  return (
    <div className={`relative min-h-screen overflow-hidden px-4 py-16 ${bgClass} ${fontClass}`}>
      <ParticleLayer
        effect={c.particle_effect}
        primaryColor={c.primary_color}
        secondaryColor={c.secondary_color}
      />

      <div className="relative z-10 mx-auto max-w-4xl space-y-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          style={{ borderColor: `${c.primary_color}4D` }}
          className={`rounded-3xl border p-10 text-center shadow-2xl backdrop-blur-xl sm:p-14 ${
            isLight
              ? "bg-white/80 text-slate-800"
              : "bg-gradient-to-b from-white/[0.04] to-transparent text-amber-50"
          }`}
        >
          <div
            style={{ borderColor: `${c.primary_color}66`, backgroundColor: `${c.primary_color}1A` }}
            className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border"
          >
            <Crown style={{ color: c.primary_color }} className="h-5 w-5" />
          </div>

          <p style={{ color: c.primary_color }} className="text-xs uppercase tracking-[0.35em]">
            {c.reveal_eyebrow}
          </p>

          <h1 className="mt-3 text-4xl font-semibold tracking-wide sm:text-6xl">{headline}</h1>

          <div
            style={{
              background: `linear-gradient(90deg, transparent, ${c.primary_color}, transparent)`,
            }}
            className="mx-auto my-7 h-px w-24 opacity-70"
          />

          <p className="mx-auto max-w-2xl whitespace-pre-line text-lg leading-relaxed opacity-90">
            {wish.message.slice(0, typedCount)}
          </p>

          {c.show_sender_name && (
            <p
              style={{ color: c.secondary_color }}
              className="mt-8 text-xs uppercase tracking-[0.25em]"
            >
              {c.signature_prefix} {wish.sender_name}
            </p>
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
          captionClassName={isLight ? "text-slate-700" : "text-amber-200/90"}
        />
      </div>
    </div>
  );
};
