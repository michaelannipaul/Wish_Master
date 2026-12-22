import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Palette,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { mediaApi, extractApiError } from "../api/client";
import { DEFAULT_GATE_BY_GENRE, getGenreForTheme } from "../config/genreGates";
import type {
  BgStyle,
  FontStyle,
  MediaLayout,
  ParticleEffect,
  TemplateTheme,
  WishCustomization,
} from "../types";
import { DarkSelect } from "./DarkSelect";
import { TimelineBuilder } from "./TimelineBuilder";

interface CustomizeSurpriseStudioProps {
  theme: TemplateTheme;
  value: WishCustomization;
  onChange: (next: WishCustomization) => void;
  onResetDefaults: () => void;
}

type StudioTab = "timeline" | "style" | "intro" | "gate" | "reveal" | "email";

const COLOR_PRESETS = [
  { label: "Berry", primary: "#ec4899", secondary: "#8b5cf6" },
  { label: "Rose Gold", primary: "#f43f5e", secondary: "#fbbf24" },
  { label: "Cyber", primary: "#22d3ee", secondary: "#e879f9" },
  { label: "Royal", primary: "#fbbf24", secondary: "#f59e0b" },
];

const SIGNATURE_PRESETS = [
  "With lots of love,",
  "Your partner in crime,",
  "From your biggest fan,",
  "Always yours,",
];

export const CustomizeSurpriseStudio: React.FC<CustomizeSurpriseStudioProps> = ({
  theme,
  value,
  onChange,
  onResetDefaults,
}) => {
  const [expanded, setExpanded] = useState(theme === "SWEET_GIFT");
  const [activeTab, setActiveTab] = useState<StudioTab>("timeline");
  const [uploadingMascot, setUploadingMascot] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const setField = <K extends keyof WishCustomization>(
    key: K,
    fieldValue: WishCustomization[K]
  ) => {
    onChange({ ...value, [key]: fieldValue });
  };

  const handleMascotUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingMascot(true);
    try {
      const uploaded = await mediaApi.upload(file);
      if (uploaded.type !== "image") {
        setUploadError("Please upload an image (.jpg, .png, .webp) for the mascot.");
        return;
      }
      onChange({
        ...value,
        prompt_character: "custom_image",
        prompt_character_image_url: uploaded.url,
      });
    } catch (err) {
      setUploadError(extractApiError(err));
    } finally {
      setUploadingMascot(false);
    }
  };

  const tabs: Array<{ id: StudioTab; label: string }> = [
    { id: "timeline", label: "Timeline (≤60s)" },
    { id: "style", label: "Theme & Style" },
    { id: "intro", label: "Intro Screen" },
    { id: "gate", label: "Playful Gate" },
    { id: "reveal", label: "Reveal & Sign-off" },
    { id: "email", label: "Email Look" },
  ];

  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.04] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white/[0.03]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-sm font-bold text-white"
        >
          <Palette className="h-4 w-4 text-pink-400" />
          <span>Customize Surprise Studio</span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/15 transition"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset to Template Defaults</span>
        </button>
      </div>

      {expanded && (
        <div className="border-t border-white/10 p-4 space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-pink-500 to-violet-600 text-white"
                    : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === "timeline" && (
            <TimelineBuilder
              chapters={value.timeline_chapters ?? []}
              onChange={(chapters) => setField("timeline_chapters", chapters)}
            />
          )}

          {activeTab === "style" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300">Primary</label>
                  <input
                    type="color"
                    value={value.primary_color}
                    onChange={(e) => setField("primary_color", e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded bg-transparent"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-300">Secondary</label>
                  <input
                    type="color"
                    value={value.secondary_color}
                    onChange={(e) => setField("secondary_color", e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded bg-transparent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() =>
                        onChange({
                          ...value,
                          primary_color: preset.primary,
                          secondary_color: preset.secondary,
                        })
                      }
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/15"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Background</label>
                  <DarkSelect
                    value={value.bg_style}
                    onChange={(v) => setField("bg_style", v as BgStyle)}
                    options={[
                      { value: "pastel-clouds", label: "Pastel Clouds" },
                      { value: "soft-sunset", label: "Soft Sunset" },
                      { value: "midnight-rose", label: "Midnight Rose" },
                      { value: "neon-party", label: "Neon Party" },
                      { value: "obsidian-gold", label: "Obsidian Gold" },
                      { value: "starry-pixel", label: "Starry Pixel" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">Typography</label>
                  <DarkSelect
                    value={value.font_style}
                    onChange={(v) => setField("font_style", v as FontStyle)}
                    options={[
                      { value: "playful", label: "Playful" },
                      { value: "romantic-serif", label: "Romantic Serif" },
                      { value: "modern-clean", label: "Modern Clean" },
                      { value: "elegant-display", label: "Elegant Display" },
                      { value: "pixel-arcade", label: "Pixel Arcade" },
                    ]}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-300">Particles</label>
                  <DarkSelect
                    value={value.particle_effect}
                    onChange={(v) => setField("particle_effect", v as ParticleEffect)}
                    options={[
                      { value: "petals", label: "Petals" },
                      { value: "hearts", label: "Hearts" },
                      { value: "confetti", label: "Confetti" },
                      { value: "sparkles", label: "Sparkles" },
                      { value: "balloons", label: "Balloons" },
                      { value: "stars", label: "Pixel Stars" },
                      { value: "none", label: "None" },
                    ]}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.confetti_enabled}
                  onChange={(e) => setField("confetti_enabled", e.target.checked)}
                  className="rounded accent-pink-500"
                />
                <span>Fire confetti cannon on final reveal</span>
              </label>
            </div>
          )}

          {activeTab === "intro" && (
            <div className="space-y-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={value.intro_enabled}
                  onChange={(e) => setField("intro_enabled", e.target.checked)}
                  className="rounded accent-pink-500"
                />
                <span>Enable Stage 1 Intro Screen</span>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Intro Badge</label>
                  <input
                    type="text"
                    value={value.intro_badge}
                    onChange={(e) => setField("intro_badge", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Auto-Countdown ({value.intro_countdown_seconds}s — 0 = tap only)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    value={value.intro_countdown_seconds}
                    onChange={(e) =>
                      setField("intro_countdown_seconds", Number(e.target.value))
                    }
                    className="w-full accent-pink-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Intro Title</label>
                  <input
                    type="text"
                    value={value.intro_title}
                    onChange={(e) => setField("intro_title", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Intro Subtitle</label>
                  <input
                    type="text"
                    value={value.intro_subtitle}
                    onChange={(e) => setField("intro_subtitle", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "gate" && (() => {
            const gatePreset = DEFAULT_GATE_BY_GENRE[getGenreForTheme(theme)];
            return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-200">
                  Required Opening Gate ({gatePreset.chapterLabel})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...value,
                      prompt_enabled: true,
                      prompt_bar_url: gatePreset.barUrl,
                      prompt_badge: gatePreset.badge,
                      prompt_title: gatePreset.title,
                      prompt_question: gatePreset.question,
                      prompt_character: gatePreset.defaultMascot,
                      yes_button_text: gatePreset.yesText,
                      no_button_text: gatePreset.noText,
                      no_responses: [...gatePreset.noResponses],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/15"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Match Genre Defaults</span>
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Browser Bar URL</label>
                  <input
                    type="text"
                    value={value.prompt_bar_url}
                    onChange={(e) => setField("prompt_bar_url", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Gate Badge</label>
                  <input
                    type="text"
                    value={value.prompt_badge}
                    onChange={(e) => setField("prompt_badge", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Gate Title</label>
                  <input
                    type="text"
                    value={value.prompt_title}
                    onChange={(e) => setField("prompt_title", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Prompt Question</label>
                  <input
                    type="text"
                    value={value.prompt_question}
                    onChange={(e) => setField("prompt_question", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-slate-300">Mascot / Emblem</label>
                <div className="flex flex-wrap items-center gap-2">
                  {gatePreset.mascotOptions.map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setField("prompt_character", opt.value)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        value.prompt_character === opt.value
                          ? "border-pink-400 bg-pink-500/20 text-white"
                          : "border-white/15 bg-white/5 text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-pink-400/50 bg-pink-500/10 px-3 py-1.5 text-xs font-semibold text-pink-200 hover:bg-pink-500/20">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingMascot ? "Uploading..." : "Upload Custom Mascot"}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => void handleMascotUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
                {uploadError && <p className="text-xs text-rose-300">{uploadError}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">YES Button Text</label>
                  <input
                    type="text"
                    value={value.yes_button_text}
                    onChange={(e) => setField("yes_button_text", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs text-slate-300">NO Button Text</label>
                    <label className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                      <input
                        type="checkbox"
                        checked={value.no_button_enabled}
                        onChange={(e) => setField("no_button_enabled", e.target.checked)}
                        className="accent-pink-500"
                      />
                      Enabled
                    </label>
                  </div>
                  <input
                    type="text"
                    disabled={!value.no_button_enabled}
                    value={value.no_button_text}
                    onChange={(e) => setField("no_button_text", e.target.value)}
                    className="glass-input text-xs disabled:opacity-40"
                  />
                </div>
              </div>

              {value.no_button_enabled && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-slate-300">
                      Playful NO Responses ({value.no_responses.length}/4)
                    </label>
                    {value.no_responses.length < 4 && (
                      <button
                        type="button"
                        onClick={() =>
                          setField("no_responses", [...value.no_responses, "Pretty please?"])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-pink-300"
                      >
                        <Plus className="h-3 w-3" /> Add
                      </button>
                    )}
                  </div>
                  {value.no_responses.map((resp, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={resp}
                        onChange={(e) => {
                          const next = value.no_responses.map((r, i) =>
                            i === idx ? e.target.value : r
                          );
                          setField("no_responses", next);
                        }}
                        className="glass-input py-1.5 text-xs"
                      />
                      {value.no_responses.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setField(
                              "no_responses",
                              value.no_responses.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            );
          })()}

          {activeTab === "reveal" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Eyebrow Label</label>
                  <input
                    type="text"
                    value={value.reveal_eyebrow}
                    onChange={(e) => setField("reveal_eyebrow", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Headline (use {"{name}"} for recipient)
                  </label>
                  <input
                    type="text"
                    value={value.reveal_headline}
                    onChange={(e) => setField("reveal_headline", e.target.value)}
                    className="glass-input text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Memories Layout</label>
                  <DarkSelect
                    value={value.media_layout}
                    onChange={(v) => setField("media_layout", v as MediaLayout)}
                    options={[
                      { value: "polaroid", label: "Polaroid Cards" },
                      { value: "filmstrip", label: "35mm Filmstrip" },
                      { value: "slideshow", label: "Slideshow" },
                      { value: "deck", label: "Swipeable Deck" },
                      { value: "grid", label: "Clean Grid" },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    How should your name appear? (Sender Display Name)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={value.sender_display_name ?? ""}
                    onChange={(e) => setField("sender_display_name", e.target.value || null)}
                    placeholder="e.g., Your Secret Admirer, Bestie, Forever Yours"
                    className="glass-input text-xs"
                  />
                </div>
                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs text-slate-300">Signature Prefix</label>
                  <input
                    type="text"
                    value={value.signature_prefix}
                    onChange={(e) => setField("signature_prefix", e.target.value)}
                    className="glass-input text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {SIGNATURE_PRESETS.map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setField("signature_prefix", preset)}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/15"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-300">Footer Note (Optional)</label>
                  <input
                    type="text"
                    value={value.footer_note ?? ""}
                    onChange={(e) => setField("footer_note", e.target.value || null)}
                    placeholder="Made with magic on Wish Master"
                    className="glass-input text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={value.typewriter_effect}
                    onChange={(e) => setField("typewriter_effect", e.target.checked)}
                    className="rounded accent-pink-500"
                  />
                  <span>Typewriter message animation</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={value.show_sender_name}
                    onChange={(e) => setField("show_sender_name", e.target.checked)}
                    className="rounded accent-pink-500"
                  />
                  <span>Show sender name on card</span>
                </label>
              </div>
            </div>
          )}

          {activeTab === "email" && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Custom Email Subject (Optional)
                </label>
                <input
                  type="text"
                  value={value.email_subject ?? ""}
                  onChange={(e) => setField("email_subject", e.target.value || null)}
                  placeholder="Happy Birthday! A Surprise Awaits"
                  className="glass-input text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Custom Email Teaser Above Button (Optional)
                </label>
                <textarea
                  rows={3}
                  value={value.email_teaser ?? ""}
                  onChange={(e) => setField("email_teaser", e.target.value || null)}
                  placeholder="Someone special sent you a birthday surprise!"
                  className="glass-input text-xs"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
