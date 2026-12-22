import React from "react";
import { motion } from "framer-motion";
import { Sparkles, Clock, Mail, MessageSquareHeart, Globe2, ArrowRight } from "lucide-react";
import { GlassCard } from "./GlassCard";

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreTemplates: () => void;
}

const FEATURES = [
  {
    icon: <Clock className="h-6 w-6 text-pink-400" />,
    title: "Midnight Precision",
    desc: "Timezone-aware APScheduler sweeps ensure your surprise lands at the exact stroke of midnight in their local city.",
  },
  {
    icon: <MessageSquareHeart className="h-6 w-6 text-violet-400" />,
    title: "SMS & Rich Email",
    desc: "Deliver heartfelt Twilio SMS messages or celebratory HTML emails tailored to every special person in your life.",
  },
  {
    icon: <Globe2 className="h-6 w-6 text-amber-400" />,
    title: "Curated Wish Gallery",
    desc: "Choose from Romantic, Funny, Best Friend, or Formal templates — or craft your own personal surprise.",
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onExploreTemplates,
}) => {
  return (
    <div className="relative overflow-hidden py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-pink-400/30 bg-pink-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-pink-300">
            <Sparkles className="h-3.5 w-3.5" />
            Never Miss a Midnight Moment Again
          </div>

          <h1 className="mx-auto max-w-4xl font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-tight">
            Automate{" "}
            <span className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
              Magical Birthday Wishes
            </span>{" "}
            Across Every Timezone
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-slate-300 sm:text-lg">
            Add your Special Ones, pick a handcrafted template or write a custom note, and let
            Wish Master deliver your surprise via SMS or Email right on time.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-600 px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-pink-500/25 hover:brightness-110 transition"
            >
              <span>Start Scheduling Free</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onExploreTemplates}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-7 py-3.5 text-base font-semibold text-white backdrop-blur-md hover:bg-white/10 transition"
            >
              <Mail className="h-4 w-4 text-amber-300" />
              <span>Browse Wish Templates</span>
            </button>
          </div>
        </motion.div>

        <div className="mt-20 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feat, idx) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 * (idx + 1), duration: 0.5 }}
            >
              <GlassCard hover className="h-full">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 border border-white/15">
                  {feat.icon}
                </div>
                <h3 className="font-display text-lg font-bold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{feat.desc}</p>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
