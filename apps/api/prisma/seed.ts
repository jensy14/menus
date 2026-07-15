import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type VenueKind } from "../src/generated/prisma/client";
import { demoCategories, demoMenuItems } from "@menus/shared/prototype";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://menus:menus@localhost:5432/menus?schema=public";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString })
});

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "demo-group" },
    update: {},
    create: {
      name: "Demo Group",
      slug: "demo-group"
    }
  });

  const restaurant = await prisma.venue.upsert({
    where: { id: "venue_sunset_kitchen" },
    update: {},
    create: {
      id: "venue_sunset_kitchen",
      tenantId: tenant.id,
      kind: "restaurant" satisfies VenueKind,
      name: "Restaurante Demo",
      city: "Santo Domingo"
    }
  });

  const foodpark = await prisma.venue.upsert({
    where: { id: "venue_sunset_foodpark" },
    update: {},
    create: {
      id: "venue_sunset_foodpark",
      tenantId: tenant.id,
      kind: "foodpark" satisfies VenueKind,
      name: "Demo Food Park",
      city: "Santo Domingo"
    }
  });

  const members = [
    {
      venueId: null,
      name: "Super Admin",
      email: "admin@menus.local",
      role: "super_admin" as const
    },
    {
      venueId: restaurant.id,
      name: "Admin Demo",
      email: "owner@menus.local",
      role: "owner" as const
    },
    {
      venueId: restaurant.id,
      name: "Cocina Central",
      email: "kitchen@menus.local",
      role: "kitchen" as const
    },
    {
      venueId: foodpark.id,
      name: "Gerencia Food Park",
      email: "foodpark@menus.local",
      role: "manager" as const
    }
  ];

  for (const member of members) {
    const existing = await prisma.adminMember.findFirst({
      where: {
        venueId: member.venueId,
        email: member.email
      }
    });

    if (existing) {
      await prisma.adminMember.update({
        where: { id: existing.id },
        data: {
          name: member.name,
          role: member.role,
          active: true
        }
      });
      continue;
    }

    await prisma.adminMember.create({
      data: member
    });
  }

  const terrace = await prisma.area.upsert({
    where: {
      id: "area_terrace"
    },
    update: {},
    create: {
      id: "area_terrace",
      venueId: restaurant.id,
      name: "Terraza",
      order: 1
    }
  });

  const bar = await prisma.area.upsert({
    where: {
      id: "area_bar"
    },
    update: {},
    create: {
      id: "area_bar",
      venueId: restaurant.id,
      name: "Bar",
      order: 2
    }
  });

  const table12 = await prisma.table.upsert({
    where: { code: "qr-sunset-12" },
    update: {},
    create: {
      venueId: restaurant.id,
      areaId: terrace.id,
      code: "qr-sunset-12",
      label: "Mesa 12"
    }
  });

  const table13 = await prisma.table.upsert({
    where: { code: "qr-sunset-13" },
    update: {},
    create: {
      venueId: restaurant.id,
      areaId: bar.id,
      code: "qr-sunset-13",
      label: "Mesa 13"
    }
  });

  await prisma.qRCode.upsert({
    where: { tableId: table12.id },
    update: {
      value: table12.code
    },
    create: {
      tableId: table12.id,
      value: table12.code
    }
  });

  await prisma.qRCode.upsert({
    where: { tableId: table13.id },
    update: {
      value: table13.code
    },
    create: {
      tableId: table13.id,
      value: table13.code
    }
  });

  const categoryIds: Record<string, string> = {};
  for (const [index, category] of demoCategories.entries()) {
    const created = await prisma.menuCategory.upsert({
      where: {
        venueId_name: {
          venueId: restaurant.id,
          name: category.name
        }
      },
      update: {
        emoji: category.emoji,
        active: true
      },
      create: {
        venueId: restaurant.id,
        name: category.name,
        emoji: category.emoji,
        order: index
      }
    });

    categoryIds[category.id] = created.id;
  }

  const itemIds: Record<string, string> = {};
  for (const item of demoMenuItems) {
    const category =
      item.id === "item_demo_01"
        ? categoryIds.cat_entradas
        : item.id === "item_demo_02"
          ? categoryIds.cat_principales
          : categoryIds.cat_bebidas;

    const created = await prisma.menuItem.upsert({
      where: {
        venueId_name: {
          venueId: restaurant.id,
          name: item.name
        }
      },
      update: {
        description: item.description,
        price: item.price,
        etaMinutes: item.etaMinutes,
        active: true
      },
      create: {
        venueId: restaurant.id,
        categoryId: category,
        name: item.name,
        description: item.description,
        price: item.price,
        etaMinutes: item.etaMinutes
      }
    });

    itemIds[item.id] = created.id;

    await prisma.menuItemMedia.deleteMany({
      where: {
        menuItemId: created.id
      }
    });

    await prisma.menuItemMedia.createMany({
      data: item.media.map((media, index) => ({
        menuItemId: created.id,
        type: media.type,
        src: media.src,
        alt: media.alt,
        order: index
      }))
    });

    await prisma.menuItemAllergen.deleteMany({
      where: {
        menuItemId: created.id
      }
    });

    if (item.id === "item_demo_02") {
      await prisma.menuItemAllergen.createMany({
        data: [
          {
            menuItemId: created.id,
            label: "Gluten"
          },
          {
            menuItemId: created.id,
            label: "Lactosa"
          }
        ]
      });
    }
  }

  const session =
    (await prisma.guestSession.findFirst({
      where: {
        tableId: table12.id,
        endedAt: null,
        status: "ACTIVE"
      },
      orderBy: {
        startedAt: "desc"
      }
    })) ??
    (await prisma.guestSession.create({
      data: {
        tableId: table12.id,
        status: "ACTIVE",
        lastActivityAt: new Date()
      }
    }));

  const participant =
    (await prisma.guestParticipant.findUnique({
      where: {
        token: "demo-participant-token"
      }
    })) ??
    (await prisma.guestParticipant.create({
      data: {
        sessionId: session.id,
        token: "demo-participant-token",
        name: "Comensal Demo",
        status: "ACTIVE"
      }
    }));

  const cart = await prisma.cart.upsert({
    where: {
      participantId: participant.id
    },
    update: {
      status: "submitted"
    },
    create: {
      participantId: participant.id,
      status: "submitted"
    }
  });

  await prisma.cartItem.deleteMany({
    where: {
      cartId: cart.id
    }
  });

  await prisma.cartItem.createMany({
    data: [
      {
        cartId: cart.id,
        menuItemId: itemIds.item_demo_01,
        quantity: 2,
        unitPrice: 8.5
      },
      {
        cartId: cart.id,
        menuItemId: itemIds.item_demo_03,
        quantity: 1,
        unitPrice: 4.5
      }
    ]
  });

  const order =
    (await prisma.order.findFirst({
      where: {
        sessionId: session.id,
        participantId: participant.id,
        notes: "Mesa lista para pedir."
      }
    })) ??
    (await prisma.order.create({
      data: {
        sessionId: session.id,
        participantId: participant.id,
        tableId: table12.id,
        venueId: restaurant.id,
        status: "submitted",
        notes: "Mesa lista para pedir."
      }
    }));

  await prisma.orderItem.deleteMany({
    where: {
      orderId: order.id
    }
  });

  await prisma.orderItem.createMany({
    data: [
      {
        orderId: order.id,
        menuItemId: itemIds.item_demo_01,
        quantity: 2,
        unitPrice: 8.5,
        titleSnapshot: "Plato de prueba 1"
      },
      {
        orderId: order.id,
        menuItemId: itemIds.item_demo_03,
        quantity: 1,
        unitPrice: 4.5,
        titleSnapshot: "Bebida demo"
      }
    ]
  });

  const existingRequest = await prisma.waiterRequest.findFirst({
    where: {
      sessionId: session.id,
      participantId: participant.id,
      type: "call_waiter"
    }
  });

  if (!existingRequest) {
    await prisma.waiterRequest.create({
      data: {
        sessionId: session.id,
        participantId: participant.id,
        tableId: table12.id,
        type: "call_waiter"
      }
    });
  }

  await prisma.itemLike.deleteMany({
    where: {
      participantId: participant.id
    }
  });

  await prisma.itemLike.create({
    data: {
      sessionId: session.id,
      participantId: participant.id,
      menuItemId: itemIds.item_demo_01
    }
  });

  await prisma.itemLike.create({
    data: {
      sessionId: session.id,
      participantId: participant.id,
      menuItemId: itemIds.item_demo_03
    }
  });

  void foodpark;
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
