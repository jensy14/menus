import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { prisma } from "../lib/prisma.js";
import { toMoney, toNumber } from "../lib/serialize.js";
import { SessionService } from "../services/session.js";


const mediaBaseUrl = (process.env.BACKEND_PUBLIC_URL ?? process.env.BACKEND_API_URL ?? "http://localhost:4000").replace(
  /\/+$/,
  ""
);

function serializeMedia(media: Array<{ type: string; src: string; alt: string | null }>) {
  return media.map((entry) => ({
    type: entry.type,
    src: /^(https?:|data:|blob:)/.test(entry.src)
      ? entry.src
      : entry.src.startsWith("/uploads/")
        ? `${mediaBaseUrl}${entry.src}`
        : entry.src,
    alt: entry.alt ?? ""
  }));
}

function normalizeOptionalText(value: unknown) {
  if (value == null) {
    return null;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function serializeCartItems(
  items: Array<{
    id: string;
    menuItemId: string;
    quantity: number;
    unitPrice: number | { toNumber: () => number; toString: () => string } | null | undefined;
    notes: string | null;
    menuItem: { name: string; etaMinutes: number };
  }>
) {
  return items.map((item) => ({
    id: item.id,
    menuItemId: item.menuItemId,
    name: item.menuItem.name,
    quantity: item.quantity,
    unitPrice: toMoney(item.unitPrice),
    etaMinutes: item.menuItem.etaMinutes,
    notes: item.notes
  }));
}

async function loadCartPayload(cartId: string) {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      items: {
        include: {
          menuItem: true
        }
      }
    }
  });

  if (!cart) {
    return null;
  }

  return {
    cartId: cart.id,
    status: cart.status,
    items: serializeCartItems(cart.items)
  };
}

function getCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const pair = cookieHeader.split(";").find((item) => item.trim().startsWith(`${name}=`));
  if (!pair) return null;
  return pair.split("=")[1]?.trim() ?? null;
}

async function requireParticipant(request: FastifyRequest, reply: FastifyReply, sessionId: string) {
  const token = getCookie(request.headers.cookie, "participant_token");
  if (!token) {
    reply.code(401).send({ success: false, error: "Missing participant token" });
    return null;
  }
  const participant = await SessionService.getParticipantByToken(sessionId, token);
  if (!participant) {
    reply.code(401).send({ success: false, error: "Invalid or expired participant session" });
    return null;
  }
  return participant;
}

export async function registerPublicRoutes(app: FastifyInstance) {
  app.get("/v1/public/qr/:code", async (request, reply) => {
    const { code } = request.params as { code: string };
    const qrCode = await prisma.qRCode.findUnique({
      where: { value: code },
      include: {
        table: {
          include: {
            area: true,
            venue: true
          }
        }
      }
    });

    if (!qrCode) {
      return reply.code(404).send({
        success: false,
        error: "QR code not found"
      });
    }

    const table = qrCode.table;
    const activeSession = await SessionService.getActiveSessionByTable(table.id);

    let hasBillRequestedAndAttended = false;
    if (activeSession) {
      const billRequest = await prisma.waiterRequest.findFirst({
        where: {
          sessionId: activeSession.id,
          type: "request_bill",
          status: "closed"
        }
      });
      hasBillRequestedAndAttended = !!billRequest;
    }

    return {
      success: true,
      data: {
        code: qrCode.value,
        venue: {
          id: table.venue.id,
          name: table.venue.name,
          kind: table.venue.kind,
          city: table.venue.city,
          baseColor: table.venue.baseColor,
          parentId: table.venue.parentId
        },
        table: {
          id: table.id,
          label: table.label,
          code: table.code,
          area: table.area?.name ?? null
        },
        hasActiveSession: activeSession ? !hasBillRequestedAndAttended : false,
        activeSessionId: hasBillRequestedAndAttended ? null : (activeSession?.id ?? null)
      }
    };
  });

  app.get("/v1/public/sessions/:sessionId", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const table = participant.session.table;
    return {
      success: true,
      data: {
        sessionId: participant.sessionId,
        participantId: participant.id,
        name: participant.name,
        venue: {
          id: table.venue.id,
          name: table.venue.name,
          kind: table.venue.kind,
          city: table.venue.city,
          baseColor: table.venue.baseColor,
          parentId: table.venue.parentId
        },
        table: {
          id: table.id,
          label: table.label,
          code: table.code,
          area: table.area?.name ?? null
        }
      }
    };
  });

  app.get("/v1/public/venues", async (request, reply) => {
    const parentId = typeof (request.query as { parentId?: string }).parentId === "string"
      ? (request.query as { parentId?: string }).parentId?.trim() || null
      : null;

    const parentVenue = parentId
      ? await prisma.venue.findUnique({
          where: { id: parentId },
          select: {
            id: true,
            name: true
          }
        })
      : null;

    if (parentId && !parentVenue) {
      return reply.code(404).send({
        success: false,
        error: "Parent venue not found"
      });
    }

    const venues = await prisma.venue.findMany({
      where: parentId ? { kind: "restaurant", parentId } : { kind: "restaurant" },
      orderBy: [{ name: "asc" }],
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        },
        tables: {
          where: {
            active: true
          },
          orderBy: [{ createdAt: "asc" }],
          take: 1,
          select: {
            code: true
          }
        }
      }
    });

    return {
      success: true,
      data: {
        scope: {
          parentId,
          parentName: parentVenue?.name ?? null,
          title: parentVenue ? `Restaurantes de ${parentVenue.name}` : "Restaurantes de la plataforma",
          subtitle: parentVenue
            ? "Estos son los restaurantes disponibles dentro de este food park."
            : "Explora los restaurantes activos de la plataforma."
        },
        venues: venues.map((venue) => ({
          id: venue.id,
          name: venue.name,
          kind: venue.kind,
          city: venue.city,
          baseColor: venue.baseColor,
          parentId: venue.parentId,
          parentName: venue.parent?.name ?? null,
          menuCode: venue.tables[0]?.code ?? null
        }))
      }
    };
  });

  app.get("/v1/public/venues/:venueId/menu", async (request, reply) => {
    const { venueId } = request.params as { venueId: string };
    const sort = ((request.query as { sort?: string }).sort ?? "latest").toLowerCase();
    const venue = await prisma.venue.findUnique({
      where: { id: venueId },
      select: {
        id: true,
        name: true,
        baseColor: true
      }
    });

    if (!venue) {
      return reply.code(404).send({
        success: false,
        error: "Venue not found"
      });
    }

    const categories = await prisma.menuCategory.findMany({
      where: {
        venueId,
        active: true
      },
      orderBy: [
        { order: "asc" },
        { createdAt: "asc" }
      ]
    });

    const items = await prisma.menuItem.findMany({
      where: {
        venueId,
        active: true
      },
      include: {
        media: {
          orderBy: { order: "asc" }
        },
        _count: {
          select: {
            likes: true,
            orderItems: true
          }
        }
      }
    });

    const sortedItems = [...items].sort((left, right) => {
      if (sort === "popular" || sort === "favorites") {
        return right._count.likes - left._count.likes;
      }

      return right.createdAt.getTime() - left.createdAt.getTime();
    });

    return {
      success: true,
      data: {
        venueId,
        sort,
        venue: {
          id: venue?.id ?? venueId,
          name: venue?.name ?? "",
          baseColor: venue?.baseColor ?? null
        },
        categories: categories.map((category) => ({
          id: category.id,
          name: category.name,
          emoji: category.emoji ?? "",
          order: category.order
        })),
        items: sortedItems.map((item) => ({
          id: item.id,
          categoryId: item.categoryId,
          name: item.name,
          description: item.description,
          descriptionLong: item.descriptionLong,
          ingredients: (item.ingredients ?? []) as string[],
          allergens: (item.allergens ?? []) as string[],
          calories: item.calories,
          price: toMoney(item.price),
          offerPrice: item.offerPrice ? toMoney(item.offerPrice) : null,
          offerLabel: item.offerLabel,
          featured: item.featured,
          sortOrder: item.sortOrder,
          etaMinutes: item.etaMinutes,
          likes: item._count.likes,
          ordersCount: item._count.orderItems,
          media: serializeMedia(item.media)
        }))
      }
    };
  });

  app.post("/v1/public/sessions", async (request, reply) => {
    const body = request.body as { code?: string; name?: string };
    if (!body?.code) {
      return reply.code(400).send({
        success: false,
        error: "code is required"
      });
    }
    if (!body?.name || !body.name.trim()) {
      return reply.code(400).send({
        success: false,
        error: "name is required"
      });
    }
    if (body.name.trim().length > 50) {
      return reply.code(400).send({
        success: false,
        error: "name must be 50 characters or less"
      });
    }

    const qrCode = await prisma.qRCode.findUnique({
      where: { value: body.code },
      include: {
        table: true
      }
    });

    if (!qrCode) {
      return reply.code(404).send({
        success: false,
        error: "QR code not found"
      });
    }

    // Check and automatically close old session if the bill request has been attended/closed
    const activeSession = await SessionService.getActiveSessionByTable(qrCode.tableId);
    if (activeSession) {
      const billRequest = await prisma.waiterRequest.findFirst({
        where: {
          sessionId: activeSession.id,
          type: "request_bill",
          status: "closed"
        }
      });
      if (billRequest) {
        await SessionService.closeSession(activeSession.id);
      }
    }

    // 1. Obtener o crear sesión activa (contrato consistente con participants[])
    const session = await SessionService.createSession(qrCode.tableId);

    // 2. Unir participante a la sesión (valida ACTIVE, actualiza lastActivityAt)
    let participant;
    try {
      participant = await SessionService.joinSession(session.id, body.name);
    } catch (err) {
      if (err instanceof Error && err.message === "SESSION_NOT_ACTIVE") {
        return reply.code(409).send({
          success: false,
          error: "La sesión de esta mesa ya no está activa. Solicita al mesero que la reinicie."
        });
      }
      throw err;
    }

    // 3. Establecer cookie HttpOnly
    // Max-Age=28800 (8 horas = jornada máxima de restaurante).
    // La validez real la determina el estado de la sesión y el participante en backend,
    // no la duración de la cookie.
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    reply.header(
      "Set-Cookie",
      `participant_token=${participant.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800${secure}`
    );

    return {
      success: true,
      data: {
        sessionId: session.id,
        participantId: participant.id,
        name: participant.name,
        code: qrCode.value
      }
    };
  });

  app.get("/v1/public/carts/:sessionId", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const cart = await prisma.cart.findUnique({
      where: { participantId: participant.id },
      include: {
        items: {
          include: {
            menuItem: true
          }
        }
      }
    });

    return {
      success: true,
      data: {
        cartId: cart?.id ?? null,
        status: cart?.status ?? "open",
        items: cart ? serializeCartItems(cart.items) : []
      }
    };
  });

  app.post("/v1/public/carts/:sessionId/items", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const body = request.body as { menuItemId?: string; quantity?: number; notes?: string };

    if (!body?.menuItemId || !body?.quantity || body.quantity < 1) {
      return reply.code(400).send({
        success: false,
        error: "menuItemId and quantity are required"
      });
    }

    if (typeof body.notes === "string" && body.notes.length > 500) {
      return reply.code(400).send({
        success: false,
        error: "notes must be 500 characters or less"
      });
    }

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: body.menuItemId }
    });

    if (!menuItem) {
      return reply.code(404).send({
        success: false,
        error: "Menu item not found"
      });
    }

    // Validación multi-tenant: el item debe pertenecer al venue de la mesa
    if (menuItem.venueId !== participant.session.table.venueId) {
      return reply.code(403).send({
        success: false,
        error: "This item does not belong to this restaurant"
      });
    }

    // Transacción para evitar duplicados concurrentes del mismo producto
    const cart = await prisma.$transaction(async (tx) => {
      const currentCart = await tx.cart.upsert({
        where: { participantId: participant.id },
        create: { participantId: participant.id, status: "open" },
        update: { status: "open" }
      });

      const existingItem = await tx.cartItem.findFirst({
        where: {
          cartId: currentCart.id,
          menuItemId: menuItem.id
        }
      });

      if (existingItem) {
        await tx.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: existingItem.quantity + body.quantity!,
            unitPrice: menuItem.price,
            notes: body.notes === undefined ? existingItem.notes : normalizeOptionalText(body.notes)
          }
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: currentCart.id,
            menuItemId: menuItem.id,
            quantity: body.quantity!,
            unitPrice: menuItem.price,
            notes: normalizeOptionalText(body.notes) ?? null
          }
        });
      }

      return currentCart;
    });

    const fullCart = await loadCartPayload(cart.id);

    // Actividad secundaria: no requiere transaccionalidad con la operación del carrito
    SessionService.touchActivity(sessionId).catch(() => {});

    return {
      success: true,
      data: fullCart ?? {
        cartId: cart.id,
        status: cart.status,
        items: []
      }
    };
  });

  app.patch("/v1/public/carts/:sessionId/items/:cartItemId", async (request, reply) => {
    const { sessionId, cartItemId } = request.params as { sessionId: string; cartItemId: string };
    const body = request.body as { quantity?: number; notes?: string | null };

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id: cartItemId,
        cart: {
          participantId: participant.id
        }
      },
      include: {
        cart: true
      }
    });

    if (!cartItem) {
      return reply.code(404).send({
        success: false,
        error: "Cart item not found"
      });
    }

    if (body.quantity !== undefined && body.quantity <= 0) {
      await prisma.cartItem.delete({
        where: { id: cartItem.id }
      });

      // Actividad secundaria
      SessionService.touchActivity(sessionId).catch(() => {});

      const fullCartAfterDelete = await loadCartPayload(cartItem.cartId);
      return {
        success: true,
        data: fullCartAfterDelete ?? {
          cartId: cartItem.cartId,
          status: cartItem.cart.status,
          items: []
        }
      };
    }

    const updated = await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: {
        quantity: body.quantity === undefined ? cartItem.quantity : body.quantity,
        notes: body.notes === undefined ? cartItem.notes : normalizeOptionalText(body.notes)
      }
    });

    const fullCartAfterUpdate = await loadCartPayload(updated.cartId);

    // Actividad secundaria
    SessionService.touchActivity(sessionId).catch(() => {});

    return {
      success: true,
      data: fullCartAfterUpdate ?? {
        cartId: updated.cartId,
        status: cartItem.cart.status,
        items: []
      }
    };
  });

  app.delete("/v1/public/carts/:sessionId/items/:cartItemId", async (request, reply) => {
    const { sessionId, cartItemId } = request.params as { sessionId: string; cartItemId: string };

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const cartItem = await prisma.cartItem.findFirst({
      where: {
        id: cartItemId,
        cart: {
          participantId: participant.id
        }
      }
    });

    if (!cartItem) {
      return reply.code(404).send({
        success: false,
        error: "Cart item not found"
      });
    }

    await prisma.cartItem.delete({
      where: { id: cartItem.id }
    });

    // Actividad secundaria
    SessionService.touchActivity(sessionId).catch(() => {});

    const fullCart = await loadCartPayload(cartItem.cartId);
    return {
      success: true,
      data: fullCart ?? {
        cartId: cartItem.cartId,
        status: "open",
        items: []
      }
    };
  });

  app.get("/v1/public/sessions/:sessionId/orders", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };

    const participant = await requireParticipant(request, reply, sessionId);
    if (!participant) return;

    const orders = await prisma.order.findMany({
      where: {
        sessionId,
        status: {
          in: ["submitted", "accepted", "in_kitchen", "served"]
        }
      },
      include: {
        items: true,
        participant: true
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    return {
      success: true,
      data: orders.map((order) => ({
        id: order.id,
        status: order.status,
        createdAt: order.createdAt.toISOString(),
        notes: order.notes,
        participantName: order.participant.name,
        items: order.items.map((item) => ({
          title: item.titleSnapshot,
          quantity: item.quantity,
          unitPrice: toMoney(item.unitPrice)
        }))
      }))
    };
  });

  app.post("/v1/public/orders", async (request, reply) => {
    const body = request.body as { sessionId?: string; notes?: string };
    if (!body?.sessionId) {
      return reply.code(400).send({
        success: false,
        error: "sessionId is required"
      });
    }

    if (typeof body.notes === "string" && body.notes.length > 1000) {
      return reply.code(400).send({
        success: false,
        error: "notes must be 1000 characters or less"
      });
    }

    const participant = await requireParticipant(request, reply, body.sessionId);
    if (!participant) return;

    const session = participant.session;

    try {
      const order = await prisma.$transaction(async (trx) => {
        // 1. Bloqueo pesimista sobre la fila del carrito del participante para evitar doble submit concurrentes
        await trx.$queryRawUnsafe(
          `SELECT id FROM "Cart" WHERE "participantId" = $1 FOR UPDATE`,
          participant.id
        );

        // 2. Obtener el carrito y sus items dentro de la transacción
        const cart = await trx.cart.findUnique({
          where: { participantId: participant.id },
          include: {
            items: {
              include: {
                menuItem: true
              }
            }
          }
        });

        if (!cart || cart.items.length === 0) {
          throw new Error("CART_EMPTY");
        }

        // 3. Crear la orden
        const createdOrder = await trx.order.create({
          data: {
            sessionId: session.id,
            participantId: participant.id,
            tableId: session.tableId,
            venueId: session.table.venueId,
            notes: body.notes ?? null
          }
        });

        await trx.orderItem.createMany({
          data: cart.items.map((item) => ({
            orderId: createdOrder.id,
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            titleSnapshot: item.menuItem.name,
            notes: item.notes ?? null
          }))
        });

        await trx.cartItem.deleteMany({
          where: {
            cartId: cart.id
          }
        });

        await trx.cart.update({
          where: { id: cart.id },
          data: {
            status: "submitted"
          }
        });

        // Operación crítica: lastActivityAt dentro de la misma transacción
        await trx.guestSession.update({
          where: { id: session.id },
          data: { lastActivityAt: new Date() }
        });

        return createdOrder;
      });

      return {
        success: true,
        data: {
          orderId: order.id,
          status: order.status
        }
      };
    } catch (err) {
      if (err instanceof Error && err.message === "CART_EMPTY") {
        return reply.code(400).send({
          success: false,
          error: "Cart is empty"
        });
      }
      throw err;
    }
  });

  app.post("/v1/public/waiter-requests", async (request, reply) => {
    const body = request.body as {
      sessionId?: string;
      type?: "call_waiter" | "request_bill";
    };

    if (!body?.sessionId || !body.type) {
      return reply.code(400).send({
        success: false,
        error: "sessionId and type are required"
      });
    }

    const participant = await requireParticipant(request, reply, body.sessionId);
    if (!participant) return;

    // Operación crítica: lastActivityAt dentro de la misma transacción
    const waiterRequest = await prisma.$transaction(async (tx) => {
      const req = await tx.waiterRequest.create({
        data: {
          sessionId: participant.sessionId,
          participantId: participant.id,
          tableId: participant.session.tableId,
          type: body.type!
        }
      });

      await tx.guestSession.update({
        where: { id: participant.sessionId },
        data: { lastActivityAt: new Date() }
      });

      return req;
    });

    return {
      success: true,
      data: {
        requestId: waiterRequest.id,
        type: waiterRequest.type,
        status: waiterRequest.status
      }
    };
  });

  app.post("/v1/public/items/:itemId/likes", async (request, reply) => {
    const { itemId } = request.params as { itemId: string };
    const body = request.body as { sessionId?: string };

    if (!body?.sessionId) {
      return reply.code(400).send({
        success: false,
        error: "sessionId is required"
      });
    }

    const participant = await requireParticipant(request, reply, body.sessionId);
    if (!participant) return;

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: itemId }
    });

    if (!menuItem) {
      return reply.code(404).send({
        success: false,
        error: "Menu item not found"
      });
    }

    // Validación multi-tenant: el item debe pertenecer al venue de la mesa/sesión
    if (menuItem.venueId !== participant.session.table.venueId) {
      return reply.code(403).send({
        success: false,
        error: "This item does not belong to this restaurant"
      });
    }

    await prisma.itemLike.upsert({
      where: {
        participantId_menuItemId: {
          participantId: participant.id,
          menuItemId: itemId
        }
      },
      create: {
        sessionId: participant.sessionId,
        participantId: participant.id,
        menuItemId: itemId
      },
      update: {}
    });

    // Actividad secundaria: no requiere transaccionalidad con el like
    SessionService.touchActivity(participant.sessionId).catch(() => {});

    const likes = await prisma.itemLike.count({
      where: {
        menuItemId: itemId
      }
    });

    return {
      success: true,
      data: {
        itemId,
        likes
      }
    };
  });
}
