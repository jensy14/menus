export const botanaBrand = {
  venueId: "venue_sunset_kitchen",
  venueName: "Empanadas Artesanales Botana",
  venueKind: "restaurant" as const,
  city: "Santo Domingo",
  qrCode: "qr-sunset-12",
  colors: {
    red: "#c00310",
    redBright: "#fa2121",
    gold: "#fcb100",
    ink: "#101316",
    cream: "#f4efe7"
  },
  assets: {
    logo: "/botana/logo.webp",
    mark: "/botana/logo-mark.webp",
    empanadasQueso: "/botana/empanadas-queso.webp",
    empanadasPollo: "/botana/empanadas-pollo.webp",
    team: "/botana/team.webp",
    delivery: "/botana/delivery.webp",
    order: "/botana/order.webp",
    phone: "/botana/phone.webp",
    spot: "/botana/spot.webp"
  }
} as const;

export const botanaCategoryVisuals = [
  {
    source: "Entradas",
    name: "Clásicas",
    emoji: "🥟",
    badge: "Las favoritas"
  },
  {
    source: "Pastas",
    name: "Rellenas",
    emoji: "🧀",
    badge: "Queso y pollo"
  },
  {
    source: "Pizza",
    name: "Especiales",
    emoji: "🔥",
    badge: "Más pedidas"
  },
  {
    source: "Bebidas",
    name: "Bebidas",
    emoji: "🥤",
    badge: "Frías y dulces"
  },
  {
    source: "Postres",
    name: "Dulces",
    emoji: "🍯",
    badge: "Para cerrar"
  }
] as const;

type SourcePresentation = {
  name: string;
  description: string;
  descriptionLong: string;
  ingredients: string[];
  allergens: string[];
  calories: number;
  price: number;
  offerPrice: number | null;
  offerLabel: string | null;
  featured: boolean;
  sortOrder: number;
  likes: number;
  etaMinutes: number;
  media: Array<{ type: "image" | "video"; src: string; alt: string }>;
  badge: string;
};

export const botanaItemVisuals: Record<string, SourcePresentation> = {
  "Pasta Trufada": {
    name: "Empanada de Queso Fundido",
    description:
      "Crujiente por fuera, con queso dominicano y mozzarella fundida. La favorita para empezar.",
    descriptionLong:
      "Empanada artesanal frita al momento, con masa de harina de trigo reposada, queso dominicano y mozzarella, terminada con un toque de mantequilla y especias suaves.",
    ingredients: ["Harina de trigo", "Queso dominicano", "Mozzarella", "Mantequilla", "Especias suaves"],
    allergens: ["Gluten", "Lácteos"],
    calories: 420,
    price: 8.5,
    offerPrice: 7.99,
    offerLabel: "2x1 en la tarde",
    featured: true,
    sortOrder: 1,
    likes: 184,
    etaMinutes: 9,
    badge: "Más vendida",
    media: [
      {
        type: "image",
        src: botanaBrand.assets.empanadasQueso,
        alt: "Empanadas de queso doradas"
      },
      {
        type: "image",
        src: botanaBrand.assets.spot,
        alt: "Pedido Botana en mostrador"
      }
    ]
  },
  "Smash Burger": {
    name: "Empanada Criolla de Pollo",
    description:
      "Relleno jugoso de pollo criollo, masa dorada y un toque de salsa de la casa.",
    descriptionLong:
      "Rellena con pollo criollo desmechado, sofrito de cebolla, ají dulce y un punto de salsa de la casa. Crujiente por fuera y suave por dentro.",
    ingredients: ["Pollo criollo", "Cebolla", "Ají dulce", "Harina de trigo", "Salsa de la casa"],
    allergens: ["Gluten", "Huevo"],
    calories: 390,
    price: 9,
    offerPrice: null,
    offerLabel: null,
    featured: true,
    sortOrder: 2,
    likes: 162,
    etaMinutes: 10,
    badge: "Favorita del día",
    media: [
      {
        type: "image",
        src: botanaBrand.assets.empanadasPollo,
        alt: "Empanadas rellenas de pollo"
      },
      {
        type: "image",
        src: botanaBrand.assets.order,
        alt: "Orden Botana desde el celular"
      }
    ]
  },
  "Mango Mojito": {
    name: "Batida de Mango Botana",
    description:
      "Mango natural, hielo picado y un final cremoso para refrescar el pedido.",
    descriptionLong:
      "Batida fría de mango natural con base cremosa, hielo picado y un equilibrio suave de dulzor para acompañar platos salados o cerrar la visita.",
    ingredients: ["Mango natural", "Leche evaporada", "Hielo", "Azúcar", "Vainilla"],
    allergens: ["Lácteos"],
    calories: 250,
    price: 5.5,
    offerPrice: 4.99,
    offerLabel: "Combo almuerzo",
    featured: false,
    sortOrder: 3,
    likes: 98,
    etaMinutes: 4,
    badge: "Para refrescar",
    media: [
      {
        type: "image",
        src: botanaBrand.assets.delivery,
        alt: "Botana delivery"
      },
      {
        type: "image",
        src: botanaBrand.assets.phone,
        alt: "Pedido social Botana"
      }
    ]
  },
  "Mojito de Mango": {
    name: "Batida de Mango Botana",
    description:
      "Mango natural, hielo picado y un final cremoso para refrescar el pedido.",
    descriptionLong:
      "Batida fría de mango natural con base cremosa, hielo picado y un equilibrio suave de dulzor para acompañar platos salados o cerrar la visita.",
    ingredients: ["Mango natural", "Leche evaporada", "Hielo", "Azúcar", "Vainilla"],
    allergens: ["Lácteos"],
    calories: 250,
    price: 5.5,
    offerPrice: 4.99,
    offerLabel: "Combo almuerzo",
    featured: false,
    sortOrder: 3,
    likes: 98,
    etaMinutes: 4,
    badge: "Para refrescar",
    media: [
      {
        type: "image",
        src: botanaBrand.assets.delivery,
        alt: "Botana delivery"
      },
      {
        type: "image",
        src: botanaBrand.assets.phone,
        alt: "Pedido social Botana"
      }
    ]
  }
} as const;

export function getBotanaCategoryVisual(sourceName: string, fallbackIndex: number) {
  const direct = botanaCategoryVisuals.find(
    (category) => category.source.toLowerCase() === sourceName.toLowerCase()
  );

  return (
    direct ?? botanaCategoryVisuals[fallbackIndex] ?? {
      source: sourceName,
      name: sourceName,
      emoji: "•",
      badge: "Botana"
    }
  );
}

export function getBotanaItemVisual(sourceName: string) {
  return (
    botanaItemVisuals[sourceName] ?? {
      name: sourceName,
      description: "Contenido Botana",
      descriptionLong: "Contenido Botana",
      ingredients: [],
      allergens: [],
      calories: 0,
      price: 0,
      offerPrice: null,
      offerLabel: null,
      featured: false,
      sortOrder: 0,
      likes: 0,
      etaMinutes: 0,
      badge: "Botana",
      media: []
    }
  );
}
