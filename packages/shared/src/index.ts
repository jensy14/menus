export type VenueKind = "restaurant" | "foodpark";

export type MenuItemMediaKind = "image" | "video";

export interface MenuCategory {
  id: string;
  name: string;
  emoji: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  descriptionLong: string;
  ingredients: string[];
  allergens: string[];
  calories: number | null;
  price: number;
  offerPrice: number | null;
  offerLabel: string | null;
  featured: boolean;
  sortOrder: number;
  likes: number;
  etaMinutes: number;
  media: Array<{
    type: MenuItemMediaKind;
    src: string;
    alt: string;
  }>;
}

export interface Venue {
  id: string;
  name: string;
  kind: VenueKind;
  city: string;
}

export {
  botanaBrand,
  botanaCategoryVisuals,
  botanaItemVisuals,
  getBotanaCategoryVisual,
  getBotanaItemVisual
} from "./botana";
export { marYFuegoCategories, marYFuegoMenuItems, marYFuegoVenue } from "./mar-y-fuego";
export { getVenueBrand } from "./venue-brand";
