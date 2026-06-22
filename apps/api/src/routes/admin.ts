import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { requireAdminSession, resolveVenueScope } from "../lib/admin-auth.js";
import { toMoney, toNumber } from "../lib/serialize.js";

const orderStatusOrder = {
  submitted: 0,
  accepted: 1,
  in_kitchen: 2,
  served: 3,
  closed: 4,
  cancelled: 5,
  draft: 6
} as const;

const activeWaiterStatuses = ["open", "in_progress"] as const;

function startOfDay() {
  const value = new Date();
  value.setHours(0, 0, 0, 0);
  return value;
}

function calculateBaseMinutes(items: Array<{ quantity: number; menuItem: { etaMinutes: number } }>) {
  return items.reduce((sum, item) => sum + item.menuItem.etaMinutes * item.quantity, 0);
}

function calculateEstimatedQueueMinutes(
  orders: Array<{ items: Array<{ quantity: number; menuItem: { etaMinutes: number } }> }>
) {
  let runningMinutes = 0;

  return orders.map((order) => {
    const baseMinutes = calculateBaseMinutes(order.items);
    const estimatedMinutes = Math.max(5, Math.round(baseMinutes + runningMinutes * 0.35));
    runningMinutes += baseMinutes;

    return estimatedMinutes;
  });
}

function normalizeStatus(status: string) {
  return status in orderStatusOrder ? status : "submitted";
}

export async function registerAdminRoutes(app: FastifyInstance) {
  app.get("/v1/admin/overview", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);
    const whereVenue = venueId ? { venueId } : {};
    const whereOrders = venueId ? { venueId } : {};
    const waiterWhere = venueId ? { table: { venueId } } : {};
    const today = startOfDay();

    const [activeTables, openOrders, todayOrders, likesCount, openWaiterRequests] = await Promise.all([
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
      prisma.itemLike.count({
        where: venueId ? { menuItem: { venueId } } : {}
      }),
      prisma.waiterRequest.count({
        where: {
          status: {
            in: [...activeWaiterStatuses]
          },
          ...waiterWhere
        }
      })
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
        likesCount,
        openWaiterRequests
      }
    };
  });

  app.get("/v1/admin/kitchen", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);
    const whereOrders = venueId ? { venueId } : {};
    const waiterWhere = venueId ? { table: { venueId } } : {};

    const [orders, waiterRequests] = await Promise.all([
      prisma.order.findMany({
        where: whereOrders,
        orderBy: {
          createdAt: "asc"
        },
        include: {
          table: {
            include: {
              area: true
            }
          },
          items: {
            include: {
              menuItem: true
            }
          }
        }
      }),
      prisma.waiterRequest.findMany({
        where: {
          status: {
            in: [...activeWaiterStatuses]
          },
          ...waiterWhere
        },
        orderBy: {
          createdAt: "desc"
        },
        include: {
          table: true
        }
      })
    ]);

    const activeOrders = orders.filter((order) => order.status !== "cancelled" && order.status !== "closed");
    const estimatedMinutes = calculateEstimatedQueueMinutes(
      activeOrders.map((order) => ({
        items: order.items
      }))
    );
    const etaByOrderId = new Map(
      activeOrders.map((order, index) => [order.id, estimatedMinutes[index] ?? 0] as const)
    );

    const transformedOrders = orders
      .map((order) => ({
        id: order.id,
        table: order.table.label,
        area: order.table.area?.name ?? null,
        status: normalizeStatus(order.status),
        total: toMoney(
          order.items.reduce((sum, item) => sum + toNumber(item.unitPrice) * item.quantity, 0)
        ),
        createdAt: order.createdAt,
        etaMinutes: etaByOrderId.get(order.id) ?? 0,
        items: order.items.map((item) => ({
          name: item.menuItem.name,
          quantity: item.quantity,
          unitPrice: toMoney(item.unitPrice)
        }))
      }))
      .sort((left, right) => {
        const statusDiff = orderStatusOrder[left.status as keyof typeof orderStatusOrder] -
          orderStatusOrder[right.status as keyof typeof orderStatusOrder];

        if (statusDiff !== 0) {
          return statusDiff;
        }

        return left.createdAt.getTime() - right.createdAt.getTime();
      });

    const totalActive = activeOrders.length;
    const inKitchen = transformedOrders.filter((order) => order.status === "in_kitchen").length;
    const servedToday = transformedOrders.filter((order) => order.status === "served").length;
    const averageQueueMinutes =
      activeOrders.length === 0
        ? 0
        : Math.round(estimatedMinutes.reduce((sum, value) => sum + value, 0) / activeOrders.length);

    return {
      success: true,
      data: {
        venueId: venueId ?? null,
        summary: {
          totalActive,
          inKitchen,
          servedToday,
          openWaiterRequests: waiterRequests.length,
          averageQueueMinutes
        },
        orders: transformedOrders,
        waiterRequests: waiterRequests.map((request) => ({
          id: request.id,
          table: request.table.label,
          type: request.type,
          status: request.status,
          createdAt: request.createdAt
        }))
      }
    };
  });

  app.patch("/v1/admin/orders/:orderId/status", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { orderId } = request.params as { orderId: string };
    const body = request.body as { status?: keyof typeof orderStatusOrder };

    if (!body?.status || !(body.status in orderStatusOrder)) {
      return reply.code(400).send({
        success: false,
        error: "status is invalid"
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return reply.code(404).send({
        success: false,
        error: "Order not found"
      });
    }

    const venueId = resolveVenueScope(session, order.venueId);
    if (venueId !== order.venueId) {
      return reply.code(403).send({
        success: false,
        error: "Forbidden"
      });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status: body.status
      }
    });

    return {
      success: true,
      data: {
        orderId: updated.id,
        status: updated.status
      }
    };
  });

  app.patch("/v1/admin/waiter-requests/:requestId/status", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { requestId } = request.params as { requestId: string };
    const body = request.body as { status?: "open" | "in_progress" | "closed" };

    if (!body?.status || !["open", "in_progress", "closed"].includes(body.status)) {
      return reply.code(400).send({
        success: false,
        error: "status is invalid"
      });
    }

    const waiterRequest = await prisma.waiterRequest.findUnique({
      where: { id: requestId }
    });

    if (!waiterRequest) {
      return reply.code(404).send({
        success: false,
        error: "Waiter request not found"
      });
    }

    const requestVenueId = await prisma.table
      .findUnique({
        where: { id: waiterRequest.tableId },
        select: { venueId: true }
      })
      .then((table) => table?.venueId ?? null);

    if (resolveVenueScope(session, requestVenueId ?? undefined) !== requestVenueId) {
      return reply.code(403).send({
        success: false,
        error: "Forbidden"
      });
    }

    const updated = await prisma.waiterRequest.update({
      where: { id: requestId },
      data: {
        status: body.status
      }
    });

    return {
      success: true,
      data: {
        requestId: updated.id,
        status: updated.status
      }
    };
  });

  app.get("/v1/admin/orders", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);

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

  app.get("/v1/admin/tables", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);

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

  app.get("/v1/admin/menu", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);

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
