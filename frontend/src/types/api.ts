export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  preferred_language: string;
  is_active: boolean;
  is_verified: boolean;
  roles: string[];
  permissions: string[];
  created_at: string;
}

export interface TemplatePalette {
  id: string;
  name: string;
  primary_hex: string;
  secondary_hex: string;
  accent_hex: string;
  background_hex: string;
  text_hex: string;
  is_default: boolean;
}

export interface TemplateItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  description: string;
  category_slug: string;
  category_name: string;
  subcategory: string | null;
  country: string;
  state: string | null;
  region: string | null;
  religion: string | null;
  community: string | null;
  color: string | null;
  style: string | null;
  tradition_type: string;
  luxury_tier: string;
  orientation: string;
  is_premium: boolean;
  is_featured: boolean;
  popularity_score: number;
  default_language: string;
  thumbnail_url: string;
  preview_desktop_url: string;
  preview_mobile_url: string;
  price_minor: number;
  currency: string;
  palettes: TemplatePalette[];
  tags: string[];
  wishlisted: boolean;
  supported_sections?: string[];
  design_config?: Record<string, any>;
  assets?: { id: string; asset_type: string; public_url: string }[];
}

export interface InvitationEventItem {
  id?: string;
  event_type: string;
  event_name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue_name: string | null;
  address: string | null;
  google_maps_url: string | null;
  description: string | null;
  dress_code: string | null;
  rsvp_enabled: boolean;
  sort_order: number;
}

export interface InvitationData {
  id: string;
  slug: string;
  public_url: string;
  title: string;
  status: string;
  wedding_category: string;
  religion_style: string;
  invitation_language: string;
  website_timezone: string;
  time_format: string;
  wedding_date: string | null;
  is_paid: boolean;
  is_trial?: boolean;
  trial_started_at?: string | null;
  trial_expires_at?: string | null;
  trial_guest_limit?: number;
  trial_views_used?: number;
  trial_expired?: boolean;
  co_edit_token?: string | null;
  guest_limit: number;
  published_at: string | null;
  view_count: number;
  template: {
    id: string;
    code: string;
    slug: string;
    name: string;
    thumbnail_url: string;
    is_premium: boolean;
    design_config: Record<string, any>;
    supported_sections: string[];
    palettes: TemplatePalette[];
    assets: Record<string, string>;
  } | null;
  couple_details: {
    bride_full_name: string;
    groom_full_name: string;
    bride_display_name: string;
    groom_display_name: string;
    bride_photo_url?: string | null;
    groom_photo_url?: string | null;
    couple_photo_url?: string | null;
    love_story: string | null;
    couple_description: string | null;
    invitation_wording: string | null;
  };
  family_details: {
    show_family_section: boolean;
    bride_father_name: string | null;
    bride_mother_name: string | null;
    bride_family_name: string | null;
    bride_family_address: string | null;
    groom_father_name: string | null;
    groom_mother_name: string | null;
    groom_family_name: string | null;
    groom_family_address: string | null;
    cultural_blessing_header: string | null;
  };
  events: InvitationEventItem[];
  photos: { id: string; url: string; caption: string | null; is_cover: boolean; sort_order: number }[];
  music: {
    source_type: string;
    library_track_id: string | null;
    track_title: string | null;
    artist_name: string | null;
    is_enabled: boolean;
    volume_percent: number;
    autoplay_after_interaction: boolean;
    music_start_sec?: number;
    music_end_sec?: number | null;
    audio_url: string | null;
  };
  sections: {
    section_key: string;
    is_visible: boolean;
    title_override: string | null;
    background_override: string | null;
    sort_order: number;
    config_json: Record<string, any>;
  }[];
  customisations: {
    primary_color: string | null;
    secondary_color: string | null;
    accent_color: string | null;
    background_color: string | null;
    text_color: string | null;
    heading_font: string | null;
    body_font: string | null;
    font_scale: string;
    gallery_layout: string;
    animation_preset: string;
    decorative_motif: string | null;
    display_format: string;
    gift_enabled: boolean;
    gift_side: string;
    gift_upi_id: string | null;
    gift_qr_url: string | null;
    gift_bank_details: Record<string, any>;
    rsvp_custom_questions: { key: string; label: string; answer_type?: "yes_no" | "text" }[];
    custom_styles?: Record<string, any>;
  };
  personalized_guest?: {
    guest_id: string;
    full_name: string;
    personal_greeting: string | null;
    max_party_size: number;
    token: string;
  } | null;
  wishes?: {
    id: string;
    sender_name: string;
    relationship_label: string | null;
    message: string;
    created_at: string;
  }[];
}

export interface VideoTemplateItem {
  id: string;
  code: string;
  slug: string;
  title: string;
  description: string;
  category_slug: string;
  category_name: string;
  duration_seconds: number;
  orientation: string;
  resolution: string;
  thumbnail_url: string;
  sample_video_url: string;
  is_featured: boolean;
  starting_price_minor: number;
  currency: string;
  packages: {
    id: string;
    package_name: string;
    currency: string;
    amount_minor: number;
    requires_quote: boolean;
    delivery_days: number;
    revisions_included: number;
    features_json: string[];
  }[];
}
