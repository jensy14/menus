import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { toMoney, toNumber } from "../lib/serialize.js";

function startOfDay() {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

export async function registerAdminRoutes(app: FastifyInstance) {
  app.get("/v1/admin/overview", async (request) => {
    const venueId = (request.query as { venueId?: string }).venueId;
    const whereVenue = venueId ? { venueId } : {};
    const whereOrders = venueId ? { venueId } : {};
    const today = startOfDay();

    const [activeTables, openOrders, todayOrders, likesCount] = await Promise.all([
      prisma.table.count({
        where: {
          active: true,
          ...whereVenue
        }
      }),
      prisma.order.count({
        where: {
          status: {
            in: ["submitted", "accepted", "in_kitchen"]
          },
          ...whereOrders
        }
      }),
      prisma.order.findMany({
        where: {
          createdAt: {
            gte: today
          },
          ...whereOrders
        },
        include: {
          items: {
            include: {
              menuItem: true
            }
          }
        }
      }),
      prisma.itemLike.count()
    ]);

    const todaySales = todayOrders.reduce(
      (sum, order) =>
        sum +
        order.items.reduce((subtotal, item) => subtotal + toNumber(item.unitPrice) * item.quantity, 0),
      0
    );

    const averagePrepMinutes =
      todayOrders.length === 0
        ? 0
        : Math.round(
            todayOrders.flatMap((order) => order.items).reduce((sum, item) => sum + item.menuItem.etaMinutes, 0) /
              Math.max(todayOrders.flatMap((order) => order.items).length, 1)
          );

    return {
      success: true,
      data: {
        activeTables,
        openOrders,
        todaySales: toMoney(todaySales),
        averagePrepMinutes,
        likesCount
      }
    };
  });

  app.get("/v1/admin/orders", async (request) => {
    const venueId = (request.query as { venueId?: string }).venueId;

    const orders = await prisma.order.findMany({
      where: venueId ? { venueId } : undefined,
      orderBy: {
        createdAt: "desc"
      },
      take: 20,
      include: {
        table: true,
        items: {
          include: {
            menuItem: true
          }
        }
      }
    });

    return {
      success: true,
      data: orders.map((order) => ({
        id: order.id,
        table: order.table.label,
        status: order.status,
        total: toMoney(
          order.items.reduce((sum, item) => sum + toNumber(item.unitPrice) * item.quantity, 0)
        ),
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          name: item.menuItem.name,
          quantity: item.quantity
        }))
      }))
    };
  });

  app.get("/v1/admin/tables", async (request) => {
    const venueId = (request.query as { venueId?: string }).venueId;

    const tables = await prisma.table.findMany({
      where: venueId ? { venueId } : undefined,
      orderBy: {
        label: "asc"
      },
      include: {
        area: true,
        sessions: {
          where: {
            endedAt: null
          },
          take: 1
        }
      }
    });

    return {
      success: true,
      data: tables.map((table) => ({
        id: table.id,
        label: table.label,
        code: table.code,
        area: table.area?.name ?? null,
        active: table.active,
        sessionActive: table.sessions.length > 0
      }))
    };
  });

  app.get("/v1/admin/menu", async (request) => {
    const venueId = (request.query as { venueId?: string }).venueId;

    const categories = await prisma.menuCategory.findMany({
      where: venueId ? { venueId } : undefined,
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        items: {
          orderBy: [{ createdAt: "desc" }],
          include: {
            _count: {
              select: {
                likes: true,
                orderItems: true
              }
            }
          }
        }
      }
    });

    return {
      success: true,
      data: categories.map((category) => ({
        id: category.id,
        name: category.name,
        emoji: category.emoji,
        items: category.items.map((item) => ({
          id: item.id,
          name: item.name,
          price: toMoney(item.price),
          likes: item._count.likes,
          ordersCount: item._count.orderItems
        }))
      }))
    };
  });
}
