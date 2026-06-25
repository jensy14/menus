import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type VenueKind } from "../src/generated/prisma/client";
import { demoCategories, demoMenuItems } from "@menus/shared/prototype";
import { botanaBrand } from "@menus/shared";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://menus:menus@localhost:5432/menus?schema=public";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString })
});

async function main() {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "botana-group" },
    update: {},
    create: {
      name: "Botana Group",
      slug: "botana-group"
    }
  });

  const restaurant = await prisma.venue.upsert({
    where: { id: "venue_sunset_kitchen" },
    update: {
      baseColor: botanaBrand.colors.red
    },
    create: {
      id: "venue_sunset_kitchen",
      tenantId: tenant.id,
      kind: "restaurant" satisfies VenueKind,
      name: botanaBrand.venueName,
      city: botanaBrand.city,
      baseColor: botanaBrand.colors.red
    }
  });

  const foodpark = await prisma.venue.upsert({
    where: { id: "venue_sunset_foodpark" },
    update: {
      baseColor: botanaBrand.colors.red
    },
    create: {
      id: "venue_sunset_foodpark",
      tenantId: tenant.id,
      kind: "foodpark" satisfies VenueKind,
      name: "Botana Food Park",
      city: botanaBrand.city,
      baseColor: botanaBrand.colors.red
    }
  });

  const members = [
    {
      venueId: null,
      name: "Super Admin Botana",
      email: "admin@botana.local",
      role: "super_admin" as const,
      passwordHash: "menus-admin-salt-1:ab4830b1e05781f3639f90bcc4c59f964da3beb68e2c5cf4c3d8c441dd468e537de19c7cc0cd9f135e53cef6952b29230b0f97ea52ccf95fd40a8171b833330c"
    },
    {
      venueId: restaurant.id,
      name: "Dueño Botana",
      email: "owner@botana.local",
      role: "owner" as const,
      passwordHash: "menus-admin-salt-2:7ba6bd20e12d8c16a7e4456e3a0e19f50cc0d157f9cd49fc94c8ceef4258a3bb35bdefb20db9ef69e5b6b0f1fbc0409a1345fcee498528a0be871c47d9ddd37d"
    },
    {
      venueId: restaurant.id,
      name: "Cocina Central",
      email: "kitchen@botana.local",
      role: "kitchen" as const
    },
    {
      venueId: foodpark.id,
      name: "Gerencia Food Park",
      email: "foodpark@botana.local",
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
          active: true,
          passwordHash: member.passwordHash ?? existing.passwordHash ?? null
        }
      });
      continue;
    }

    await prisma.adminMember.create({
      data: member
    });
  }

  const subscriptionPlan = "starter";
  const subscription = await prisma.subscription.findFirst({
    where: {
      tenantId: tenant.id,
      plan: subscriptionPlan
    }
  });

  if (subscription) {
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: "active",
        startsAt: new Date(),
        endsAt: null
      }
    });
  } else {
    await prisma.subscription.create({
      data: {
        tenantId: tenant.id,
        plan: subscriptionPlan,
        status: "active",
        startsAt: new Date()
      }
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
      item.id === "item_queso_fundido"
        ? categoryIds.cat_classics
        : item.id === "item_pollo_criollo"
          ? categoryIds.cat_filled
          : categoryIds.cat_drinks;

    const created = await prisma.menuItem.upsert({
      where: {
        venueId_name: {
          venueId: restaurant.id,
          name: item.name
        }
      },
      update: {
        description: item.description,
        descriptionLong: item.descriptionLong,
        ingredients: item.ingredients,
        allergens: item.allergens,
        calories: item.calories,
        price: item.price,
        offerPrice: item.offerPrice,
        offerLabel: item.offerLabel,
        featured: item.featured,
        sortOrder: item.sortOrder,
        etaMinutes: item.etaMinutes,
        active: true
      },
      create: {
        venueId: restaurant.id,
        categoryId: category,
        name: item.name,
        description: item.description,
        descriptionLong: item.descriptionLong,
        ingredients: item.ingredients,
        allergens: item.allergens,
        calories: item.calories,
        price: item.price,
        offerPrice: item.offerPrice,
        offerLabel: item.offerLabel,
        featured: item.featured,
        sortOrder: item.sortOrder,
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
  }

  const session =
    (await prisma.guestSession.findFirst({
      where: {
        tableId: table12.id,
        endedAt: null
      },
      orderBy: {
        startedAt: "desc"
      }
    })) ??
    (await prisma.guestSession.create({
      data: {
        tableId: table12.id
      }
    }));

  const cart = await prisma.cart.upsert({
    where: {
      sessionId: session.id
    },
    update: {
      status: "submitted"
    },
    create: {
      sessionId: session.id,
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
        menuItemId: itemIds.item_queso_fundido,
        quantity: 2,
        unitPrice: 8.5
      },
      {
        cartId: cart.id,
        menuItemId: itemIds.item_batida_mango,
        quantity: 1,
        unitPrice: 5.5
      }
    ]
  });

  const order =
    (await prisma.order.findFirst({
      where: {
        sessionId: session.id,
        notes: "Mesa lista para pedir."
      }
    })) ??
    (await prisma.order.create({
      data: {
        sessionId: session.id,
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
        menuItemId: itemIds.item_queso_fundido,
        quantity: 2,
        unitPrice: 8.5,
        titleSnapshot: "Empanada de Queso Fundido"
      },
      {
        orderId: order.id,
        menuItemId: itemIds.item_batida_mango,
        quantity: 1,
        unitPrice: 5.5,
        titleSnapshot: "Batida de Mango Botana"
      }
    ]
  });

  const existingRequest = await prisma.waiterRequest.findFirst({
    where: {
      sessionId: session.id,
      type: "call_waiter"
    }
  });

  if (!existingRequest) {
    await prisma.waiterRequest.create({
      data: {
        sessionId: session.id,
        tableId: table12.id,
        type: "call_waiter"
      }
    });
  }

  await prisma.itemLike.deleteMany({
    where: {
      sessionId: session.id,
      menuItemId: {
        in: [itemIds.item_queso_fundido, itemIds.item_batida_mango]
      }
    }
  });

  await prisma.itemLike.createMany({
    data: [
      {
        sessionId: session.id,
        menuItemId: itemIds.item_queso_fundido
      },
      {
        sessionId: session.id,
        menuItemId: itemIds.item_batida_mango
      }
    ]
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
