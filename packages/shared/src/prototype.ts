import type { MenuCategory, MenuItem, Venue } from "./index";
import { botanaBrand, botanaCategoryVisuals, botanaItemVisuals } from "./botana";

export const demoVenue: Venue = {
  id: botanaBrand.venueId,
  name: botanaBrand.venueName,
  kind: botanaBrand.venueKind,
  city: botanaBrand.city
};

export const demoCategories: MenuCategory[] = [
  { id: "cat_classics", name: botanaCategoryVisuals[0].name, emoji: botanaCategoryVisuals[0].emoji },
  { id: "cat_filled", name: botanaCategoryVisuals[1].name, emoji: botanaCategoryVisuals[1].emoji },
  { id: "cat_specials", name: botanaCategoryVisuals[2].name, emoji: botanaCategoryVisuals[2].emoji },
  { id: "cat_drinks", name: botanaCategoryVisuals[3].name, emoji: botanaCategoryVisuals[3].emoji },
  { id: "cat_sweets", name: botanaCategoryVisuals[4].name, emoji: botanaCategoryVisuals[4].emoji }
];

export const demoMenuItems: MenuItem[] = [
  {
    id: "item_queso_fundido",
    name: botanaItemVisuals["Pasta Trufada"].name,
    description: botanaItemVisuals["Pasta Trufada"].description,
    price: botanaItemVisuals["Pasta Trufada"].price,
    likes: botanaItemVisuals["Pasta Trufada"].likes,
    etaMinutes: botanaItemVisuals["Pasta Trufada"].etaMinutes,
    media: [
      ...botanaItemVisuals["Pasta Trufada"].media
    ]
  },
  {
    id: "item_pollo_criollo",
    name: botanaItemVisuals["Smash Burger"].name,
    description: botanaItemVisuals["Smash Burger"].description,
    price: botanaItemVisuals["Smash Burger"].price,
    likes: botanaItemVisuals["Smash Burger"].likes,
    etaMinutes: botanaItemVisuals["Smash Burger"].etaMinutes,
    media: [
      ...botanaItemVisuals["Smash Burger"].media
    ]
  },
  {
    id: "item_batida_mango",
    name: botanaItemVisuals["Mango Mojito"].name,
    description: botanaItemVisuals["Mango Mojito"].description,
    price: botanaItemVisuals["Mango Mojito"].price,
    likes: botanaItemVisuals["Mango Mojito"].likes,
    etaMinutes: botanaItemVisuals["Mango Mojito"].etaMinutes,
    media: [
      ...botanaItemVisuals["Mango Mojito"].media
    ]
  }
];
