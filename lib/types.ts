export const LANGS = ['en', 'el', 'ro', 'tr'] as const;
export type Lang = (typeof LANGS)[number];
export type L10n = Partial<Record<Lang, string>>;

export type Category = { id: string; slug: string; name: L10n; note: L10n | null; sort: number; visible: boolean; photo?: string | null };
export type MenuItem = { id: string; category_id: string; name: L10n; description: L10n | null; allergens: string[]; price: number | null; ask_price: boolean; sort: number; visible: boolean };
export type Area = { id: string; name: L10n; sort: number; width: number; height: number };
export type DiningTable = { id: string; area_id: string; label: string; seats: number; shape: 'rect' | 'round'; x: number; y: number; w: number; h: number; rotation: number; active: boolean; sort: number };
export type Media = { id: string; kind: 'photo' | 'video' | 'instagram'; url: string; storage_path?: string | null; caption: L10n | null; sort: number; visible: boolean; featured: boolean };
export type Booking = { id: string; ref: string; date: string; seating: string; guests: number; name: string; phone: string | null; note: string | null; agency: string | null; lang: string; source: 'web' | 'agency' | 'admin' | 'block'; status: 'pending' | 'accepted' | 'declined' | 'cancelled'; table_ids: string[]; created_at: string };

export type Settings = {
  booking: { enabled: boolean; seatings: string[]; whatsapp: string; max_days_ahead: number; max_party_online: number };
  live: { enabled: boolean; popup: boolean; days: number[]; time: string; place: string; title: L10n; text: L10n; poster_url: string | null };
  reviews: { rating: number; count: number; google_url: string; shapo_id?: string };
  /** Closed for the season: booking stops and the site shows a notice. */
  season?: { closed: boolean; reopen: string | null };
  /** Single days (YYYY-MM-DD) with no online booking, for example a private event. */
  closed_days?: string[];
  /** Opening hours: open days (0 = Sunday) and one time range. Not shown until Fatih fills it in. */
  hours?: { days: number[]; open: string; close: string } | null;
  contact: { phone: string; lat: number; lng: number; facebook: string; instagram: string; tiktok: string };
  menu_pages: Record<string, string[]>;
};

export type Review = { id: string; name: string; lang: string; stars: number; text: string; date: string | null; sort: number; visible: boolean;
  /** Set for reviews that come live from Google: author link and photo must be shown (Google's rules). */
  google?: { author_url: string | null; photo: string | null; url: string | null } };
export type SiteData = { categories: Category[]; items: MenuItem[]; areas: Area[]; tables: DiningTable[]; media: Media[]; reviews: Review[]; settings: Settings; live: boolean };

export const tr = (v: L10n | null | undefined, lang: Lang) => (v ? v[lang] || v.en || Object.values(v)[0] || '' : '');
