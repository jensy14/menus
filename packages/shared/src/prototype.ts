import type { MenuCategory, MenuItem, Venue } from "./index";

export const demoVenue: Venue = {
  id: "venue_sunset_kitchen",
  name: "Sunset Kitchen",
  kind: "restaurant",
  city: "Santo Domingo"
};

export const demoCategories: MenuCategory[] = [
  { id: "cat_starters", name: "Entradas", emoji: "🥗" },
  { id: "cat_pastas", name: "Pastas", emoji: "🍝" },
  { id: "cat_pizza", name: "Pizza", emoji: "🍕" },
  { id: "cat_drinks", name: "Bebidas", emoji: "🥤" },
  { id: "cat_desserts", name: "Postres", emoji: "🍰" }
];

export const demoMenuItems: MenuItem[] = [
  {
    id: "item_truffle_pasta",
    name: "Pasta Trufada",
    description: "Pasta fresca, mantequilla, crema ligera y láminas de trufa.",
    price: 18,
    likes: 128,
    etaMinutes: 14,
    media: [
      { type: "image", src: "/demo/pasta-1.jpg", alt: "Pasta trufada" },
      { type: "image", src: "/demo/pasta-2.jpg", alt: "Detalle de pasta trufada" }
    ]
  },
  {
    id: "item_smash_burger",
    name: "Smash Burger",
    description: "Doble carne, queso cheddar, pan brioche y salsa de la casa.",
    price: 15,
    likes: 94,
    etaMinutes: 11,
    media: [
      { type: "image", src: "/demo/burger-1.jpg", alt: "Smash burger" }
    ]
  },
  {
    id: "item_mango_mojito",
    name: "Mojito de Mango",
    description: "Menta fresca, ron blanco, mango natural y hielo picado.",
    price: 9,
    likes: 71,
    etaMinutes: 4,
    media: [
      { type: "video", src: "/demo/mojito.mp4", alt: "Mojito de mango" }
    ]
  }
];

