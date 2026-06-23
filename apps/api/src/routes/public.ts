import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { toMoney, toNumber } from "../lib/serialize.js";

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
    return {
      success: true,
      data: {
        code: qrCode.value,
        venue: {
          id: table.venue.id,
          name: table.venue.name,
          kind: table.venue.kind,
          city: table.venue.city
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

  app.get("/v1/public/venues/:venueId/menu", async (request) => {
    const { venueId } = request.params as { venueId: string };
    const sort = ((request.query as { sort?: string }).sort ?? "latest").toLowerCase();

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
          price: toMoney(item.price),
          etaMinutes: item.etaMinutes,
          likes: item._count.likes,
          ordersCount: item._count.orderItems,
          media: serializeMedia(item.media)
        }))
      }
    };
  });

  app.post("/v1/public/sessions", async (request, reply) => {
    const body = request.body as { code?: string };
    if (!body?.code) {
      return reply.code(400).send({
        success: false,
        error: "code is required"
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

    const session = await prisma.guestSession.create({
      data: {
        tableId: qrCode.tableId
      }
    });

    return {
      success: true,
      data: {
        sessionId: session.id,
        tableId: session.tableId,
        code: qrCode.value
      }
    };
  });

  app.post("/v1/public/carts/:sessionId/items", async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };
    const body = request.body as { menuItemId?: string; quantity?: number };

    if (!body?.menuItemId || !body?.quantity || body.quantity < 1) {
      return reply.code(400).send({
        success: false,
        error: "menuItemId and quantity are required"
      });
    }

    const session = await prisma.guestSession.findUnique({
      where: { id: sessionId }
    });

    if (!session) {
      return reply.code(404).send({
        success: false,
        error: "Session not found"
      });
    }

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: body.menuItemId }
    });

    if (!menuItem) {
      return reply.code(404).send({
        success: false,
        error: "Menu item not found"
      });
    }

    const cart = await prisma.cart.upsert({
      where: {
        sessionId
      },
      create: {
        sessionId,
        status: "open"
      },
      update: {
        status: "open"
      }
    });

    const existingItem = await prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        menuItemId: menuItem.id
      }
    });

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + body.quantity,
          unitPrice: menuItem.price
        }
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          menuItemId: menuItem.id,
          quantity: body.quantity,
          unitPrice: menuItem.price
        }
      });
    }

    const fullCart = await prisma.cart.findUnique({
      where: { id: cart.id },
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
        cartId: cart.id,
        status: cart.status,
        items: fullCart?.items.map((item) => ({
          id: item.id,
          menuItemId: item.menuItemId,
          name: item.menuItem.name,
          quantity: item.quantity,
          unitPrice: toMoney(item.unitPrice),
          etaMinutes: item.menuItem.etaMinutes
        })) ?? []
      }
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

    const session = await prisma.guestSession.findUnique({
      where: { id: body.sessionId },
      include: {
        table: {
          include: {
            venue: true
          }
        }
      }
    });

    if (!session) {
      return reply.code(404).send({
        success: false,
        error: "Session not found"
      });
    }

    const cart = await prisma.cart.findUnique({
      where: { sessionId: session.id },
      include: {
        items: {
          include: {
            menuItem: true
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return reply.code(400).send({
        success: false,
        error: "Cart is empty"
      });
    }

    const order = await prisma.$transaction(async (trx) => {
      const createdOrder = await trx.order.create({
        data: {
          sessionId: session.id,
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
          titleSnapshot: item.menuItem.name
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

      return createdOrder;
    });

    return {
      success: true,
      data: {
        orderId: order.id,
        status: order.status
      }
    };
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

    const session = await prisma.guestSession.findUnique({
      where: { id: body.sessionId }
    });

    if (!session) {
      return reply.code(404).send({
        success: false,
        error: "Session not found"
      });
    }

    const waiterRequest = await prisma.waiterRequest.create({
      data: {
        sessionId: session.id,
        tableId: session.tableId,
        type: body.type
      }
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

    const session = await prisma.guestSession.findUnique({
      where: { id: body.sessionId }
    });

    if (!session) {
      return reply.code(404).send({
        success: false,
        error: "Session not found"
      });
    }

    const menuItem = await prisma.menuItem.findUnique({
      where: { id: itemId }
    });

    if (!menuItem) {
      return reply.code(404).send({
        success: false,
        error: "Menu item not found"
      });
    }

    await prisma.itemLike.upsert({
      where: {
        sessionId_menuItemId: {
          sessionId: session.id,
          menuItemId: itemId
        }
      },
      create: {
        sessionId: session.id,
        menuItemId: itemId
      },
      update: {}
    });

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
