import type { MenuCategory, MenuItem, Venue } from "./index";

type VenueSeed = Venue & {
  baseColor: string;
};

type SeedMenuItem = MenuItem & {
  categoryId: string;
  descriptionLong?: string;
  ingredients?: string[];
  allergens?: string[];
  calories?: number;
  offerPrice?: number | null;
  offerLabel?: string | null;
  featured?: boolean;
  sortOrder?: number;
};

const marYFuegoMedia = {
  ceviche: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=80",
  starters: "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=80",
  seafood: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=1200&q=80",
  steak: "https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=1200&q=80",
  pasta: "https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=1200&q=80",
  burger: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=80",
  chicken: "https://images.unsplash.com/photo-1518492104633-130d0cc84637?auto=format&fit=crop&w=1200&q=80",
  drink: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=1200&q=80",
  mojito: "https://images.unsplash.com/photo-1551024709-8f23befc6bc2?auto=format&fit=crop&w=1200&q=80",
  cocktail: "https://images.unsplash.com/photo-1514361892635-eae31d528ec0?auto=format&fit=crop&w=1200&q=80",
  dessert: "https://images.unsplash.com/photo-1464305795204-6f5bbfc7fb81?auto=format&fit=crop&w=1200&q=80",
  dessertAlt: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=1200&q=80",
  coffee: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1200&q=80"
} as const;

export const marYFuegoVenue: VenueSeed = {
  id: "venue_mar_y_fuego",
  name: "Mar y Fuego",
  kind: "restaurant",
  city: "Santo Domingo",
  baseColor: "#0f766e"
};

export const marYFuegoCategories: MenuCategory[] = [
  { id: "mf_starters", name: "Entradas", emoji: "🥗" },
  { id: "mf_mains", name: "Comida", emoji: "🍽️" },
  { id: "mf_beverages", name: "Bebidas", emoji: "🥤" },
  { id: "mf_cocktails", name: "Tragos", emoji: "🍸" },
  { id: "mf_desserts", name: "Postres", emoji: "🍰" }
];

export const marYFuegoMenuItems: SeedMenuItem[] = [
  {
    categoryId: "mf_starters",
    id: "mf_ceviche_camaron",
    name: "Ceviche de camarones",
    description: "Camarones frescos, lima, cilantro y vegetales crocantes con tostones al lado.",
    descriptionLong:
      "Ceviche frío preparado al momento con camarones marinados en lima, cebolla morada, pepino, tomate cherry y cilantro fresco. Se sirve con tostones finos y un toque de ají dulce para equilibrar la acidez.",
    ingredients: ["Camarones", "Lima", "Cebolla morada", "Pepino", "Tomate cherry", "Cilantro", "Ají dulce"],
    allergens: ["Mariscos"],
    calories: 280,
    price: 11.9,
    offerPrice: 10.9,
    offerLabel: "Entrada fresca",
    featured: true,
    sortOrder: 1,
    likes: 186,
    etaMinutes: 12,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.ceviche,
        alt: "Ceviche de camarones servido en bowl oscuro"
      },
      {
        type: "image",
        src: marYFuegoMedia.starters,
        alt: "Entrada fresca con cítricos y vegetales"
      }
    ]
  },
  {
    categoryId: "mf_starters",
    id: "mf_tostones_ropa_vieja",
    name: "Tostones con ropa vieja",
    description: "Plátano verde crujiente con carne desmechada, queso fresco y pico de gallo.",
    descriptionLong:
      "Tostones dobles cubiertos con ropa vieja lentamente guisada, queso fresco desmenuzado, crema agria ligera y pico de gallo casero. Plato de compartir con sabor profundo y textura crujiente.",
    ingredients: ["Plátano verde", "Carne de res", "Queso fresco", "Tomate", "Cebolla", "Cilantro"],
    allergens: ["Lácteos"],
    calories: 410,
    price: 9.8,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 2,
    likes: 143,
    etaMinutes: 16,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.starters,
        alt: "Tostones con carne y acompañamientos"
      },
      {
        type: "image",
        src: marYFuegoMedia.ceviche,
        alt: "Plato de entrada artesanal"
      }
    ]
  },
  {
    categoryId: "mf_starters",
    id: "mf_nachos_supremos",
    name: "Nachos supremos",
    description: "Queso fundido, jalapeños, guacamole, crema agria y pico de gallo.",
    descriptionLong:
      "Nachos de maíz con mezcla de quesos fundidos, frijoles negros, jalapeños, guacamole casero, crema agria y salsa pico de gallo. Ideal para compartir o abrir el apetito.",
    ingredients: ["Tortillas de maíz", "Queso cheddar", "Frijoles negros", "Guacamole", "Jalapeños", "Crema agria"],
    allergens: ["Lácteos"],
    calories: 520,
    price: 10.5,
    offerPrice: 8.99,
    offerLabel: "Para compartir",
    featured: false,
    sortOrder: 3,
    likes: 171,
    etaMinutes: 10,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.starters,
        alt: "Nachos con queso y guacamole"
      }
    ]
  },
  {
    categoryId: "mf_starters",
    id: "mf_croquetas_jamon_queso",
    name: "Croquetas de jamón y queso",
    description: "Crujientes por fuera, cremosas por dentro, con mayo de ajo.",
    descriptionLong:
      "Croquetas doradas rellenas de jamón ahumado y mezcla cremosa de quesos. Se sirven con alioli suave y limón fresco para un bocado corto y sabroso.",
    ingredients: ["Jamón ahumado", "Queso gouda", "Queso mozzarella", "Panko", "Mantequilla"],
    allergens: ["Gluten", "Lácteos"],
    calories: 360,
    price: 8.5,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 4,
    likes: 134,
    etaMinutes: 14,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.starters,
        alt: "Croquetas doradas"
      }
    ]
  },
  {
    categoryId: "mf_starters",
    id: "mf_burrata_tomate",
    name: "Burrata con tomate y albahaca",
    description: "Burrata cremosa con tomates asados, pesto y pan tostado.",
    descriptionLong:
      "Burrata fresca sobre tomates cherry asados, pesto de albahaca, aceite de oliva extra virgen y pan tostado con ajo. Ligera, elegante y visualmente muy apetecible.",
    ingredients: ["Burrata", "Tomate cherry", "Albahaca", "Aceite de oliva", "Pan artesanal"],
    allergens: ["Lácteos", "Gluten"],
    calories: 340,
    price: 12.4,
    offerPrice: null,
    offerLabel: null,
    featured: true,
    sortOrder: 5,
    likes: 119,
    etaMinutes: 11,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.starters,
        alt: "Burrata con tomate y pesto"
      }
    ]
  },
  {
    categoryId: "mf_mains",
    id: "mf_ribeye_parrilla",
    name: "Ribeye a la parrilla",
    description: "Corte jugoso, puré rústico y vegetales al grill.",
    descriptionLong:
      "Ribeye de 12 onzas sellado a la parrilla con mantequilla de ajo, acompañado de puré rústico de papa, espárragos y zanahorias glaseadas. Sabor profundo y cocción precisa.",
    ingredients: ["Ribeye", "Papa", "Espárragos", "Zanahoria", "Mantequilla de ajo"],
    allergens: ["Lácteos"],
    calories: 860,
    price: 24.9,
    offerPrice: 22.9,
    offerLabel: "Chef choice",
    featured: true,
    sortOrder: 1,
    likes: 212,
    etaMinutes: 24,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.steak,
        alt: "Ribeye con vegetales"
      },
      {
        type: "image",
        src: marYFuegoMedia.steak,
        alt: "Corte de res a la parrilla"
      }
    ]
  },
  {
    categoryId: "mf_mains",
    id: "mf_salmon_teriyaki",
    name: "Salmón teriyaki",
    description: "Salmón glaseado con arroz jazmín y brócoli al vapor.",
    descriptionLong:
      "Filete de salmón al horno con glaseado teriyaki, arroz jazmín, brócoli al vapor y ajonjolí tostado. Ligero, aromático y equilibrado.",
    ingredients: ["Salmón", "Salsa teriyaki", "Arroz jazmín", "Brócoli", "Ajonjolí"],
    allergens: ["Pescado", "Soya"],
    calories: 620,
    price: 19.5,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 2,
    likes: 164,
    etaMinutes: 22,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.seafood,
        alt: "Salmón con guarnición"
      },
      {
        type: "image",
        src: marYFuegoMedia.steak,
        alt: "Plato principal emplatado"
      }
    ]
  },
  {
    categoryId: "mf_mains",
    id: "mf_pasta_alfredo_pollo",
    name: "Pasta Alfredo con pollo",
    description: "Fettuccine cremoso con pollo a la plancha y parmesano.",
    descriptionLong:
      "Fettuccine en salsa Alfredo suave con pollo a la plancha, parmesano rallado, pimienta negra y perejil fresco. Una opción clásica, abundante y muy vendible.",
    ingredients: ["Fettuccine", "Pollo", "Crema", "Parmesano", "Mantequilla", "Perejil"],
    allergens: ["Gluten", "Lácteos"],
    calories: 740,
    price: 17.8,
    offerPrice: 16.5,
    offerLabel: "Favorito de almuerzo",
    featured: true,
    sortOrder: 3,
    likes: 188,
    etaMinutes: 18,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.pasta,
        alt: "Pasta Alfredo con pollo"
      }
    ]
  },
  {
    categoryId: "mf_mains",
    id: "mf_burger_doble_smash",
    name: "Burger doble smash",
    description: "Doble carne, queso cheddar, cebolla caramelizada y papas.",
    descriptionLong:
      "Hamburguesa doble smash con queso cheddar, cebolla caramelizada, pepinillos, salsa especial y papas fritas crujientes. Sabor potente y presentación premium.",
    ingredients: ["Carne de res", "Queso cheddar", "Pan brioche", "Cebolla caramelizada", "Pepinillos", "Salsa especial"],
    allergens: ["Gluten", "Lácteos", "Huevo"],
    calories: 920,
    price: 18.4,
    offerPrice: 16.9,
    offerLabel: "Más pedida",
    featured: false,
    sortOrder: 4,
    likes: 203,
    etaMinutes: 20,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.burger,
        alt: "Burger doble con papas"
      }
    ]
  },
  {
    categoryId: "mf_mains",
    id: "mf_pollo_asado",
    name: "Pollo asado con vegetales",
    description: "Pollo marinado con camote, maíz y vegetales al horno.",
    descriptionLong:
      "Pechuga y muslo de pollo asado con marinado cítrico, servido con camote rostizado, elote dulce y vegetales de temporada. Ligero pero completo.",
    ingredients: ["Pollo", "Camote", "Elote", "Calabacín", "Pimentón", "Limón"],
    allergens: [],
    calories: 580,
    price: 16.9,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 5,
    likes: 121,
    etaMinutes: 23,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.chicken,
        alt: "Pollo asado con vegetales"
      }
    ]
  },
  {
    categoryId: "mf_beverages",
    id: "mf_limonada_hierbabuena",
    name: "Limonada de hierbabuena",
    description: "Limonada fresca con menta y hielo triturado.",
    descriptionLong:
      "Limonada artesanal preparada con jugo de limón recién exprimido, hierbabuena macerada, hielo triturado y un balance de dulzor ligero. Refrescante y muy rentable.",
    ingredients: ["Limón", "Hierbabuena", "Agua", "Azúcar", "Hielo"],
    allergens: [],
    calories: 110,
    price: 4.2,
    offerPrice: 3.9,
    offerLabel: "Sin alcohol",
    featured: false,
    sortOrder: 1,
    likes: 97,
    etaMinutes: 3,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.drink,
        alt: "Limonada con hierbabuena"
      }
    ]
  },
  {
    categoryId: "mf_beverages",
    id: "mf_jugo_maracuya",
    name: "Jugo de maracuyá",
    description: "Pulpa de maracuyá con hielo y toque de azúcar.",
    descriptionLong:
      "Jugo natural con pulpa de maracuyá, agua fría y hielo. Puede servirse con o sin azúcar. Excelente para acompañar platos fuertes y balancear sabores intensos.",
    ingredients: ["Maracuyá", "Agua", "Hielo", "Azúcar"],
    allergens: [],
    calories: 95,
    price: 4,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 2,
    likes: 88,
    etaMinutes: 2,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.drink,
        alt: "Jugo natural de maracuyá"
      }
    ]
  },
  {
    categoryId: "mf_beverages",
    id: "mf_iced_tea_durazno",
    name: "Iced tea de durazno",
    description: "Té negro frío con durazno y rodajas de limón.",
    descriptionLong:
      "Té negro infusionado en frío con jarabe de durazno, limón fresco y hielo. Ligero, aromático y muy fácil de vender por su perfil refrescante.",
    ingredients: ["Té negro", "Durazno", "Limón", "Hielo"],
    allergens: [],
    calories: 80,
    price: 4.4,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 3,
    likes: 75,
    etaMinutes: 3,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.coffee,
        alt: "Bebida fría servida en vaso"
      }
    ]
  },
  {
    categoryId: "mf_beverages",
    id: "mf_agua_gas",
    name: "Agua con gas",
    description: "Agua mineral fría con limón.",
    descriptionLong:
      "Agua mineral con burbujas y rodaja de limón. Opción simple, limpia y útil para el flujo de servicio y maridaje.",
    ingredients: ["Agua mineral", "Limón"],
    allergens: [],
    calories: 0,
    price: 3.5,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 4,
    likes: 41,
    etaMinutes: 1,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.drink,
        alt: "Agua con gas y limón"
      }
    ]
  },
  {
    categoryId: "mf_beverages",
    id: "mf_cafe_frio",
    name: "Café frío con leche",
    description: "Café suave con leche, hielo y caramelo opcional.",
    descriptionLong:
      "Café frío con leche entera y hielo, terminado con un toque de vainilla o caramelo opcional. Buena bebida de media tarde o después de comer.",
    ingredients: ["Café", "Leche", "Hielo", "Vainilla"],
    allergens: ["Lácteos"],
    calories: 140,
    price: 4.8,
    offerPrice: 4.2,
    offerLabel: "Tarde fresca",
    featured: false,
    sortOrder: 5,
    likes: 92,
    etaMinutes: 4,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.coffee,
        alt: "Café frío con leche"
      }
    ]
  },
  {
    categoryId: "mf_cocktails",
    id: "mf_mojito_clasico",
    name: "Mojito clásico",
    description: "Ron blanco, hierbabuena, limón y soda.",
    descriptionLong:
      "Cóctel clásico con ron blanco, limón fresco, hierbabuena, azúcar y soda. Fresco, equilibrado y pensado para rotación alta en barra.",
    ingredients: ["Ron blanco", "Hierbabuena", "Limón", "Azúcar", "Soda"],
    allergens: [],
    calories: 210,
    price: 9.5,
    offerPrice: null,
    offerLabel: null,
    featured: true,
    sortOrder: 1,
    likes: 184,
    etaMinutes: 6,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.mojito,
        alt: "Mojito clásico con hierbabuena"
      },
      {
        type: "image",
        src: marYFuegoMedia.cocktail,
        alt: "Cóctel refrescante con hielo"
      }
    ]
  },
  {
    categoryId: "mf_cocktails",
    id: "mf_margarita_maracuya",
    name: "Margarita de maracuyá",
    description: "Tequila, triple sec y maracuyá servido en copa escarchada.",
    descriptionLong:
      "Margarita tropical con tequila, triple sec, maracuyá y limón. Se sirve en copa escarchada con sal o azúcar según preferencia.",
    ingredients: ["Tequila", "Triple sec", "Maracuyá", "Limón", "Sal"],
    allergens: [],
    calories: 230,
    price: 10.5,
    offerPrice: 9.5,
    offerLabel: "Happy hour",
    featured: false,
    sortOrder: 2,
    likes: 163,
    etaMinutes: 7,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.cocktail,
        alt: "Margarita tropical"
      }
    ]
  },
  {
    categoryId: "mf_cocktails",
    id: "mf_pina_colada",
    name: "Piña colada",
    description: "Ron, piña y coco con textura cremosa.",
    descriptionLong:
      "Cóctel cremoso con ron blanco, jugo de piña, crema de coco y hielo. Ideal para un menú tropical y para tickets con bebidas de alto margen.",
    ingredients: ["Ron blanco", "Piña", "Coco", "Hielo"],
    allergens: [],
    calories: 310,
    price: 10.9,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 3,
    likes: 142,
    etaMinutes: 6,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.cocktail,
        alt: "Piña colada servida en vaso alto"
      }
    ]
  },
  {
    categoryId: "mf_cocktails",
    id: "mf_old_fashioned",
    name: "Old fashioned",
    description: "Whisky, bitters y naranja.",
    descriptionLong:
      "Clásico de whisky con bitters, azúcar y cáscara de naranja. Perfil sobrio y elegante para clientes que buscan una coctelería más seria.",
    ingredients: ["Whisky", "Bitters", "Azúcar", "Naranja"],
    allergens: [],
    calories: 180,
    price: 11.8,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 4,
    likes: 111,
    etaMinutes: 5,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.cocktail,
        alt: "Old fashioned servido en vaso corto"
      }
    ]
  },
  {
    categoryId: "mf_cocktails",
    id: "mf_sangria_roja",
    name: "Sangría roja",
    description: "Vino tinto, fruta fresca y soda.",
    descriptionLong:
      "Sangría refrescante con vino tinto, frutas cítricas, un toque de brandy y soda. Buena para jarras, mesas largas y ticket promedio.",
    ingredients: ["Vino tinto", "Naranja", "Manzana", "Brandy", "Soda"],
    allergens: ["Sulfitos"],
    calories: 195,
    price: 9.9,
    offerPrice: 8.9,
    offerLabel: "Jarra social",
    featured: false,
    sortOrder: 5,
    likes: 129,
    etaMinutes: 6,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.cocktail,
        alt: "Sangría roja con fruta"
      }
    ]
  },
  {
    categoryId: "mf_desserts",
    id: "mf_cheesecake_frutos_rojos",
    name: "Cheesecake de frutos rojos",
    description: "Base crujiente, crema de queso y coulis de frutos rojos.",
    descriptionLong:
      "Cheesecake horneado con base de galleta, crema de queso suave y coulis de frutos rojos. Sirve como postre de cierre con excelente presentación.",
    ingredients: ["Queso crema", "Galleta", "Frutos rojos", "Mantequilla", "Azúcar"],
    allergens: ["Gluten", "Lácteos", "Huevo"],
    calories: 450,
    price: 7.8,
    offerPrice: 6.9,
    offerLabel: "Postre estrella",
    featured: true,
    sortOrder: 1,
    likes: 194,
    etaMinutes: 8,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.dessert,
        alt: "Cheesecake con frutos rojos"
      },
      {
        type: "image",
        src: marYFuegoMedia.dessertAlt,
        alt: "Postre cremoso servido en plato blanco"
      }
    ]
  },
  {
    categoryId: "mf_desserts",
    id: "mf_flan_coco",
    name: "Flan de coco",
    description: "Flan casero con caramelo y coco tostado.",
    descriptionLong:
      "Flan suave preparado con leche de coco y caramelo ámbar, terminado con coco tostado. Tradicional, rentable y fácil de servir.",
    ingredients: ["Leche", "Coco", "Huevo", "Azúcar", "Vainilla"],
    allergens: ["Lácteos", "Huevo"],
    calories: 320,
    price: 6.2,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 2,
    likes: 131,
    etaMinutes: 7,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.dessertAlt,
        alt: "Flan de coco con caramelo"
      }
    ]
  },
  {
    categoryId: "mf_desserts",
    id: "mf_brownie_helado",
    name: "Brownie con helado",
    description: "Brownie tibio, helado de vainilla y sirope de chocolate.",
    descriptionLong:
      "Brownie húmedo con centro suave, servido caliente con helado de vainilla, chocolate fundido y nuez picada. Contraste clásico que vende solo.",
    ingredients: ["Chocolate", "Harina", "Mantequilla", "Helado de vainilla", "Nuez"],
    allergens: ["Gluten", "Lácteos", "Huevo", "Frutos secos"],
    calories: 540,
    price: 7.5,
    offerPrice: null,
    offerLabel: null,
    featured: false,
    sortOrder: 3,
    likes: 177,
    etaMinutes: 9,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.dessert,
        alt: "Brownie con helado"
      }
    ]
  },
  {
    categoryId: "mf_desserts",
    id: "mf_tres_leches",
    name: "Tres leches",
    description: "Bizcocho húmedo con crema batida y canela.",
    descriptionLong:
      "Pastel tres leches esponjoso, bañado en mezcla de tres lácteos y coronado con crema batida. Clásico, rápido de montar y de alta rotación.",
    ingredients: ["Bizcocho", "Leche evaporada", "Leche condensada", "Crema", "Canela"],
    allergens: ["Gluten", "Lácteos", "Huevo"],
    calories: 470,
    price: 6.8,
    offerPrice: 5.9,
    offerLabel: "Tradicional",
    featured: false,
    sortOrder: 4,
    likes: 162,
    etaMinutes: 8,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.dessertAlt,
        alt: "Pastel tres leches"
      }
    ]
  },
  {
    categoryId: "mf_desserts",
    id: "mf_creme_brulee",
    name: "Crème brûlée",
    description: "Crema de vainilla con costra caramelizada.",
    descriptionLong:
      "Crema francesa de vainilla con azúcar caramelizada al momento, servida en ramekin. Postre elegante para cerrar la experiencia con sensación premium.",
    ingredients: ["Crema", "Yema de huevo", "Azúcar", "Vainilla"],
    allergens: ["Lácteos", "Huevo"],
    calories: 390,
    price: 8.4,
    offerPrice: null,
    offerLabel: null,
    featured: true,
    sortOrder: 5,
    likes: 149,
    etaMinutes: 10,
    media: [
      {
        type: "image",
        src: marYFuegoMedia.dessert,
        alt: "Crème brûlée caramelizada"
      }
    ]
  }
];
