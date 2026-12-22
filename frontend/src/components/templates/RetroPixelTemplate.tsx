import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import type { PublicWishData, WishCustomization } from "../../types";
import { mergeCustomization } from "../../config/templateDefaults";
import { getBgClass, getFontClass, MediaCollection, ParticleLayer } from "./TemplateEffects";

interface RetroPixelTemplateProps {
  wish: PublicWishData;
  customization?: Partial<WishCustomization> | null;
}

const PixelCakeSvg: React.FC<{ primaryColor: string; secondaryColor: string }> = ({
  primaryColor,
  secondaryColor,
}) => (
  <svg viewBox="0 0 64 64" className="mx-auto h-24 w-24" shapeRendering="crispEdges">
    {/* Candle flames */}
    <rect x="22" y="8" width="4" height="4" fill="#fde047" />
    <rect x="30" y="6" width="4" height="6" fill="#fde047" />
    <rect x="38" y="8" width="4" height="4" fill="#fde047" />
    {/* Candles */}
    <rect x="22" y="12" width="4" height="8" fill={primaryColor} />
    <rect x="30" y="12" width="4" height="8" fill={secondaryColor} />
    <rect x="38" y="12" width="4" height="8" fill={primaryColor} />
    {/* Frosting */}
    <rect x="14" y="20" width="36" height="8" fill="#fdf2f8" />
    <rect x="14" y="28" width="6" height="4" fill="#fdf2f8" />
    <rect x="28" y="28" width="8" height="4" fill="#fdf2f8" />
    <rect x="44" y="28" width="6" height="4" fill="#fdf2f8" />
    {/* Cake layers */}
    <rect x="14" y="28" width="36" height="10" fill={secondaryColor} opacity="0.85" />
    <rect x="10" y="38" width="44" height="14" fill={primaryColor} />
    {/* Plate */}
    <rect x="6" y="52" width="52" height="4" fill="#94a3b8" />
  </svg>
);

export const RetroPixelTemplate: React.FC<RetroPixelTemplateProps> = ({
  wish,
  customization,
}) => {
  const c = mergeCustomization("RETRO_PIXEL", customization ?? wish.customization);
  const [typedCount, setTypedCount] = useState(c.typewriter_effect ? 0 : wish.message.length);

  useEffect(() => {
    if (c.confetti_enabled) {
      confetti({
        particleCount: 80,
        spread: 75,
        origin: { y: 0.6 },
        colors: [c.primary_color, c.secondary_color, "#fde047"],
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

  const { wrapper: bgClass } = getBgClass(c.bg_style);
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
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4 }}
          style={{ borderColor: c.primary_color }}
          className="rounded-xl border-4 bg-[#0f172a]/90 p-8 text-center shadow-[0_0_30px_rgba(56,189,248,0.25)] backdrop-blur-md sm:p-10"
        >
          <div
            style={{ backgroundColor: `${c.primary_color}22`, color: c.primary_color, borderColor: c.primary_color }}
            className="mx-auto mb-5 inline-block border-2 px-3 py-1 text-[11px] font-bold uppercase tracking-widest"
          >
            {c.reveal_eyebrow}
          </div>

          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            <PixelCakeSvg primaryColor={c.primary_color} secondaryColor={c.secondary_color} />
          </motion.div>

          <h1
            style={{ color: c.primary_color }}
            className="mt-4 text-3xl font-bold tracking-wider sm:text-5xl"
          >
            {headline}
          </h1>

          <p className="mx-auto mt-6 max-w-xl whitespace-pre-line text-base leading-relaxed text-slate-200">
            {wish.message.slice(0, typedCount)}
            {c.typewriter_effect && typedCount < wish.message.length && (
              <span
                style={{ backgroundColor: c.secondary_color }}
                className="ml-1 inline-block h-4 w-2 animate-pulse align-middle"
              />
            )}
          </p>

          {c.show_sender_name && (
            <div style={{ color: c.secondary_color }} className="mt-6 text-sm font-bold">
              {c.signature_prefix} {wish.sender_name}
            </div>
          )}

          {c.footer_note && (
            <div className="mt-6 border-t-2 border-dashed border-white/15 pt-4 text-[11px] uppercase tracking-widest text-amber-300">
              {c.footer_note}
            </div>
          )}
        </motion.div>

        <MediaCollection
          items={wish.media_items}
          layout={c.media_layout}
          primaryColor={c.primary_color}
          captionClassName="text-sky-200 font-mono text-xs"
        />
      </div>
    </div>
  );
};
