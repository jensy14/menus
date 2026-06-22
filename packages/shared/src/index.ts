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
  price: number;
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

export { botanaBrand, botanaCategoryVisuals, botanaItemVisuals, getBotanaCategoryVisual, getBotanaItemVisual } from "./botana";
