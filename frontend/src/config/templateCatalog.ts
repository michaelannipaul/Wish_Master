import type { MediaItem, TemplateTheme } from "../types";

export type CatalogCategory =
  | "Cute"
  | "Romantic"
  | "Friendship"
  | "Cinematic & Retro";

export interface TemplateCatalogItem {
  id: TemplateTheme;
  title: string;
  category: CatalogCategory;
  badge: string;
  durationLabel: string;
  description: string;
  sampleMessage: string;
  gradient: string;
  features: string[];
}

function makeSampleSvgDataUri(title: string, bg1: string, bg2: string, emojiLabel: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="480" rx="28" fill="url(#g)"/>
    <circle cx="520" cy="95" r="70" fill="rgba(255,255,255,0.16)"/>
    <circle cx="110" cy="390" r="95" fill="rgba(255,255,255,0.12)"/>
    <text x="320" y="215" text-anchor="middle" font-family="Arial,sans-serif" font-size="64" fill="#ffffff">${emojiLabel}</text>
    <text x="320" y="295" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="bold" fill="#ffffff">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getSampleMemories(recipientName: string): MediaItem[] {
  const safeName = recipientName.trim() || "Alex";
  return [
    {
      type: "image",
      url: makeSampleSvgDataUri(`Best Day with ${safeName}`, "#ec4899", "#8b5cf6", "★"),
      caption: `Unforgettable moments with ${safeName}`,
    },
    {
      type: "image",
      url: makeSampleSvgDataUri("Golden Hour Memories", "#f59e0b", "#ec4899", "♥"),
      caption: "Here's to another bright year ahead",
    },
  ];
}

export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [
  // CUTE (4)
  {
    id: "SWEET_GIFT",
    title: "Sweetest Birthday Gift",
    category: "Cute",
    badge: "INTERACTIVE • 3 STAGES",
    durationLabel: "Up to 60s • Story",
    description:
      "Pastel clouds, falling petals, playful bunny gate, cake cutting, and Polaroid reveal.",
    sampleMessage:
      "Happy Birthday, {name}! Every moment with you feels like magic. May your year ahead sparkle with joy!",
    gradient: "from-pink-500/30 via-rose-400/20 to-violet-500/30",
    features: [
      "Interactive 3-stage bunny gate & falling petals",
      "Interactive candle blowing & cake cutting",
      "Up to 5 Photos / Short Videos (≤10s)",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "CUTE_PARTY",
    title: "Cute Pastel Birthday Party",
    category: "Cute",
    badge: "ANIMATED STORY",
    durationLabel: "Up to 60s • Story",
    description:
      "Floating balloons, pastel frosting cake, bouncing typography, and tilted Polaroid pops.",
    sampleMessage:
      "Happy Birthday, {name}! Wishing you endless cake, cozy laughs, and the sweetest surprises all year!",
    gradient: "from-pink-400/30 via-amber-300/20 to-rose-400/30",
    features: [
      "Floating balloons & confetti finale",
      "Interactive cake cutting ritual",
      "Up to 5 Photos / Short Videos (≤10s)",
      "Customizable pastel palette & chapters",
    ],
  },
  {
    id: "TEDDY_CLOUDS",
    title: "Teddy Bear Hug Notes",
    category: "Cute",
    badge: "CUTE MASCOT",
    durationLabel: "Up to 60s • Story",
    description:
      "Warm cream & peach sky, hugging teddy mascot, and tap-to-flip sticky-note wishes.",
    sampleMessage:
      "Sending the biggest birthday bear hug to {name}! Hope today wraps you in warmth and smiles.",
    gradient: "from-orange-400/30 via-amber-200/20 to-pink-400/30",
    features: [
      "Warm peach sky & teddy mascot",
      "Tap-to-flip sticky-note appreciation cards",
      "Interactive cake cutting & Polaroid memories",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "PASTEL_DIARY",
    title: "Kawaii Scrapbook Diary",
    category: "Cute",
    badge: "SCRAPBOOK",
    durationLabel: "Up to 60s • Story",
    description:
      "Soft pastel diary aesthetic, taped Polaroids, doodle stars, and playful typography.",
    sampleMessage:
      "Dear {name}, another chapter of awesome memories begins today — happy birthday!",
    gradient: "from-pink-400/30 via-sky-300/20 to-purple-400/30",
    features: [
      "Doodle stars & scrapbook Polaroid framing",
      "Multiple custom message slides",
      "Interactive cake cutting ceremony",
      "Customizable timeline up to 60 seconds",
    ],
  },

  // ROMANTIC (4)
  {
    id: "ROMANTIC_REEL",
    title: "Romantic Video Memory Reel",
    category: "Romantic",
    badge: "VIDEO • ANIMATED",
    durationLabel: "Up to 60s • Reel",
    description:
      "Deep rose-violet glow, floating hearts, cross-fading slideshow, and typewriter love note.",
    sampleMessage:
      "To my favorite person in the world, {name} — happy birthday! Here's to another trip around the sun together.",
    gradient: "from-rose-600/30 via-pink-500/20 to-purple-700/30",
    features: [
      "Cross-fading photo & video memory reel",
      "Typewriter love note reveal",
      "Interactive candle blowing & cake cutting",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "LOVE_LETTER",
    title: "Midnight Love Letter",
    category: "Romantic",
    badge: "LOVE LETTER",
    durationLabel: "Up to 60s • Story",
    description:
      "Warm candlelight rose glow, serif typewriter letter, and intimate memory keepsakes.",
    sampleMessage:
      "Every day with you feels like a gift, {name}. Happy Birthday to the one who holds my heart.",
    gradient: "from-rose-700/30 via-red-500/20 to-amber-500/25",
    features: [
      "Candlelight rose-gold serif typography",
      "Typewriter letter & multi-slide notes",
      "Up to 5 Photos / Short Videos (≤10s)",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "STARLIGHT_US",
    title: "Under the Stars",
    category: "Romantic",
    badge: "STARLIGHT",
    durationLabel: "Up to 60s • Reel",
    description:
      "Indigo-plum night sky, twinkling stars, and cinematic captions for your favorite moments.",
    sampleMessage:
      "Under every sky, {name}, you shine the brightest. Happy Birthday to my forever star.",
    gradient: "from-indigo-600/30 via-purple-500/20 to-pink-500/30",
    features: [
      "Twinkling starlight night sky",
      "Cinematic memory slideshow",
      "Interactive cake cutting & wish ritual",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "SUNSET_PROMISE",
    title: "Golden Hour Promise",
    category: "Romantic",
    badge: "GOLDEN HOUR",
    durationLabel: "Up to 60s • Story",
    description:
      "Rose-amber sunset gradient, drifting bokeh orbs, and poetic birthday slides.",
    sampleMessage:
      "Like golden hour light, {name}, you make everything warmer. Wishing you the happiest birthday.",
    gradient: "from-orange-500/30 via-rose-500/20 to-pink-500/30",
    features: [
      "Warm sunset gradient & poetic serif text",
      "Multi-slide romantic messages",
      "Up to 5 Photos / Short Videos (≤10s)",
      "Customizable timeline up to 60 seconds",
    ],
  },

  // FRIENDSHIP (4)
  {
    id: "FRIENDS_NEON",
    title: "Neon Friends Celebration",
    category: "Friendship",
    badge: "HIGH ENERGY",
    durationLabel: "Up to 60s • Neon",
    description:
      "Electric cyan/magenta glow, confetti cannons, and interactive swipeable memory deck.",
    sampleMessage:
      "Cheers to you, {name}! Life is infinitely brighter with a friend like you. Let's make this year legendary!",
    gradient: "from-cyan-500/30 via-blue-500/20 to-fuchsia-500/30",
    features: [
      "Instant confetti cannons & neon glow",
      "Swipeable interactive memory deck",
      "Interactive cake cutting ritual",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "BESTIE_SCRAPBOOK",
    title: "Bestie Chaos & Laughs",
    category: "Friendship",
    badge: "BESTIE COLLAGE",
    durationLabel: "Up to 60s • Story",
    description:
      "Vibrant coral & yellow energy, playful flip cards, and chaotic bestie appreciation notes.",
    sampleMessage:
      "Happy Birthday to my ride-or-die, {name}! Thank you for every inside joke and adventure.",
    gradient: "from-rose-500/30 via-amber-400/20 to-cyan-400/25",
    features: [
      "Tap-to-flip bestie appreciation cards",
      "Polaroid collage & confetti burst",
      "Interactive cake cutting ritual",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "ROADTRIP_FILM",
    title: "35mm Memory Filmstrip",
    category: "Friendship",
    badge: "FILMSTRIP REEL",
    durationLabel: "Up to 60s • Film",
    description:
      "Retro 35mm sprocket filmstrip scrolling your candid photos & videos with date captions.",
    sampleMessage:
      "Here's to every roadtrip, late-night snack, and memory ahead, {name}. Happy Birthday!",
    gradient: "from-sky-500/30 via-slate-700/30 to-amber-400/25",
    features: [
      "Authentic 35mm sprocket filmstrip layout",
      "Supports photos & 5–10s video clips",
      "Interactive cake cutting & finale",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "SQUAD_AWARDS",
    title: "Squad Roast & Awards",
    category: "Friendship",
    badge: "AWARDS SHOW",
    durationLabel: "Up to 60s • Party",
    description:
      "Spotlight stage reveal with customizable funny squad award cards and confetti pop.",
    sampleMessage:
      "And the award for Best Human Ever goes to {name}! Happy Birthday from your biggest fans!",
    gradient: "from-purple-600/30 via-cyan-500/20 to-fuchsia-500/30",
    features: [
      "Tap-to-reveal funny squad award cards",
      "Swipeable memory deck & confetti cannon",
      "Interactive cake cutting ceremony",
      "Customizable timeline up to 60 seconds",
    ],
  },

  // CINEMATIC & RETRO (2)
  {
    id: "ELEGANT_GOLD",
    title: "Cinematic Gold & Shimmer",
    category: "Cinematic & Retro",
    badge: "CINEMATIC",
    durationLabel: "Up to 60s • Tribute",
    description:
      "Obsidian canvas with sweeping gold shimmer particles, serif typography, and clean gallery.",
    sampleMessage:
      "Warmest wishes on your birthday, {name}. May the coming year bring you joy, grace, and milestones.",
    gradient: "from-amber-400/30 via-yellow-500/15 to-slate-800/40",
    features: [
      "Obsidian & gold shimmer tribute",
      "Editorial serif typography fade-in",
      "Interactive cake cutting & clean grid",
      "Customizable timeline up to 60 seconds",
    ],
  },
  {
    id: "RETRO_PIXEL",
    title: "Retro Pixel Sweetness",
    category: "Cinematic & Retro",
    badge: "RETRO ARCADE",
    durationLabel: "Up to 60s • Arcade",
    description:
      "Pixelated birthday cake, starry arcade sky, Press Start reveal, and crisp monospace styling.",
    sampleMessage:
      "LEVEL UP, {name}! Wishing you 1-UP energy, epic adventures, and a legendary birthday!",
    gradient: "from-sky-500/30 via-indigo-500/20 to-pink-500/30",
    features: [
      "Pixel birthday cake & starry arcade sky",
      "Interactive cake cutting & retro cards",
      "Up to 5 Photos / Short Videos (≤10s)",
      "Customizable timeline up to 60 seconds",
    ],
  },
];
