import type { TemplateTheme, TimelineChapter, WishCustomization } from "../types";
import {
  DEFAULT_GATE_BY_GENRE,
  ensureMandatoryGate,
  getGenreForTheme,
} from "./genreGates";

export function buildDefaultTimeline(
  theme: TemplateTheme,
  opts?: {
    hasIntro?: boolean;
    hasGate?: boolean;
    mediaLayout?: string;
    cakeColor?: string;
  }
): TimelineChapter[] {
  const chapters: TimelineChapter[] = [];
  if (opts?.hasIntro) {
    chapters.push({
      id: "ch-intro",
      type: "intro",
      enabled: true,
      duration_sec: 4,
      title: "Cloud Intro",
    });
  }
  if (opts?.hasGate) {
    chapters.push({
      id: "ch-gate",
      type: "gate",
      enabled: true,
      duration_sec: 6,
      title: "Playful Gate",
    });
  }
  chapters.push(
    {
      id: "ch-msg-1",
      type: "message",
      enabled: true,
      duration_sec: 8,
      title: "Birthday Note",
      body: "",
    },
    {
      id: "ch-photos",
      type: "photos",
      enabled: true,
      duration_sec: 8,
      title: "Memory Gallery",
      config: { layout: opts?.mediaLayout || "polaroid", fit: "cover" },
    },
    {
      id: "ch-cake",
      type: "cake_cutting",
      enabled: true,
      duration_sec: 10,
      title: "Make a Wish & Cut the Cake",
      body: "Make a wish, {name}! Every dream of yours is coming true.",
      config: { cake_color: opts?.cakeColor || "vanilla-pink", candle_count: 3 },
    },
    {
      id: "ch-notes",
      type: "mini_notes",
      enabled: theme === "TEDDY_CLOUDS" || theme === "SQUAD_AWARDS" || theme === "BESTIE_SCRAPBOOK",
      duration_sec: 8,
      title: "Little Reasons We Celebrate You",
      config: {
        notes: [
          "Your laugh lights up every room",
          "Always the best memories together",
          "Here's to your brightest year yet!",
        ],
      },
    },
    {
      id: "ch-finale",
      type: "finale",
      enabled: true,
      duration_sec: 7,
      title: "Celebration Finale",
    }
  );
  return chapters;
}

const CUTE_BASE: WishCustomization = {
  primary_color: "#f43f5e",
  secondary_color: "#fbbf24",
  bg_style: "pastel-clouds",
  font_style: "playful",
  particle_effect: "balloons",
  confetti_enabled: true,

  intro_enabled: false,
  intro_badge: "BIRTHDAY MAGIC",
  intro_title: "A Sweet Surprise Awaits",
  intro_subtitle: "Tap anywhere to open...",
  intro_countdown_seconds: 0,

  prompt_enabled: false,
  prompt_bar_url: "cute.birthday.wish",
  prompt_badge: "SWEET SURPRISE",
  prompt_title: "Someone sent you birthday magic",
  prompt_question: "Ready to unwrap it?",
  prompt_character: "bear",
  prompt_character_image_url: null,
  yes_button_text: "YES, OPEN!",
  no_button_enabled: true,
  no_button_text: "NOT YET",
  no_responses: ["It's full of birthday cake!", "Don't keep the balloons waiting!"],

  reveal_eyebrow: "BIRTHDAY MAGIC",
  reveal_headline: "Happy Birthday, {name}!",
  signature_prefix: "With lots of hugs,",
  sender_display_name: null,
  show_sender_name: true,
  typewriter_effect: false,
  media_layout: "polaroid",
  footer_note: null,
  timeline_chapters: buildDefaultTimeline("CUTE_PARTY", { mediaLayout: "polaroid" }),

  email_subject: "",
  email_teaser: "",
};

const ROMANTIC_BASE: WishCustomization = {
  primary_color: "#fb7185",
  secondary_color: "#a855f7",
  bg_style: "midnight-rose",
  font_style: "romantic-serif",
  particle_effect: "hearts",
  confetti_enabled: false,

  intro_enabled: false,
  intro_badge: "FOR SOMEONE SPECIAL",
  intro_title: "Written Under the Stars",
  intro_subtitle: "Tap anywhere to read...",
  intro_countdown_seconds: 0,

  prompt_enabled: false,
  prompt_bar_url: "love.note.wish",
  prompt_badge: "LOVE NOTE",
  prompt_title: "I wrote something from the heart",
  prompt_question: "May I share it with you?",
  prompt_character: "heart",
  prompt_character_image_url: null,
  yes_button_text: "READ NOTE",
  no_button_enabled: false,
  no_button_text: "LATER",
  no_responses: ["My heart is waiting for you!"],

  reveal_eyebrow: "FOR MY DEAREST",
  reveal_headline: "For My Dearest {name}",
  signature_prefix: "Forever yours,",
  sender_display_name: null,
  show_sender_name: true,
  typewriter_effect: true,
  media_layout: "slideshow",
  footer_note: null,
  timeline_chapters: buildDefaultTimeline("ROMANTIC_REEL", {
    mediaLayout: "slideshow",
    cakeColor: "lavender-berry",
  }),

  email_subject: "",
  email_teaser: "",
};

const FRIENDS_BASE: WishCustomization = {
  primary_color: "#22d3ee",
  secondary_color: "#e879f9",
  bg_style: "neon-party",
  font_style: "modern-clean",
  particle_effect: "confetti",
  confetti_enabled: true,

  intro_enabled: false,
  intro_badge: "SQUAD ALERT",
  intro_title: "Time to Celebrate!",
  intro_subtitle: "Tap to drop the confetti...",
  intro_countdown_seconds: 0,

  prompt_enabled: false,
  prompt_bar_url: "squad.party.wish",
  prompt_badge: "PARTY INVITE",
  prompt_title: "Your squad put something together",
  prompt_question: "Ready to see it?",
  prompt_character: "cat",
  prompt_character_image_url: null,
  yes_button_text: "LET'S GO!",
  no_button_enabled: true,
  no_button_text: "NAH",
  no_responses: ["No way you're skipping this!", "Hit YES already!"],

  reveal_eyebrow: "SQUAD CELEBRATION",
  reveal_headline: "HAPPY B-DAY, {name}!",
  signature_prefix: "Your partner in crime,",
  sender_display_name: null,
  show_sender_name: true,
  typewriter_effect: false,
  media_layout: "deck",
  footer_note: null,
  timeline_chapters: buildDefaultTimeline("FRIENDS_NEON", {
    mediaLayout: "deck",
    cakeColor: "chocolate-fudge",
  }),

  email_subject: "",
  email_teaser: "",
};

const ELEGANT_BASE: WishCustomization = {
  primary_color: "#fbbf24",
  secondary_color: "#f59e0b",
  bg_style: "obsidian-gold",
  font_style: "elegant-display",
  particle_effect: "sparkles",
  confetti_enabled: false,

  intro_enabled: false,
  intro_badge: "A TIMELESS CELEBRATION",
  intro_title: "An Evening of Gold",
  intro_subtitle: "Tap to unveil your tribute...",
  intro_countdown_seconds: 0,

  prompt_enabled: false,
  prompt_bar_url: "tribute.wish",
  prompt_badge: "GOLDEN TRIBUTE",
  prompt_title: "A curated birthday tribute awaits",
  prompt_question: "Would you like to view it?",
  prompt_character: "heart",
  prompt_character_image_url: null,
  yes_button_text: "UNVEIL TRIBUTE",
  no_button_enabled: false,
  no_button_text: "DECLINE",
  no_responses: ["Your tribute awaits."],

  reveal_eyebrow: "A TIMELESS CELEBRATION",
  reveal_headline: "Happy Birthday, {name}",
  signature_prefix: "Warmest regards,",
  sender_display_name: null,
  show_sender_name: true,
  typewriter_effect: false,
  media_layout: "grid",
  footer_note: null,
  timeline_chapters: buildDefaultTimeline("ELEGANT_GOLD", {
    mediaLayout: "grid",
    cakeColor: "matcha-gold",
  }),

  email_subject: "",
  email_teaser: "",
};

export const DEFAULT_CUSTOMIZATIONS: Record<TemplateTheme, WishCustomization> = {
  // Cute (4)
  SWEET_GIFT: {
    primary_color: "#ec4899",
    secondary_color: "#8b5cf6",
    bg_style: "pastel-clouds",
    font_style: "playful",
    particle_effect: "petals",
    confetti_enabled: true,
    intro_enabled: true,
    intro_badge: "A LITTLE BIRTHDAY SECRET",
    intro_title: "Floating Through the Clouds",
    intro_subtitle: "Tap anywhere to part the petals...",
    intro_countdown_seconds: 3,
    prompt_enabled: true,
    prompt_bar_url: "special.delivery.wish",
    prompt_badge: "SPECIAL DELIVERY",
    prompt_title: "I made a little surprise for you",
    prompt_question: "Wanna take a peek?",
    prompt_character: "bunny",
    prompt_character_image_url: null,
    yes_button_text: "YES, SHOW ME!",
    no_button_enabled: true,
    no_button_text: "NOPE",
    no_responses: [
      "Aww pretty please? Say YES!",
      "Come on, I made this just for you!",
      "Pretty please with sprinkles on top?",
    ],
    reveal_eyebrow: "HAPPY BIRTHDAY",
    reveal_headline: "Happy Birthday, {name}!",
    signature_prefix: "With lots of love,",
    sender_display_name: null,
    show_sender_name: true,
    typewriter_effect: true,
    media_layout: "polaroid",
    footer_note: "Made with magic on Wish Master",
    timeline_chapters: buildDefaultTimeline("SWEET_GIFT", {
      hasIntro: true,
      hasGate: true,
      mediaLayout: "polaroid",
    }),
    email_subject: "",
    email_teaser: "",
  },
  CUTE_PARTY: CUTE_BASE,
  TEDDY_CLOUDS: {
    ...CUTE_BASE,
    primary_color: "#fb923c",
    secondary_color: "#f472b6",
    bg_style: "soft-sunset",
    particle_effect: "sparkles",
    prompt_character: "bear",
    reveal_eyebrow: "WARM TEDDY HUGS",
    timeline_chapters: buildDefaultTimeline("TEDDY_CLOUDS", {
      mediaLayout: "polaroid",
      cakeColor: "vanilla-pink",
    }),
  },
  PASTEL_DIARY: {
    ...CUTE_BASE,
    primary_color: "#ec4899",
    secondary_color: "#38bdf8",
    particle_effect: "stars",
    reveal_eyebrow: "KAWAII SCRAPBOOK",
    timeline_chapters: buildDefaultTimeline("PASTEL_DIARY", { mediaLayout: "polaroid" }),
  },

  // Romantic (4)
  ROMANTIC_REEL: ROMANTIC_BASE,
  LOVE_LETTER: {
    ...ROMANTIC_BASE,
    primary_color: "#e11d48",
    secondary_color: "#fbbf24",
    reveal_eyebrow: "MIDNIGHT LOVE LETTER",
    timeline_chapters: buildDefaultTimeline("LOVE_LETTER", {
      mediaLayout: "slideshow",
      cakeColor: "lavender-berry",
    }),
  },
  STARLIGHT_US: {
    ...ROMANTIC_BASE,
    primary_color: "#a855f7",
    secondary_color: "#f472b6",
    particle_effect: "stars",
    reveal_eyebrow: "UNDER THE STARS",
    timeline_chapters: buildDefaultTimeline("STARLIGHT_US", { mediaLayout: "slideshow" }),
  },
  SUNSET_PROMISE: {
    ...ROMANTIC_BASE,
    primary_color: "#f97316",
    secondary_color: "#ec4899",
    bg_style: "soft-sunset",
    reveal_eyebrow: "GOLDEN HOUR PROMISE",
    timeline_chapters: buildDefaultTimeline("SUNSET_PROMISE", { mediaLayout: "slideshow" }),
  },

  // Friendship (4)
  FRIENDS_NEON: FRIENDS_BASE,
  BESTIE_SCRAPBOOK: {
    ...FRIENDS_BASE,
    primary_color: "#fb7185",
    secondary_color: "#facc15",
    reveal_eyebrow: "BESTIE CHAOS & LAUGHS",
    timeline_chapters: buildDefaultTimeline("BESTIE_SCRAPBOOK", { mediaLayout: "polaroid" }),
  },
  ROADTRIP_FILM: {
    ...FRIENDS_BASE,
    primary_color: "#38bdf8",
    secondary_color: "#fbbf24",
    media_layout: "filmstrip",
    reveal_eyebrow: "35MM MEMORY FILMSTRIP",
    timeline_chapters: buildDefaultTimeline("ROADTRIP_FILM", { mediaLayout: "filmstrip" }),
  },
  SQUAD_AWARDS: {
    ...FRIENDS_BASE,
    primary_color: "#a855f7",
    secondary_color: "#22d3ee",
    reveal_eyebrow: "SQUAD ROAST & AWARDS",
    timeline_chapters: buildDefaultTimeline("SQUAD_AWARDS", { mediaLayout: "deck" }),
  },

  // Cinematic & Retro (2)
  ELEGANT_GOLD: ELEGANT_BASE,
  RETRO_PIXEL: {
    primary_color: "#38bdf8",
    secondary_color: "#f472b6",
    bg_style: "starry-pixel",
    font_style: "pixel-arcade",
    particle_effect: "stars",
    confetti_enabled: true,
    intro_enabled: false,
    intro_badge: "PLAYER 1 BIRTHDAY",
    intro_title: "LEVEL UP!",
    intro_subtitle: "PRESS START TO UNWRAP",
    intro_countdown_seconds: 0,
    prompt_enabled: false,
    prompt_bar_url: "arcade.birthday.wish",
    prompt_badge: "BONUS STAGE",
    prompt_title: "A retro surprise cartridge appeared!",
    prompt_question: "Load birthday level?",
    prompt_character: "cat",
    prompt_character_image_url: null,
    yes_button_text: "PRESS START",
    no_button_enabled: true,
    no_button_text: "QUIT",
    no_responses: ["1-UP waiting inside!", "Insert coin -> press START!"],
    reveal_eyebrow: "LEVEL UP • BIRTHDAY EDITION",
    reveal_headline: "HAPPY BIRTHDAY, {name}!",
    signature_prefix: "GG & Love,",
    sender_display_name: null,
    show_sender_name: true,
    typewriter_effect: true,
    media_layout: "grid",
    footer_note: "ACHIEVEMENT UNLOCKED: BEST BIRTHDAY EVER",
    timeline_chapters: buildDefaultTimeline("RETRO_PIXEL", {
      mediaLayout: "grid",
      cakeColor: "vanilla-pink",
    }),
    email_subject: "",
    email_teaser: "",
  },

  // Legacy aliases
  CUTE: CUTE_BASE,
  ROMANTIC: ROMANTIC_BASE,
  FRIENDS: FRIENDS_BASE,
  ELEGANT: ELEGANT_BASE,
};

export function mergeCustomization(
  theme: TemplateTheme,
  partial?: Partial<WishCustomization> | null
): WishCustomization {
  const base = DEFAULT_CUSTOMIZATIONS[theme] ?? DEFAULT_CUSTOMIZATIONS.CUTE_PARTY;
  const genrePreset = DEFAULT_GATE_BY_GENRE[getGenreForTheme(theme)];

  const merged: WishCustomization = {
    ...base,
    prompt_enabled: true,
    prompt_bar_url: genrePreset.barUrl,
    prompt_badge: genrePreset.badge,
    prompt_title: genrePreset.title,
    prompt_question: genrePreset.question,
    prompt_character: genrePreset.defaultMascot,
    yes_button_text: genrePreset.yesText,
    no_button_text: genrePreset.noText,
    no_responses: [...genrePreset.noResponses],
  };

  if (partial) {
    (Object.keys(base) as Array<keyof WishCustomization>).forEach((key) => {
      const val = partial[key];
      if (val !== undefined && val !== null) {
        (merged as unknown as Record<string, unknown>)[key] = val;
      }
    });
  }

  // Mandatory gate can never be disabled
  merged.prompt_enabled = true;
  if (!merged.no_responses || merged.no_responses.length === 0) {
    merged.no_responses = [...genrePreset.noResponses];
  }
  merged.timeline_chapters = ensureMandatoryGate(
    merged.timeline_chapters ?? base.timeline_chapters,
    theme,
    merged
  );
  return merged;
}
