import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Eye, Search, Sparkles, Wand2, MessageSquareQuote } from "lucide-react";
import { templatesApi, extractApiError } from "../api/client";
import type { Template, TemplateTheme } from "../types";
import {
  TEMPLATE_CATALOG,
  type TemplateCatalogItem,
} from "../config/templateCatalog";
import { DEFAULT_CUSTOMIZATIONS } from "../config/templateDefaults";
import { ParticleLayer } from "./templates/TemplateEffects";
import { TemplatePreviewModal } from "./TemplatePreviewModal";

interface TemplateGalleryProps {
  onSelectTemplate: (template: Template) => void;
  onSelectVisualTheme?: (theme: TemplateTheme) => void;
}

const FILTER_PILLS = [
  "All",
  "Cute",
  "Romantic",
  "Friendship",
  "Cinematic & Retro",
  "Message Copy",
] as const;

const MiniStageThumbnail: React.FC<{
  item: TemplateCatalogItem;
  previewName: string;
}> = ({ item, previewName }) => {
  const c = DEFAULT_CUSTOMIZATIONS[item.id];
  const safeName = previewName.trim() || "Alex";

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-t-2xl bg-gradient-to-br ${item.gradient} border-b border-white/10 p-4 flex flex-col items-center justify-center text-center group-hover:brightness-110 transition`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-75 group-hover:scale-110 transition-transform duration-700">
        <ParticleLayer
          effect={c.particle_effect}
          primaryColor={c.primary_color}
          secondaryColor={c.secondary_color}
        />
      </div>

      {/* Top-left badge pill */}
      <span className="absolute left-3 top-3 z-10 rounded-full border border-white/20 bg-black/50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
        {item.badge}
      </span>

      {/* Mini animated stage preview */}
      <motion.div
        whileHover={{ scale: 1.05 }}
        className="relative z-10 rounded-xl border border-white/20 bg-black/40 px-4 py-2.5 backdrop-blur-md shadow-xl"
      >
        <div
          style={{ color: c.primary_color }}
          className="text-[10px] font-bold uppercase tracking-widest"
        >
          {c.reveal_eyebrow}
        </div>
        <div className="mt-0.5 font-display text-sm font-bold text-white truncate max-w-[200px]">
          {c.reveal_headline.replaceAll("{name}", safeName)}
        </div>
      </motion.div>

      {/* Bottom-left duration pill */}
      <span className="absolute bottom-3 left-3 z-10 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-md">
        {item.durationLabel}
      </span>
    </div>
  );
};

export const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelectTemplate,
  onSelectVisualTheme,
}) => {
  const [messageTemplates, setMessageTemplates] = useState<Template[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewName, setPreviewName] = useState("Alex");
  const [activePreview, setActivePreview] = useState<TemplateCatalogItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    templatesApi
      .list()
      .then((data) => setMessageTemplates(data))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredVisual =
    selectedFilter === "Message Copy"
      ? []
      : TEMPLATE_CATALOG.filter((item) => {
          const matchesCat =
            selectedFilter === "All" || item.category === selectedFilter;
          const matchesSearch =
            !normalizedSearch ||
            item.title.toLowerCase().includes(normalizedSearch) ||
            item.description.toLowerCase().includes(normalizedSearch) ||
            item.badge.toLowerCase().includes(normalizedSearch);
          return matchesCat && matchesSearch;
        });

  const showMessageCopy =
    selectedFilter === "All" || selectedFilter === "Message Copy";

  const filteredMessages = messageTemplates.filter((tpl) => {
    if (!normalizedSearch) return true;
    return (
      tpl.category.toLowerCase().includes(normalizedSearch) ||
      tpl.content_text.toLowerCase().includes(normalizedSearch)
    );
  });

  const handleCustomizeTheme = (theme: TemplateTheme) => {
    setActivePreview(null);
    if (onSelectVisualTheme) {
      onSelectVisualTheme(theme);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      {/* Header + Search + Preview Name */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Celebratory Template Gallery
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Preview interactive birthday reels with live{" "}
            <code className="text-pink-300">{"{name}"}</code> personalization before customizing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search animated birthday templates, reels, interactive gifts..."
              className="glass-input pl-10 text-xs sm:w-80"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 whitespace-nowrap">Preview Name:</label>
            <input
              type="text"
              value={previewName}
              onChange={(e) => setPreviewName(e.target.value)}
              placeholder="Alex"
              className="glass-input w-32 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTER_PILLS.map((pill) => (
          <button
            type="button"
            key={pill}
            onClick={() => setSelectedFilter(pill)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              selectedFilter === pill
                ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-md"
                : "bg-white/10 text-slate-300 hover:bg-white/15"
            }`}
          >
            {pill}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Canva/VN-style Animated Visual Templates Grid */}
      {filteredVisual.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVisual.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="group glass-panel flex flex-col overflow-hidden rounded-2xl p-0 transition hover:border-pink-400/40"
            >
              <div
                onClick={() => setActivePreview(item)}
                className="cursor-pointer"
              >
                <MiniStageThumbnail item={item} previewName={previewName} />
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setActivePreview(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 transition"
                  >
                    <Eye className="h-3.5 w-3.5 text-pink-300" />
                    <span>Quick Preview</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCustomizeTheme(item.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-pink-500/20 hover:brightness-110 transition"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>Customize & Send</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Handcrafted Message Copy Presets */}
      {showMessageCopy && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-lg font-bold text-white">
              Message Copy Presets
            </h2>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass-panel h-36 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMessages.map((tpl) => (
                <div
                  key={tpl.id}
                  className="glass-panel flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      {tpl.category}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-slate-200">
                      {tpl.content_text.replaceAll("{name}", previewName.trim() || "Friend")}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className="mt-4 w-full rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
                  >
                    Apply Message
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <TemplatePreviewModal
        template={activePreview}
        previewName={previewName}
        onPreviewNameChange={setPreviewName}
        onClose={() => setActivePreview(null)}
        onCustomizeTemplate={handleCustomizeTheme}
      />
    </div>
  );
};
