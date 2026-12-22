import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Mail,
  MessageSquare,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { recipientsApi, templatesApi, wishesApi, extractApiError } from "../api/client";
import { mergeCustomization } from "../config/templateDefaults";
import { TEMPLATE_CATALOG } from "../config/templateCatalog";
import { getIstDateParts, toIstIsoString } from "../utils/istDate";
import type {
  DeliveryMethod,
  MediaItem,
  PublicWishData,
  Recipient,
  Template,
  TemplateTheme,
  WishCustomization,
} from "../types";
import { GlassCard } from "./GlassCard";
import { DarkSelect } from "./DarkSelect";
import { MemoriesUploader } from "./MemoriesUploader";
import { CustomizeSurpriseStudio } from "./CustomizeSurpriseStudio";
import { SurpriseExperience } from "./templates/SurpriseExperience";

interface ScheduleWishWizardProps {
  preselectedRecipientId?: number;
  preselectedTemplate?: Template | null;
  preselectedVisualTheme?: TemplateTheme | null;
  onComplete: () => void;
}

const COMMON_TIMEZONES = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata", subtitle: "IST (UTC+5:30)" },
  { value: "UTC", label: "UTC", subtitle: "Coordinated Universal Time" },
  { value: "America/New_York", label: "America/New_York", subtitle: "Eastern Time" },
  { value: "America/Chicago", label: "America/Chicago", subtitle: "Central Time" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles", subtitle: "Pacific Time" },
  { value: "Europe/London", label: "Europe/London", subtitle: "GMT / BST" },
  { value: "Europe/Paris", label: "Europe/Paris", subtitle: "Central European" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo", subtitle: "Japan Standard Time" },
  { value: "Australia/Sydney", label: "Australia/Sydney", subtitle: "AEST" },
];

export const ScheduleWishWizard: React.FC<ScheduleWishWizardProps> = ({
  preselectedRecipientId,
  preselectedTemplate,
  preselectedVisualTheme,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedRecipientId, setSelectedRecipientId] = useState<number | "new">(
    preselectedRecipientId ?? "new"
  );

  // New recipient fields
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  // Step 2: Delivery & Bulletproof IST Timing
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("EMAIL");
  const [scheduleDate, setScheduleDate] = useState<string>(() => getIstDateParts().dateStr);
  const [scheduleHour, setScheduleHour] = useState<string>("12");
  const [scheduleMinute, setScheduleMinute] = useState<string>("00");
  const [scheduleAmPm, setScheduleAmPm] = useState<"AM" | "PM">("AM");
  const [dateError, setDateError] = useState<string | null>(null);

  // Step 3: Theme, Sender Name, Customization Studio, Message & Memories
  const initialTheme: TemplateTheme = preselectedVisualTheme ?? "SWEET_GIFT";
  const [templateTheme, setTemplateTheme] = useState<TemplateTheme>(initialTheme);
  const [customization, setCustomization] = useState<WishCustomization>(() =>
    mergeCustomization(initialTheme)
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(
    preselectedTemplate?.id ?? null
  );
  const [customMessage, setCustomMessage] = useState("");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);

  // Live Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedVisualTheme) {
      setTemplateTheme(preselectedVisualTheme);
      setCustomization(mergeCustomization(preselectedVisualTheme));
    }
  }, [preselectedVisualTheme]);

  useEffect(() => {
    Promise.all([recipientsApi.list(), templatesApi.list()])
      .then(([recs, tpls]) => {
        setRecipients(recs);
        setTemplates(tpls);
        if (preselectedRecipientId) {
          setSelectedRecipientId(preselectedRecipientId);
        } else if (recs.length > 0 && selectedRecipientId === "new") {
          setSelectedRecipientId(recs[0].id);
        }
      })
      .catch((err) => setError(extractApiError(err)));
  }, [preselectedRecipientId]);

  const handleSelectTheme = (nextTheme: TemplateTheme) => {
    const currentSender = customization.sender_display_name;
    setTemplateTheme(nextTheme);
    setCustomization({
      ...mergeCustomization(nextTheme),
      sender_display_name: currentSender,
    });
  };

  const activeRecipient =
    selectedRecipientId === "new"
      ? null
      : recipients.find((r) => r.id === selectedRecipientId) ?? null;

  const effectiveEmail = activeRecipient ? activeRecipient.email : email.trim() || null;
  const effectivePhone = activeRecipient ? activeRecipient.phone_number : phone.trim() || null;

  const missingChannelWarning = (() => {
    if (deliveryMethod === "EMAIL" && !effectiveEmail) {
      return "Selected recipient is missing an email address for Email delivery.";
    }
    if (deliveryMethod === "SMS" && !effectivePhone) {
      return "Selected recipient is missing a phone number for SMS delivery.";
    }
    if (deliveryMethod === "BOTH") {
      const missing: string[] = [];
      if (!effectiveEmail) missing.push("email address");
      if (!effectivePhone) missing.push("phone number");
      if (missing.length > 0) {
        return `Selected recipient is missing ${missing.join(" and ")} required for Both (Email + SMS) delivery.`;
      }
    }
    return null;
  })();

  const recipientDisplayName = activeRecipient?.name || name.trim() || "Special One";

  const resolvedPreviewMessage = (() => {
    if (customMessage.trim()) {
      return customMessage.trim().replaceAll("{name}", recipientDisplayName);
    }
    const tpl = templates.find((t) => t.id === selectedTemplateId);
    if (tpl) {
      return tpl.content_text.replaceAll("{name}", recipientDisplayName);
    }
    const catalogMatch = TEMPLATE_CATALOG.find((c) => c.id === templateTheme);
    if (catalogMatch) {
      return catalogMatch.sampleMessage.replaceAll("{name}", recipientDisplayName);
    }
    return `Happy Birthday, ${recipientDisplayName}! Wishing you an unforgettable day!`;
  })();

  const previewWishData: PublicWishData = {
    slug: "preview",
    recipient_name: recipientDisplayName,
    sender_name: (customization.sender_display_name || "").trim(),
    message: resolvedPreviewMessage,
    template_theme: templateTheme,
    media_items: mediaItems,
    customization,
    scheduled_time:
      toIstIsoString(scheduleDate, scheduleHour, scheduleMinute, scheduleAmPm) ??
      new Date().toISOString(),
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDateError(null);

    const resolvedIstIso = toIstIsoString(
      scheduleDate,
      scheduleHour,
      scheduleMinute,
      scheduleAmPm
    );
    if (!resolvedIstIso) {
      setDateError("Please select a valid dispatch date and time in IST.");
      setStep(2);
      return;
    }

    setSubmitting(true);

    try {
      let targetRecipientId: number;
      if (selectedRecipientId === "new") {
        const created = await recipientsApi.create({
          name,
          dob,
          phone_number: phone.trim() || null,
          email: email.trim() || null,
          timezone,
        });
        targetRecipientId = created.id;
      } else {
        targetRecipientId = selectedRecipientId;
      }

      await wishesApi.create({
        recipient_id: targetRecipientId,
        template_id: customMessage.trim() ? null : selectedTemplateId,
        custom_message: customMessage.trim() || null,
        sender_display_name: customization.sender_display_name?.trim() || null,
        template_theme: templateTheme,
        media_items: mediaItems,
        customization,
        delivery_method: deliveryMethod,
        scheduled_time: resolvedIstIso,
      });

      onComplete();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const hourOptions = Array.from({ length: 12 }, (_, i) => {
    const val = String(i + 1).padStart(2, "0");
    return { value: val, label: val };
  });

  const minuteOptions = Array.from({ length: 60 }, (_, i) => {
    const val = String(i).padStart(2, "0");
    return { value: val, label: val };
  });

  const amPmOptions = [
    { value: "AM", label: "AM" },
    { value: "PM", label: "PM" },
  ];

  const recipientOptions = recipients.map((rec) => ({
    value: String(rec.id),
    label: rec.name,
    subtitle: [rec.email, rec.phone_number].filter(Boolean).join(" • ") || `DOB: ${rec.dob}`,
  }));

  const templateOptions = [
    { value: "", label: "-- Write a custom message below --" },
    ...templates.map((t) => ({
      value: String(t.id),
      label: `[${t.category}] ${t.content_text.slice(0, 65)}...`,
    })),
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold text-white">
          Schedule a Birthday Surprise
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Step {step} of 3 —{" "}
          {step === 1
            ? "Choose your Special One"
            : step === 2
            ? "Delivery Channel & Timing"
            : "Theme, Story Timeline & Memories"}
        </p>

        <div className="mx-auto mt-5 flex max-w-md gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition ${
                s <= step ? "bg-gradient-to-r from-pink-500 to-violet-500" : "bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <GlassCard>
        <form onSubmit={handleSubmit}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Select Recipient
                    </label>
                    <button
                      type="button"
                      onClick={() => setSelectedRecipientId("new")}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        selectedRecipientId === "new"
                          ? "border-pink-400 bg-pink-500/20 text-white"
                          : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5 text-pink-400" />
                      <span>+ Add New Special One</span>
                    </button>
                  </div>

                  <DarkSelect
                    value={selectedRecipientId === "new" ? "" : String(selectedRecipientId)}
                    onChange={(val) => setSelectedRecipientId(Number(val))}
                    options={recipientOptions}
                    placeholder="Choose a saved recipient..."
                    emptyMessage="No saved recipients yet."
                    emptyActionLabel="Add Recipient"
                    onEmptyAction={() => setSelectedRecipientId("new")}
                  />
                </div>

                {selectedRecipientId === "new" && (
                  <div className="grid gap-4 sm:grid-cols-2 pt-3 border-t border-white/10">
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Maya Lin"
                        className="glass-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">Date of Birth *</label>
                      <input
                        type="date"
                        required
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="glass-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">
                        Phone Number (E.164)
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+919876543210"
                        className="glass-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="maya@example.com"
                        className="glass-input"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs text-slate-300">
                        Recipient Timezone
                      </label>
                      <DarkSelect
                        value={timezone}
                        onChange={setTimezone}
                        options={COMMON_TIMEZONES}
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <span>Next: Delivery</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Delivery Channel
                  </label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: "EMAIL",
                          label: "Email (SMTP)",
                          sub: effectiveEmail || "No email on file",
                          icon: <Mail className="h-4 w-4 text-pink-400" />,
                        },
                        {
                          id: "SMS",
                          label: "SMS (Twilio)",
                          sub: effectivePhone || "No phone on file",
                          icon: <MessageSquare className="h-4 w-4 text-violet-400" />,
                        },
                        {
                          id: "BOTH",
                          label: "Both (Email + SMS)",
                          sub: "Send clickable link via both",
                          icon: <Sparkles className="h-4 w-4 text-amber-300" />,
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setDeliveryMethod(opt.id)}
                        className={`rounded-xl border p-4 text-left transition ${
                          deliveryMethod === opt.id
                            ? "border-pink-400 bg-pink-500/15 text-white ring-2 ring-pink-500/30"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold">
                          {opt.icon}
                          <span>{opt.label}</span>
                        </div>
                        <div className="mt-1 truncate text-xs text-slate-400">{opt.sub}</div>
                      </button>
                    ))}
                  </div>

                  {missingChannelWarning && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-200">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                        <span>{missingChannelWarning}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="font-bold underline hover:text-white"
                      >
                        Edit Recipient
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Earliest Dispatch Date & Time (IST)
                  </label>

                  <div className="grid gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] text-slate-400">Date</label>
                      <input
                        type="date"
                        value={scheduleDate}
                        onChange={(e) => {
                          setDateError(null);
                          setScheduleDate(e.target.value);
                        }}
                        className="glass-input"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] text-slate-400">Hour</label>
                      <DarkSelect
                        value={scheduleHour}
                        onChange={(v) => {
                          setDateError(null);
                          setScheduleHour(v);
                        }}
                        options={hourOptions}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] text-slate-400">Minute</label>
                      <DarkSelect
                        value={scheduleMinute}
                        onChange={(v) => {
                          setDateError(null);
                          setScheduleMinute(v);
                        }}
                        options={minuteOptions}
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] text-slate-400">AM / PM</label>
                      <DarkSelect
                        value={scheduleAmPm}
                        onChange={(v) => {
                          setDateError(null);
                          setScheduleAmPm(v as "AM" | "PM");
                        }}
                        options={amPmOptions}
                      />
                    </div>
                  </div>

                  {/* Quick IST Presets */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDateError(null);
                        setScheduleHour("12");
                        setScheduleMinute("00");
                        setScheduleAmPm("AM");
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/15 transition"
                    >
                      Midnight (12:00 AM IST)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDateError(null);
                        setScheduleHour("09");
                        setScheduleMinute("00");
                        setScheduleAmPm("AM");
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/15 transition"
                    >
                      Morning (09:00 AM IST)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDateError(null);
                        setScheduleHour("06");
                        setScheduleMinute("00");
                        setScheduleAmPm("PM");
                      }}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/15 transition"
                    >
                      Evening (06:00 PM IST)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDateError(null);
                        const parts = getIstDateParts(new Date(Date.now() + 2 * 60 * 1000));
                        setScheduleDate(parts.dateStr);
                        setScheduleHour(parts.hour12);
                        setScheduleMinute(parts.minute);
                        setScheduleAmPm(parts.ampm);
                      }}
                      className="rounded-lg border border-pink-400/35 bg-pink-500/15 px-2.5 py-1 text-[11px] font-semibold text-pink-200 hover:bg-pink-500/30 transition"
                    >
                      In 2 Minutes (Test)
                    </button>
                  </div>

                  {dateError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200">
                      {dateError}
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const valid = toIstIsoString(
                        scheduleDate,
                        scheduleHour,
                        scheduleMinute,
                        scheduleAmPm
                      );
                      if (!valid) {
                        setDateError("Please enter a valid dispatch date and time in IST.");
                        return;
                      }
                      setDateError(null);
                      setStep(3);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <span>Next: Customize & Memories</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-6"
              >
                {/* Interactive Template Theme Picker (14 Themes) */}
                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Surprise Page Theme ({TEMPLATE_CATALOG.length} Animated Themes)
                  </label>
                  <div className="grid max-h-64 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3">
                    {TEMPLATE_CATALOG.map((t) => (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => handleSelectTheme(t.id)}
                        className={`rounded-xl border p-3 text-left transition ${
                          templateTheme === t.id
                            ? "border-pink-400 bg-white/15 text-white ring-2 ring-pink-500/40"
                            : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wider text-pink-300">
                          {t.category} • {t.badge}
                        </div>
                        <div className="mt-1 text-sm font-bold">{t.title}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Prominent Sender Display Name (No Email Prefix Leak) */}
                <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                      How should your name appear? (Sender Display Name)
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={customization.show_sender_name}
                        onChange={(e) =>
                          setCustomization({
                            ...customization,
                            show_sender_name: e.target.checked,
                          })
                        }
                        className="rounded accent-pink-500"
                      />
                      <span>Show sender name on card</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    maxLength={80}
                    value={customization.sender_display_name ?? ""}
                    onChange={(e) =>
                      setCustomization({
                        ...customization,
                        sender_display_name: e.target.value || null,
                      })
                    }
                    placeholder="e.g., Your Secret Admirer, Bestie, Forever Yours, Ani"
                    className="glass-input"
                  />
                  <p className="text-[11px] text-slate-400">
                    Leave blank to keep your sign-off hidden. Your login email is never shown.
                  </p>
                </div>

                {/* Customize Surprise Studio (60s Timeline, Style, Gate, Reveal, Email) */}
                <CustomizeSurpriseStudio
                  theme={templateTheme}
                  value={customization}
                  onChange={setCustomization}
                  onResetDefaults={() => setCustomization(mergeCustomization(templateTheme))}
                />

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Choose a Message Template (Optional)
                  </label>
                  <DarkSelect
                    value={selectedTemplateId !== null ? String(selectedTemplateId) : ""}
                    onChange={(val) => setSelectedTemplateId(val ? Number(val) : null)}
                    options={templateOptions}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Custom Surprise Message (Overrides Template)
                  </label>
                  <textarea
                    rows={4}
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Happy Birthday {name}! Wishing you the brightest year ahead..."
                    className="glass-input"
                  />
                </div>

                {/* Memories Uploader */}
                <MemoriesUploader items={mediaItems} onChange={setMediaItems} />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-300 hover:bg-white/10"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-pink-400/40 bg-pink-500/15 px-4 py-2.5 text-sm font-semibold text-pink-200 hover:bg-pink-500/25 transition"
                    >
                      <Eye className="h-4 w-4" />
                      <span>Preview Surprise</span>
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-amber-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 hover:brightness-110 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{submitting ? "Scheduling..." : "Confirm & Schedule"}</span>
                      <Sparkles className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </GlassCard>

      {/* Full-Screen Live Interactive Preview Modal (Unified StoryPlayer) */}
      <AnimatePresence>
        {previewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-950"
          >
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="fixed right-5 top-5 z-[60] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/75 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/90 transition"
            >
              <X className="h-4 w-4" />
              <span>Close Preview</span>
            </button>

            <SurpriseExperience
              wish={previewWishData}
              customization={customization}
              startOpened
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
