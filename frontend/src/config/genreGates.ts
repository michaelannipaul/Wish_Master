import type {
  PromptCharacter,
  TemplateTheme,
  TimelineChapter,
  WishCustomization,
} from "../types";

export type GateGenre = "cute" | "romantic" | "friends" | "elegant" | "retro";

export interface GenreGatePreset {
  genre: GateGenre;
  chapterLabel: string;
  barUrl: string;
  badge: string;
  title: string;
  question: string;
  yesText: string;
  noText: string;
  noResponses: string[];
  defaultMascot: PromptCharacter;
  mascotOptions: Array<{ value: PromptCharacter; label: string }>;
}

export function getGenreForTheme(theme: TemplateTheme): GateGenre {
  switch (theme) {
    case "ROMANTIC_REEL":
    case "LOVE_LETTER":
    case "STARLIGHT_US":
    case "SUNSET_PROMISE":
    case "ROMANTIC":
      return "romantic";
    case "FRIENDS_NEON":
    case "BESTIE_SCRAPBOOK":
    case "ROADTRIP_FILM":
    case "SQUAD_AWARDS":
    case "FRIENDS":
      return "friends";
    case "ELEGANT_GOLD":
    case "ELEGANT":
      return "elegant";
    case "RETRO_PIXEL":
      return "retro";
    case "SWEET_GIFT":
    case "CUTE_PARTY":
    case "TEDDY_CLOUDS":
    case "PASTEL_DIARY":
    case "CUTE":
    default:
      return "cute";
  }
}

export const DEFAULT_GATE_BY_GENRE: Record<GateGenre, GenreGatePreset> = {
  cute: {
    genre: "cute",
    chapterLabel: "Playful Gate",
    barUrl: "special.delivery.wish",
    badge: "SPECIAL DELIVERY",
    title: "I made a little surprise for you",
    question: "Wanna take a peek?",
    yesText: "YES, SHOW ME!",
    noText: "NOPE",
    noResponses: [
      "Aww pretty please? Say YES!",
      "Come on, I made this just for you!",
      "Pretty please with sprinkles on top?",
    ],
    defaultMascot: "bunny",
    mascotOptions: [
      { value: "bunny", label: "Bunny" },
      { value: "teddy", label: "Teddy" },
      { value: "cat", label: "Cat" },
      { value: "cake", label: "Cake" },
    ],
  },
  romantic: {
    genre: "romantic",
    chapterLabel: "Love Gate",
    barUrl: "just.for.you.love",
    badge: "WITH ALL MY LOVE",
    title: "Something heartfelt is waiting inside",
    question: "Will you open it with me?",
    yesText: "OPEN MY HEART",
    noText: "NOT YET",
    noResponses: [
      "Don't make me wait too long!",
      "My heart skipped waiting for you...",
      "Okay, try the glowing button instead!",
    ],
    defaultMascot: "sealed_heart",
    mascotOptions: [
      { value: "sealed_heart", label: "Sealed Heart" },
      { value: "moon_stars", label: "Moon & Stars" },
      { value: "rose", label: "Rose" },
      { value: "couple_silhouette", label: "Couple" },
    ],
  },
  friends: {
    genre: "friends",
    chapterLabel: "VIP Gate",
    barUrl: "vip.squad.pass",
    badge: "VIP ACCESS",
    title: "Warning: Serious memories ahead",
    question: "Ready to see what I cooked up?",
    yesText: "BRING IT ON!",
    noText: "SKIP",
    noResponses: [
      "Nice try, legend — no skipping!",
      "Your birthday privileges require tapping YES!",
      "Come on, it's literally about you!",
    ],
    defaultMascot: "party_shades",
    mascotOptions: [
      { value: "party_shades", label: "Party Shades" },
      { value: "polaroid_cam", label: "Camera" },
      { value: "trophy", label: "Trophy" },
      { value: "lightning_star", label: "Lightning Star" },
    ],
  },
  elegant: {
    genre: "elegant",
    chapterLabel: "Invitation",
    barUrl: "PRIVATE INVITATION",
    badge: "A SPECIAL TRIBUTE",
    title: "An evening crafted just for you",
    question: "Shall we begin?",
    yesText: "BEGIN EXPERIENCE",
    noText: "MOMENT",
    noResponses: [
      "Take your time — your tribute awaits.",
      "Whenever you are ready, press Begin.",
      "The curtain is ready to rise!",
    ],
    defaultMascot: "gold_crest",
    mascotOptions: [
      { value: "gold_crest", label: "Gold Crest" },
      { value: "champagne_star", label: "Champagne Star" },
      { value: "laurel_seal", label: "Laurel Seal" },
    ],
  },
  retro: {
    genre: "retro",
    chapterLabel: "Start Gate",
    barUrl: "BIRTHDAY.EXE",
    badge: "NEW QUEST UNLOCKED",
    title: "A birthday level is waiting",
    question: "Press Start to unlock your loot?",
    yesText: "PRESS START",
    noText: "QUIT",
    noResponses: [
      "ERROR 404: Quitting disabled!",
      "Nice try, Player 1! Hit START!",
      "Bonus cake unlocked — ready now?",
    ],
    defaultMascot: "pixel_gift",
    mascotOptions: [
      { value: "pixel_gift", label: "Pixel Gift" },
      { value: "pixel_cake", label: "Pixel Cake" },
      { value: "pixel_heart", label: "Pixel Heart" },
    ],
  },
};

export function ensureMandatoryGate(
  chapters: TimelineChapter[] | null | undefined,
  theme: TemplateTheme,
  _customization?: Partial<WishCustomization> | null
): TimelineChapter[] {
  const preset = DEFAULT_GATE_BY_GENRE[getGenreForTheme(theme)];
  const source = chapters ? chapters.map((ch) => ({ ...ch })) : [];

  const intros = source.filter((ch) => ch.type === "intro" && ch.enabled);
  const existingGates = source.filter((ch) => ch.type === "gate");
  const content = source.filter((ch) => ch.type !== "intro" && ch.type !== "gate");

  const primaryGate: TimelineChapter = existingGates[0]
    ? {
        ...existingGates[0],
        type: "gate",
        enabled: true,
        duration_sec: Math.max(3, Math.min(15, existingGates[0].duration_sec || 6)),
        title: existingGates[0].title?.trim() || preset.chapterLabel,
      }
    : {
        id: "ch-gate-mandatory",
        type: "gate",
        enabled: true,
        duration_sec: 6,
        title: preset.chapterLabel,
      };

  const ordered: TimelineChapter[] = [...intros, primaryGate, ...content];

  // Auto-trim if adding mandatory gate pushes enabled total above 60s
  let total = ordered.reduce((sum, ch) => (ch.enabled ? sum + ch.duration_sec : sum), 0);
  if (total > 60) {
    for (let i = ordered.length - 1; i >= 0 && total > 60; i--) {
      const ch = ordered[i];
      if (!ch.enabled || ch.type === "gate" || ch.duration_sec <= 2) continue;
      const trim = Math.min(ch.duration_sec - 2, total - 60);
      ch.duration_sec -= trim;
      total -= trim;
    }
  }

  return ordered;
}
