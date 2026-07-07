import type { MenuCategory, MenuItem, Venue } from "./index";

export const demoVenue: Venue = {
  id: "venue_demo_restaurant",
  name: "Restaurante Demo",
  kind: "restaurant" as const,
  city: "Santo Domingo"
};

export const demoCategories: MenuCategory[] = [
  { id: "cat_entradas", name: "Entradas", emoji: "🥗" },
  { id: "cat_principales", name: "Platos Principales", emoji: "🍽️" },
  { id: "cat_especiales", name: "Especiales", emoji: "🔥" },
  { id: "cat_bebidas", name: "Bebidas", emoji: "🥤" },
  { id: "cat_postres", name: "Postres", emoji: "🍯" }
];

export const demoMenuItems: MenuItem[] = [
  {
    id: "item_demo_01",
    name: "Plato de prueba 1",
    description: "Descripción del plato de prueba. Agrega tus propios platos desde el panel de administración.",
    price: 8.5,
    likes: 0,
    etaMinutes: 10,
    media: []
  },
  {
    id: "item_demo_02",
    name: "Plato de prueba 2",
    description: "Otro plato de demostración. Personaliza el menú desde el panel admin.",
    price: 9.0,
    likes: 0,
    etaMinutes: 12,
    media: []
  },
  {
    id: "item_demo_03",
    name: "Bebida demo",
    description: "Bebida de demostración del sistema.",
    price: 4.5,
    likes: 0,
    etaMinutes: 4,
    media: []
  }
];
