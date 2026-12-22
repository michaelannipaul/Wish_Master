export type UserRole = "user" | "superadmin";
export type DeliveryMethod =
  | "SMS"
  | "EMAIL"
  | "BOTH"
  | "WHATSAPP_MANUAL"
  | "EMAIL_PLUS_WA_REMINDER";
export type WishStatus = "PENDING" | "PROCESSING" | "SENT" | "PARTIAL" | "FAILED";
export type ChannelStatus = "PENDING" | "SENT" | "FAILED" | "SKIPPED";

export type TemplateTheme =
  | "SWEET_GIFT"
  | "CUTE_PARTY"
  | "TEDDY_CLOUDS"
  | "PASTEL_DIARY"
  | "ROMANTIC_REEL"
  | "LOVE_LETTER"
  | "STARLIGHT_US"
  | "SUNSET_PROMISE"
  | "FRIENDS_NEON"
  | "BESTIE_SCRAPBOOK"
  | "ROADTRIP_FILM"
  | "SQUAD_AWARDS"
  | "ELEGANT_GOLD"
  | "RETRO_PIXEL"
  | "CUTE"
  | "ROMANTIC"
  | "FRIENDS"
  | "ELEGANT";

export type BgStyle =
  | "pastel-clouds"
  | "midnight-rose"
  | "neon-party"
  | "obsidian-gold"
  | "soft-sunset"
  | "starry-pixel";

export type FontStyle =
  | "playful"
  | "romantic-serif"
  | "modern-clean"
  | "elegant-display"
  | "pixel-arcade";

export type ParticleEffect =
  | "petals"
  | "hearts"
  | "confetti"
  | "sparkles"
  | "balloons"
  | "stars"
  | "none";

export type PromptCharacter =
  | "bunny"
  | "teddy"
  | "cat"
  | "cake"
  | "bear"
  | "heart"
  | "sealed_heart"
  | "moon_stars"
  | "rose"
  | "couple_silhouette"
  | "party_shades"
  | "polaroid_cam"
  | "trophy"
  | "lightning_star"
  | "gold_crest"
  | "champagne_star"
  | "laurel_seal"
  | "pixel_gift"
  | "pixel_cake"
  | "pixel_heart"
  | "custom_image";

export type MediaLayout = "polaroid" | "filmstrip" | "slideshow" | "deck" | "grid";

export type TimelineChapterType =
  | "intro"
  | "gate"
  | "message"
  | "photos"
  | "video"
  | "cake_cutting"
  | "mini_notes"
  | "finale";

export interface TimelineChapter {
  id: string;
  type: TimelineChapterType;
  enabled: boolean;
  duration_sec: number;
  title?: string;
  body?: string;
  media_indices?: number[];
  config?: Record<string, unknown>;
}

export interface WishCustomization {
  primary_color: string;
  secondary_color: string;
  bg_style: BgStyle;
  font_style: FontStyle;
  particle_effect: ParticleEffect;
  confetti_enabled: boolean;

  intro_enabled: boolean;
  intro_badge: string;
  intro_title: string;
  intro_subtitle: string;
  intro_countdown_seconds: number;

  prompt_enabled: boolean;
  prompt_bar_url: string;
  prompt_badge: string;
  prompt_title: string;
  prompt_question: string;
  prompt_character: PromptCharacter;
  prompt_character_image_url: string | null;
  yes_button_text: string;
  no_button_enabled: boolean;
  no_button_text: string;
  no_responses: string[];

  reveal_eyebrow: string;
  reveal_headline: string;
  signature_prefix: string;
  sender_display_name: string | null;
  show_sender_name: boolean;
  typewriter_effect: boolean;
  media_layout: MediaLayout;
  footer_note: string | null;
  timeline_chapters?: TimelineChapter[] | null;

  email_subject: string | null;
  email_teaser: string | null;
}

export interface User {
  id: number;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Recipient {
  id: number;
  user_id: number;
  name: string;
  dob: string;
  phone_number: string | null;
  email: string | null;
  timezone: string;
}

export interface RecipientPayload {
  name: string;
  dob: string;
  phone_number?: string | null;
  email?: string | null;
  timezone: string;
}

export interface Template {
  id: number;
  category: string;
  content_text: string;
  created_by: number | null;
}

export interface TemplatePayload {
  category: string;
  content_text: string;
}

export interface MediaItem {
  type: "image" | "video";
  url: string;
  caption?: string | null;
  storage_path?: string | null;
}

export interface ScheduledWish {
  id: number;
  slug: string;
  share_url?: string;
  whatsapp_share_url?: string;
  recipient_id: number;
  template_id: number | null;
  custom_message: string | null;
  sender_display_name?: string | null;
  template_theme: TemplateTheme;
  media_items: MediaItem[];
  customization?: Partial<WishCustomization> | null;
  delivery_method: DeliveryMethod;
  status: WishStatus;
  email_status?: ChannelStatus;
  sms_status?: ChannelStatus;
  email_error?: string | null;
  sms_error?: string | null;
  scheduled_time: string;
  error_message?: string | null;
  sent_at?: string | null;
  recipient?: Recipient | null;
  template?: Template | null;
}

export interface ScheduledWishPayload {
  recipient_id: number;
  template_id?: number | null;
  custom_message?: string | null;
  sender_display_name?: string | null;
  template_theme: TemplateTheme;
  media_items: MediaItem[];
  customization?: Partial<WishCustomization> | null;
  delivery_method: DeliveryMethod;
  scheduled_time: string;
}

export interface PublicWishData {
  slug: string;
  recipient_name: string;
  sender_name: string;
  message: string;
  template_theme: TemplateTheme;
  media_items: MediaItem[];
  customization?: Partial<WishCustomization> | null;
  scheduled_time: string;
}

export interface UpcomingBirthdayItem {
  recipient: Recipient;
  days_until_birthday: number;
  next_birthday_date: string;
  turning_age: number;
  scheduled_wishes_count: number;
  pending_wish: ScheduledWish | null;
}
