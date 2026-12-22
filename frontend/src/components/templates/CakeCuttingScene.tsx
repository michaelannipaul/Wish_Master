import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Utensils, Sparkles, ArrowRight } from "lucide-react";

export type CakeColorPalette =
  | "vanilla-pink"
  | "chocolate-fudge"
  | "lavender-berry"
  | "matcha-gold";

interface CakeCuttingSceneProps {
  recipientName: string;
  title?: string;
  afterCutMessage?: string;
  cakeColor?: CakeColorPalette;
  candleCount?: number;
  primaryColor: string;
  secondaryColor: string;
  isLight: boolean;
  onInteract?: () => void;
  onContinue?: () => void;
}

const CAKE_PALETTES: Record<
  CakeColorPalette,
  { frosting: string; layer1: string; layer2: string; plate: string }
> = {
  "vanilla-pink": {
    frosting: "#fdf2f8",
    layer1: "#f472b6",
    layer2: "#fb7185",
    plate: "#e2e8f0",
  },
  "chocolate-fudge": {
    frosting: "#fef3c7",
    layer1: "#78350f",
    layer2: "#451a03",
    plate: "#cbd5e1",
  },
  "lavender-berry": {
    frosting: "#f5f3ff",
    layer1: "#c084fc",
    layer2: "#7e22ce",
    plate: "#e2e8f0",
  },
  "matcha-gold": {
    frosting: "#fefce8",
    layer1: "#84cc16",
    layer2: "#eab308",
    plate: "#cbd5e1",
  },
};

export const CakeCuttingScene: React.FC<CakeCuttingSceneProps> = ({
  recipientName,
  title = "Make a Wish & Cut the Cake",
  afterCutMessage = "Make a wish, {name}! Every dream of yours is coming true.",
  cakeColor = "vanilla-pink",
  candleCount = 3,
  primaryColor,
  secondaryColor,
  isLight,
  onInteract,
  onContinue,
}) => {
  const [candlesLit, setCandlesLit] = useState(true);
  const [cakeCut, setCakeCut] = useState(false);

  const count = Math.max(1, Math.min(5, candleCount));
  const palette = CAKE_PALETTES[cakeColor] ?? CAKE_PALETTES["vanilla-pink"];
  const candleXs = Array.from({ length: count }, (_, i) => {
    const span = (count - 1) * 26;
    return 140 - span / 2 + i * 26;
  });

  useEffect(() => {
    setCandlesLit(true);
    setCakeCut(false);
  }, [recipientName, cakeColor, candleCount]);

  const handleBlowCandles = () => {
    if (!candlesLit) return;
    onInteract?.();
    setCandlesLit(false);
  };

  const handleCutCake = () => {
    if (candlesLit || cakeCut) return;
    onInteract?.();
    setCakeCut(true);
    confetti({
      particleCount: 90,
      spread: 80,
      origin: { y: 0.65 },
      colors: [primaryColor, secondaryColor, "#fde047", "#ffffff"],
    });
  };

  const resolvedAfterCut = afterCutMessage.replaceAll("{name}", recipientName);

  return (
    <div
      className={`w-full max-w-xl rounded-3xl border p-7 text-center shadow-2xl backdrop-blur-xl sm:p-10 ${
        isLight
          ? "border-white bg-white/85 text-slate-800 shadow-pink-200/60"
          : "border-white/20 bg-white/10 text-white shadow-black/50"
      }`}
    >
      <div
        style={{ backgroundColor: `${primaryColor}22`, color: primaryColor }}
        className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>Birthday Ritual</span>
      </div>

      <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>

      {/* Interactive Layered Birthday Cake SVG */}
      <div className="relative mx-auto my-6 flex items-center justify-center">
        <svg viewBox="0 0 280 210" className="h-52 w-64 overflow-visible">
          {/* Plate */}
          <ellipse cx="140" cy="184" rx="108" ry="14" fill={palette.plate} opacity="0.9" />

          {/* Main Cake Body */}
          <g>
            <rect x="52" y="122" width="176" height="58" rx="14" fill={palette.layer2} />
            <rect x="64" y="84" width="152" height="44" rx="12" fill={palette.layer1} />
            {/* Frosting Drips */}
            <path
              d="M64 88 Q78 105 92 88 Q106 108 120 88 Q134 104 148 88 Q162 108 176 88 Q190 105 216 88 L216 80 Q216 74 206 74 L74 74 Q64 74 64 80 Z"
              fill={palette.frosting}
            />
          </g>

          {/* Animated Separating Cake Slice */}
          <motion.g
            animate={cakeCut ? { x: 26, y: 12, rotate: 6 } : { x: 0, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 180, damping: 16 }}
            onClick={() => (candlesLit ? handleBlowCandles() : handleCutCake())}
            className="cursor-pointer"
          >
            {cakeCut && (
              <polygon
                points="178,86 218,86 228,176 184,176"
                fill={palette.layer1}
                stroke={palette.frosting}
                strokeWidth="3"
              />
            )}
          </motion.g>

          {/* Candles + Flickering Flames / Smoke */}
          {candleXs.map((cx, i) => (
            <g
              key={i}
              onClick={handleBlowCandles}
              className="cursor-pointer"
            >
              <rect
                x={cx - 4}
                y="46"
                width="8"
                height="30"
                rx="3"
                fill={i % 2 === 0 ? primaryColor : secondaryColor}
              />
              <line x1={cx} y1="40" x2={cx} y2="46" stroke="#334155" strokeWidth="2" />

              {candlesLit ? (
                <motion.ellipse
                  cx={cx}
                  cy="33"
                  rx="5"
                  ry="8"
                  fill="#fde047"
                  animate={{ scaleY: [1, 1.18, 0.92, 1], opacity: [0.9, 1, 0.85, 0.95] }}
                  transition={{ duration: 0.7 + i * 0.1, repeat: Infinity }}
                />
              ) : (
                <motion.circle
                  cx={cx}
                  cy="28"
                  r="4"
                  fill="#94a3b8"
                  initial={{ y: 0, opacity: 0.8, scale: 0.6 }}
                  animate={{ y: -22, opacity: 0, scale: 1.8 }}
                  transition={{ duration: 1.2, delay: i * 0.08 }}
                />
              )}
            </g>
          ))}
        </svg>
      </div>

      {/* Step Controls */}
      <AnimatePresence mode="wait">
        {candlesLit ? (
          <motion.div
            key="step-blow"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
            <p className="text-sm opacity-80">
              Tap the candles or press below to blow them out!
            </p>
            <button
              type="button"
              onClick={handleBlowCandles}
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              }}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white shadow-lg hover:brightness-110 transition"
            >
              <Flame className="h-4 w-4" />
              <span>Blow Out Candles</span>
            </button>
          </motion.div>
        ) : !cakeCut ? (
          <motion.div
            key="step-cut"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3"
          >
            <p className="text-sm opacity-80">
              Candles blown! Now tap below to cut the birthday cake.
            </p>
            <button
              type="button"
              onClick={handleCutCake}
              style={{
                background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              }}
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold text-white shadow-lg hover:brightness-110 transition"
            >
              <Utensils className="h-4 w-4" />
              <span>Cut the Cake</span>
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="step-done"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-4"
          >
            <p className="text-base font-bold" style={{ color: isLight ? primaryColor : "#fde047" }}>
              {resolvedAfterCut}
            </p>
            {onContinue && (
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-white/15 px-5 py-2 text-xs font-bold hover:bg-white/25 transition"
              >
                <span>Continue Story</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
