/** Shape returned by the get_public_menu() database function. */
export interface PublicVariant { id: string; name_fr: string; name_en: string | null; name_ar?: string | null; price_fcfa: number; }
export interface PublicDish {
  id: string;
  name_fr: string; name_en: string | null; name_ar?: string | null;
  description_fr: string | null; description_en: string | null; description_ar?: string | null;
  price_fcfa: number | null;
  image_path: string | null;
  tags: string[];
  available: boolean;
  variants: PublicVariant[];
}
export interface PublicCategory {
  id: string;
  name_fr: string; name_en: string | null; name_ar?: string | null;
  description_fr: string | null; description_en: string | null; description_ar?: string | null;
  dishes: PublicDish[];
}
export interface PublicSpecial {
  id: string; valid_on: string; dish_id: string | null;
  title_fr: string; title_en: string | null; title_ar?: string | null;
  description_fr: string | null; description_en: string | null; description_ar?: string | null;
  price_fcfa: number | null; image_path: string | null;
  /** null = all locations. */
  branch_slug?: string | null;
}
export interface OpeningSlot { weekday: number; opens_at: string; closes_at: string; }
export interface PublicRestaurant {
  id: string; slug: string; name: string;
  tagline_fr: string | null; tagline_en: string | null; tagline_ar?: string | null; cuisine: string | null;
  logo_path: string | null; cover_path: string | null; accent_color: string;
  whatsapp: string | null; phone: string | null; address: string | null; city: string;
  maps_url: string | null; latitude: number | null; longitude: number | null;
  timezone: string; default_locale: "fr" | "en" | "ar";
  menu_updated_at: string; show_branding: boolean;
  menu_theme: "light" | "dark";
  menu_bg?: string | null;
}
export interface BranchOverride { dish_id: string; price_fcfa: number | null; available: boolean | null; hidden: boolean; }
export interface PublicBranch {
  slug: string; name: string; is_main: boolean;
  address: string | null; phone: string | null; whatsapp: string | null; maps_url: string | null;
  /** Empty = same hours as the main location. */
  hours: OpeningSlot[];
  overrides: BranchOverride[];
}
export interface PublicMenu {
  restaurant: PublicRestaurant;
  branches?: PublicBranch[];
  hours: OpeningSlot[];
  specials: PublicSpecial[];
  categories: PublicCategory[];
}
