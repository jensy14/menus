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
    descriptionLong: botanaItemVisuals["Pasta Trufada"].descriptionLong,
    ingredients: [...botanaItemVisuals["Pasta Trufada"].ingredients],
    allergens: [...botanaItemVisuals["Pasta Trufada"].allergens],
    calories: botanaItemVisuals["Pasta Trufada"].calories,
    price: botanaItemVisuals["Pasta Trufada"].price,
    offerPrice: botanaItemVisuals["Pasta Trufada"].offerPrice,
    offerLabel: botanaItemVisuals["Pasta Trufada"].offerLabel,
    featured: botanaItemVisuals["Pasta Trufada"].featured,
    sortOrder: botanaItemVisuals["Pasta Trufada"].sortOrder,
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
    descriptionLong: botanaItemVisuals["Smash Burger"].descriptionLong,
    ingredients: [...botanaItemVisuals["Smash Burger"].ingredients],
    allergens: [...botanaItemVisuals["Smash Burger"].allergens],
    calories: botanaItemVisuals["Smash Burger"].calories,
    price: botanaItemVisuals["Smash Burger"].price,
    offerPrice: botanaItemVisuals["Smash Burger"].offerPrice,
    offerLabel: botanaItemVisuals["Smash Burger"].offerLabel,
    featured: botanaItemVisuals["Smash Burger"].featured,
    sortOrder: botanaItemVisuals["Smash Burger"].sortOrder,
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
    descriptionLong: botanaItemVisuals["Mango Mojito"].descriptionLong,
    ingredients: [...botanaItemVisuals["Mango Mojito"].ingredients],
    allergens: [...botanaItemVisuals["Mango Mojito"].allergens],
    calories: botanaItemVisuals["Mango Mojito"].calories,
    price: botanaItemVisuals["Mango Mojito"].price,
    offerPrice: botanaItemVisuals["Mango Mojito"].offerPrice,
    offerLabel: botanaItemVisuals["Mango Mojito"].offerLabel,
    featured: botanaItemVisuals["Mango Mojito"].featured,
    sortOrder: botanaItemVisuals["Mango Mojito"].sortOrder,
    likes: botanaItemVisuals["Mango Mojito"].likes,
    etaMinutes: botanaItemVisuals["Mango Mojito"].etaMinutes,
    media: [
      ...botanaItemVisuals["Mango Mojito"].media
    ]
  }
];
