import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import { requireAdminSession, resolveVenueScope } from "../lib/admin-auth.js";
import { Prisma } from "../generated/prisma/client.js";
import { toMoney, toNumber } from "../lib/serialize.js";
import QRCode from "qrcode";
import { SessionService } from "../services/session.js";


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
const uploadRoot = fileURLToPath(new URL("../../uploads", import.meta.url));
const mediaBaseUrl = (process.env.BACKEND_PUBLIC_URL ?? process.env.BACKEND_API_URL ?? "http://localhost:4000").replace(
  /\/+$/,
  ""
);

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

function toNumberValue(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function toStringValue(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeHexColorValue(value: unknown) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    return "__invalid__";
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{6}$/.test(normalized) ? normalized.toUpperCase() : "__invalid__";
}

function toBooleanValue(value: unknown, fallback = false) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return ["true", "1", "yes", "on"].includes(value.toLowerCase());
  }

  return fallback;
}

function toStringArrayValue(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((entry) => toStringValue(entry, ""))
      .filter((entry) => entry.length > 0);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  return [];
}

function ensureUploadDir() {
  return fs.mkdir(uploadRoot, { recursive: true });
}

function resolveMediaUrl(src: string) {
  if (/^(https?:|data:|blob:)/.test(src)) {
    return src;
  }

  if (src.startsWith("/uploads/")) {
    return `${mediaBaseUrl}${src}`;
  }

  return src;
}

function fileExtensionFromMimeType(mimetype: string, fallback = ".bin") {
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov"
  };

  return map[mimetype] ?? fallback;
}

async function storeUploadedMediaFile(part: { filename: string; mimetype: string; toBuffer: () => Promise<Buffer> }) {
  await ensureUploadDir();

  const extension = path.extname(part.filename) || fileExtensionFromMimeType(part.mimetype);
  const fileName = `${crypto.randomUUID()}${extension}`;
  const relativePath = `/uploads/${fileName}`;
  const filePath = path.join(uploadRoot, fileName);
  await fs.writeFile(filePath, await part.toBuffer());

  return relativePath;
}

type UploadedMediaFile = { filename: string; mimetype: string; toBuffer: () => Promise<Buffer> };
type MenuMediaPayload =
  | {
      clientId?: string;
      type?: string;
      alt?: string;
      order?: number | string;
      existingSrc?: string;
    }
  | {
      type?: string;
      src?: string;
      alt?: string;
      order?: number | string;
    };

async function readAdminMenuItemPayload(request: any) {
  if (!request.isMultipart()) {
      const body = request.body as {
        venueId?: string;
        categoryId?: string;
        name?: string;
        description?: string;
        descriptionLong?: string;
        ingredients?: unknown;
        allergens?: unknown;
        calories?: number | string | null;
        price?: number | string;
        offerPrice?: number | string | null;
        offerLabel?: string;
        featured?: boolean | string;
        sortOrder?: number | string;
        etaMinutes?: number | string;
        active?: boolean | string;
        media?: Array<{
        type?: string;
        src?: string;
        alt?: string;
        order?: number | string;
      }>;
    };

      return {
        venueId: toStringValue(body?.venueId),
        categoryId: toStringValue(body?.categoryId),
        name: toStringValue(body?.name),
        description: toStringValue(body?.description),
        descriptionLong: toStringValue(body?.descriptionLong),
        ingredients: toStringArrayValue(body?.ingredients),
        allergens: toStringArrayValue(body?.allergens),
        calories: body?.calories === null ? null : toNumberValue(body?.calories, 0),
        price: toNumberValue(body?.price, 0),
        offerPrice:
          body?.offerPrice === null || body?.offerPrice === "" ? null : toNumberValue(body?.offerPrice, 0),
        offerLabel: toStringValue(body?.offerLabel),
        featured: toBooleanValue(body?.featured, false),
        sortOrder: toNumberValue(body?.sortOrder, 0),
        etaMinutes: toNumberValue(body?.etaMinutes, 0),
        active: toBooleanValue(body?.active, true),
        media: (body?.media ?? []) as MenuMediaPayload[],
      uploadedFiles: new Map<string, UploadedMediaFile>()
    };
  }

  const fields: Record<string, string> = {};
  const uploadedFiles = new Map<string, UploadedMediaFile>();

  for await (const part of request.parts()) {
    if (part.type === "file") {
      const buffer = await part.toBuffer();
      uploadedFiles.set(part.fieldname, {
        filename: part.filename,
        mimetype: part.mimetype,
        toBuffer: async () => buffer
      });
      continue;
    }

    fields[part.fieldname] = part.value;
  }

    let media: MenuMediaPayload[] = [];

    if (fields.media) {
      try {
        media = JSON.parse(fields.media) as typeof media;
    } catch {
      media = [];
    }
  }

    return {
      venueId: toStringValue(fields.venueId),
      categoryId: toStringValue(fields.categoryId),
      name: toStringValue(fields.name),
      description: toStringValue(fields.description),
      descriptionLong: toStringValue(fields.descriptionLong),
      ingredients: toStringArrayValue(fields.ingredients),
      allergens: toStringArrayValue(fields.allergens),
      calories: fields.calories === undefined || fields.calories === "" ? null : toNumberValue(fields.calories, 0),
      price: toNumberValue(fields.price, 0),
      offerPrice:
        fields.offerPrice === undefined || fields.offerPrice === "" ? null : toNumberValue(fields.offerPrice, 0),
      offerLabel: toStringValue(fields.offerLabel),
      featured: toBooleanValue(fields.featured, false),
      sortOrder: toNumberValue(fields.sortOrder, 0),
      etaMinutes: toNumberValue(fields.etaMinutes, 0),
      active: toBooleanValue(fields.active, true),
      media,
    uploadedFiles
  };
}

function generateTableCode(label: string) {
  const slug = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `qr-${slug || "table"}-${crypto.randomUUID().slice(0, 6)}`;
}

function generateSlug(name: string) {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || `tenant-${crypto.randomUUID().slice(0, 6)}`;
}

const adminMemberRoles = [
  "super_admin",
  "owner",
  "manager",
  "kitchen",
  "waiter",
  "cashier",
  "analyst"
] as const;

type AdminMemberRole = (typeof adminMemberRoles)[number];

function isAdminMemberRole(value: unknown): value is AdminMemberRole {
  return typeof value === "string" && adminMemberRoles.includes(value as AdminMemberRole);
}

const manualPaymentMethods = ["efectivo", "transferencia", "tarjeta", "otro"] as const;

function normalizePlanCode(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeCurrency(value: unknown, fallback = "DOP") {
  const currency = toStringValue(value, fallback).toUpperCase();
  return /^[A-Z]{3}$/.test(currency) ? currency : fallback;
}

function normalizeManualPaymentMethod(value: unknown) {
  const method = toStringValue(value).toLowerCase();
  return manualPaymentMethods.includes(method as (typeof manualPaymentMethods)[number]) ? method : null;
}

function parseDateValue(value: unknown, fallback?: Date) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fallback ?? null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback ?? null : parsed;
}

function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

function serializeSubscriptionPlan(plan: {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price: Prisma.Decimal | number;
  currency: string;
  durationDays: number;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: plan.id,
    code: plan.code,
    name: plan.name,
    description: plan.description,
    price: toMoney(plan.price),
    currency: plan.currency,
    durationDays: plan.durationDays,
    active: plan.active,
    sortOrder: plan.sortOrder,
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString()
  };
}

function serializeManualPayment(payment: {
  id: string;
  tenantId: string;
  venueId: string;
  subscriptionId: string | null;
  planId: string;
  amount: Prisma.Decimal | number;
  currency: string;
  durationDays: number;
  method: string;
  reference: string | null;
  notes: string | null;
  status: string;
  paidAt: Date;
  coveredFrom: Date;
  coveredUntil: Date;
  confirmedByEmail: string;
  voidedAt: Date | null;
  voidedByEmail: string | null;
  voidReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  tenant?: { name: string } | null;
  venue?: { name: string } | null;
  plan?: { name: string; code: string } | null;
}) {
  return {
    id: payment.id,
    tenantId: payment.tenantId,
    tenantName: payment.tenant?.name ?? null,
    venueId: payment.venueId,
    venueName: payment.venue?.name ?? null,
    subscriptionId: payment.subscriptionId,
    planId: payment.planId,
    planName: payment.plan?.name ?? null,
    planCode: payment.plan?.code ?? null,
    amount: toMoney(payment.amount),
    currency: payment.currency,
    durationDays: payment.durationDays,
    method: payment.method,
    reference: payment.reference,
    notes: payment.notes,
    status: payment.status,
    paidAt: payment.paidAt.toISOString(),
    coveredFrom: payment.coveredFrom.toISOString(),
    coveredUntil: payment.coveredUntil.toISOString(),
    confirmedByEmail: payment.confirmedByEmail,
    voidedAt: payment.voidedAt?.toISOString() ?? null,
    voidedByEmail: payment.voidedByEmail,
    voidReason: payment.voidReason,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString()
  };
}

async function requireSuperAdminSession(request: Parameters<typeof requireAdminSession>[0], reply: Parameters<typeof requireAdminSession>[1]) {
  const session = await requireAdminSession(request, reply);
  if (!session) {
    return null;
  }

  if (session.role !== "super_admin") {
    await reply.code(403).send({
      success: false,
      error: "Forbidden"
    });
    return null;
  }

  return session;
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

  app.get("/v1/admin/platform", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const [tenants, venues, subscriptions, plans, payments] = await Promise.all([
      prisma.tenant.findMany({
        orderBy: [{ createdAt: "asc" }],
        include: {
          venues: {
            orderBy: [{ createdAt: "asc" }]
          },
          subscriptions: {
            orderBy: [{ createdAt: "desc" }]
          }
        }
      }),
      prisma.venue.findMany({
        orderBy: [{ createdAt: "asc" }],
        include: {
          tenant: true,
          parent: true,
          _count: {
            select: {
              areas: true,
              tables: true,
              menuItems: true,
              orders: true,
              teamMembers: true
            }
          }
        }
      }),
      prisma.subscription.findMany({
        orderBy: [{ createdAt: "desc" }],
        include: {
          tenant: true,
          venue: true,
          planDefinition: true
        }
      }),
      prisma.subscriptionPlan.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
      }),
      prisma.manualPayment.findMany({
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        include: {
          tenant: true,
          venue: true,
          plan: true
        }
      })
    ]);

    const confirmedPayments = payments.filter((payment) => payment.status === "confirmed");

    return {
      success: true,
      data: {
        metrics: {
          tenantsCount: tenants.length,
          venuesCount: venues.length,
          restaurantsCount: venues.filter((venue) => venue.kind === "restaurant").length,
          foodparksCount: venues.filter((venue) => venue.kind === "foodpark").length,
          activeSubscriptionsCount: subscriptions.filter((subscription) => subscription.status === "active").length,
          activePlansCount: plans.filter((plan) => plan.active).length,
          confirmedPaymentsCount: confirmedPayments.length,
          confirmedPaymentsTotal: toMoney(
            confirmedPayments.reduce((sum, payment) => sum + toNumber(payment.amount), 0)
          )
        },
        tenants: tenants.map((tenant) => ({
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
          createdAt: tenant.createdAt.toISOString(),
          updatedAt: tenant.updatedAt.toISOString(),
          venuesCount: tenant.venues.length,
          subscriptionsCount: tenant.subscriptions.length
        })),
        venues: venues.map((venue) => ({
          id: venue.id,
          tenantId: venue.tenantId,
          tenantName: venue.tenant.name,
          parentId: venue.parentId,
          parentName: venue.parent?.name ?? null,
          kind: venue.kind,
          name: venue.name,
          city: venue.city,
          baseColor: venue.baseColor,
          createdAt: venue.createdAt.toISOString(),
          updatedAt: venue.updatedAt.toISOString(),
          areasCount: venue._count.areas,
          tablesCount: venue._count.tables,
          menuItemsCount: venue._count.menuItems,
          teamMembersCount: venue._count.teamMembers
        })),
        subscriptions: subscriptions.map((subscription) => ({
          id: subscription.id,
          tenantId: subscription.tenantId,
          tenantName: subscription.tenant.name,
          venueId: subscription.venueId,
          venueName: subscription.venue?.name ?? null,
          planId: subscription.planId,
          planName: subscription.planDefinition?.name ?? null,
          plan: subscription.plan,
          status: subscription.status,
          startsAt: subscription.startsAt?.toISOString() ?? null,
          endsAt: subscription.endsAt?.toISOString() ?? null,
          createdAt: subscription.createdAt.toISOString(),
          updatedAt: subscription.updatedAt.toISOString()
        })),
        plans: plans.map(serializeSubscriptionPlan),
        payments: payments.map(serializeManualPayment)
      }
    };
  });

  app.post("/v1/admin/platform/tenants", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      name?: string;
      slug?: string;
    };

    const name = toStringValue(body?.name);
    const slug = toStringValue(body?.slug, generateSlug(name));

    if (!name) {
      return reply.code(400).send({ success: false, error: "name is required" });
    }

    const tenant = await prisma.tenant.create({
      data: {
        name,
        slug
      }
    });

    return {
      success: true,
      data: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        createdAt: tenant.createdAt.toISOString(),
        updatedAt: tenant.updatedAt.toISOString(),
        venuesCount: 0,
        subscriptionsCount: 0
      }
    };
  });

  app.post("/v1/admin/platform/venues", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      tenantId?: string;
      parentId?: string | null;
      kind?: string;
      name?: string;
      city?: string;
      baseColor?: string | null;
    };

    const tenantId = toStringValue(body?.tenantId);
    const kind = body?.kind === "foodpark" ? "foodpark" : body?.kind === "restaurant" ? "restaurant" : null;
    const name = toStringValue(body?.name);
    const city = typeof body?.city === "string" && body.city.trim().length > 0 ? body.city.trim() : null;
    const baseColor = normalizeHexColorValue(body?.baseColor);

    if (!tenantId || !kind || !name) {
      return reply.code(400).send({ success: false, error: "tenantId, kind and name are required" });
    }

    if (baseColor === "__invalid__") {
      return reply.code(400).send({ success: false, error: "baseColor must be a valid hex color" });
    }

    const venue = await prisma.venue.create({
      data: {
        tenantId,
        parentId: body?.parentId ?? null,
        kind,
        name,
        city,
        baseColor
      }
    });

    return {
      success: true,
      data: {
        id: venue.id,
        tenantId: venue.tenantId,
        parentId: venue.parentId,
        kind: venue.kind,
        name: venue.name,
        city: venue.city,
        baseColor: venue.baseColor,
        createdAt: venue.createdAt.toISOString(),
        updatedAt: venue.updatedAt.toISOString(),
        areasCount: 0,
        tablesCount: 0,
        menuItemsCount: 0,
        teamMembersCount: 0
      }
    };
  });

  app.post("/v1/admin/platform/plans", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      code?: string;
      name?: string;
      description?: string | null;
      price?: number | string;
      currency?: string;
      durationDays?: number | string;
      active?: boolean;
      sortOrder?: number | string;
    };

    const name = toStringValue(body?.name);
    const code = normalizePlanCode(toStringValue(body?.code, name));
    const price = Math.max(0, toNumberValue(body?.price, 0));
    const durationDays = Math.max(1, Math.round(toNumberValue(body?.durationDays, 30)));

    if (!code || !name) {
      return reply.code(400).send({ success: false, error: "code and name are required" });
    }

    const plan = await prisma.subscriptionPlan.create({
      data: {
        code,
        name,
        description: body?.description === null ? null : toStringValue(body?.description, ""),
        price: new Prisma.Decimal(price),
        currency: normalizeCurrency(body?.currency),
        durationDays,
        active: body?.active ?? true,
        sortOrder: Math.max(0, Math.round(toNumberValue(body?.sortOrder, 0)))
      }
    });

    return {
      success: true,
      data: serializeSubscriptionPlan(plan)
    };
  });

  app.patch("/v1/admin/platform/plans/:planId", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { planId } = request.params as { planId: string };
    const body = request.body as {
      code?: string;
      name?: string;
      description?: string | null;
      price?: number | string;
      currency?: string;
      durationDays?: number | string;
      active?: boolean;
      sortOrder?: number | string;
    };

    const existing = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Plan not found" });
    }

    const nextCode = body?.code === undefined ? existing.code : normalizePlanCode(toStringValue(body.code, existing.code));
    const nextName = body?.name === undefined ? existing.name : toStringValue(body.name, existing.name);
    const nextDurationDays =
      body?.durationDays === undefined
        ? existing.durationDays
        : Math.max(1, Math.round(toNumberValue(body.durationDays, existing.durationDays)));

    if (!nextCode || !nextName) {
      return reply.code(400).send({ success: false, error: "code and name are required" });
    }

    const updated = await prisma.subscriptionPlan.update({
      where: { id: planId },
      data: {
        code: nextCode,
        name: nextName,
        description:
          body?.description === undefined
            ? existing.description
            : body.description === null
              ? null
              : toStringValue(body.description, ""),
        price:
          body?.price === undefined
            ? existing.price
            : new Prisma.Decimal(Math.max(0, toNumberValue(body.price, toNumber(existing.price)))),
        currency: body?.currency === undefined ? existing.currency : normalizeCurrency(body.currency, existing.currency),
        durationDays: nextDurationDays,
        active: body?.active === undefined ? existing.active : Boolean(body.active),
        sortOrder:
          body?.sortOrder === undefined
            ? existing.sortOrder
            : Math.max(0, Math.round(toNumberValue(body.sortOrder, existing.sortOrder)))
      }
    });

    return {
      success: true,
      data: serializeSubscriptionPlan(updated)
    };
  });

  app.post("/v1/admin/platform/payments", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      venueId?: string;
      planId?: string;
      amount?: number | string;
      currency?: string;
      durationDays?: number | string;
      method?: string;
      reference?: string | null;
      notes?: string | null;
      paidAt?: string | null;
    };

    const venueId = toStringValue(body?.venueId);
    const planId = toStringValue(body?.planId);
    const method = normalizeManualPaymentMethod(body?.method);

    if (!venueId || !planId || !method) {
      return reply.code(400).send({ success: false, error: "venueId, planId and a valid method are required" });
    }

    const [venue, plan] = await Promise.all([
      prisma.venue.findUnique({ where: { id: venueId }, include: { tenant: true } }),
      prisma.subscriptionPlan.findUnique({ where: { id: planId } })
    ]);

    if (!venue) {
      return reply.code(404).send({ success: false, error: "Venue not found" });
    }

    if (!plan || !plan.active) {
      return reply.code(404).send({ success: false, error: "Active plan not found" });
    }

    const paidAt = parseDateValue(body?.paidAt, new Date()) ?? new Date();
    const amount = Math.max(0, toNumberValue(body?.amount, toNumber(plan.price)));
    const currency = normalizeCurrency(body?.currency, plan.currency);
    const durationDays = Math.max(1, Math.round(toNumberValue(body?.durationDays, plan.durationDays)));

    if (amount <= 0) {
      return reply.code(400).send({ success: false, error: "amount must be greater than zero" });
    }

    const existingSubscription = await prisma.subscription.findFirst({
      where: {
        venueId,
        status: {
          in: ["active", "pending"]
        }
      },
      orderBy: [{ endsAt: "desc" }, { createdAt: "desc" }]
    });

    const coveredFrom =
      existingSubscription?.endsAt && existingSubscription.endsAt > paidAt ? existingSubscription.endsAt : paidAt;
    const coveredUntil = addDays(coveredFrom, durationDays);

    const payment = await prisma.$transaction(async (tx) => {
      const subscription = existingSubscription
        ? await tx.subscription.update({
            where: { id: existingSubscription.id },
            data: {
              tenantId: venue.tenantId,
              venueId: venue.id,
              planId: plan.id,
              plan: plan.code,
              status: "active",
              startsAt: existingSubscription.startsAt ?? coveredFrom,
              endsAt: coveredUntil
            }
          })
        : await tx.subscription.create({
            data: {
              tenantId: venue.tenantId,
              venueId: venue.id,
              planId: plan.id,
              plan: plan.code,
              status: "active",
              startsAt: coveredFrom,
              endsAt: coveredUntil
            }
          });

      return tx.manualPayment.create({
        data: {
          tenantId: venue.tenantId,
          venueId: venue.id,
          subscriptionId: subscription.id,
          planId: plan.id,
          amount: new Prisma.Decimal(amount),
          currency,
          durationDays,
          method,
          reference: body?.reference === null ? null : toStringValue(body?.reference, ""),
          notes: body?.notes === null ? null : toStringValue(body?.notes, ""),
          status: "confirmed",
          paidAt,
          coveredFrom,
          coveredUntil,
          confirmedByEmail: session.email
        },
        include: {
          tenant: true,
          venue: true,
          plan: true
        }
      });
    });

    return {
      success: true,
      data: serializeManualPayment(payment)
    };
  });

  app.post("/v1/admin/platform/payments/:paymentId/void", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { paymentId } = request.params as { paymentId: string };
    const body = request.body as { reason?: string | null };
    const payment = await prisma.manualPayment.findUnique({
      where: { id: paymentId },
      include: {
        tenant: true,
        venue: true,
        plan: true
      }
    });

    if (!payment) {
      return reply.code(404).send({ success: false, error: "Payment not found" });
    }

    if (payment.status === "voided") {
      return reply.code(400).send({ success: false, error: "Payment already voided" });
    }

    const voided = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.manualPayment.update({
        where: { id: paymentId },
        data: {
          status: "voided",
          voidedAt: new Date(),
          voidedByEmail: session.email,
          voidReason: body?.reason === null ? null : toStringValue(body?.reason, "Anulado manualmente")
        },
        include: {
          tenant: true,
          venue: true,
          plan: true
        }
      });

      if (payment.subscriptionId) {
        const latestConfirmedPayment = await tx.manualPayment.findFirst({
          where: {
            venueId: payment.venueId,
            status: "confirmed",
            id: {
              not: payment.id
            }
          },
          orderBy: [{ coveredUntil: "desc" }, { createdAt: "desc" }],
          include: {
            plan: true
          }
        });

        if (latestConfirmedPayment) {
          await tx.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
              tenantId: latestConfirmedPayment.tenantId,
              venueId: latestConfirmedPayment.venueId,
              planId: latestConfirmedPayment.planId,
              plan: latestConfirmedPayment.plan.code,
              status: latestConfirmedPayment.coveredUntil >= new Date() ? "active" : "expired",
              startsAt: latestConfirmedPayment.coveredFrom,
              endsAt: latestConfirmedPayment.coveredUntil
            }
          });
        } else {
          await tx.subscription.update({
            where: { id: payment.subscriptionId },
            data: {
              status: "voided",
              endsAt: payment.coveredFrom
            }
          });
        }
      }

      return updatedPayment;
    });

    return {
      success: true,
      data: serializeManualPayment(voided)
    };
  });

  app.post("/v1/admin/platform/subscriptions", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      tenantId?: string;
      venueId?: string | null;
      planId?: string | null;
      plan?: string;
      status?: string;
      startsAt?: string | null;
      endsAt?: string | null;
    };

    const tenantId = toStringValue(body?.tenantId);
    const planDefinition = body?.planId ? await prisma.subscriptionPlan.findUnique({ where: { id: body.planId } }) : null;
    const plan = planDefinition?.code ?? toStringValue(body?.plan);
    const status = toStringValue(body?.status, "active");

    if (body?.planId && !planDefinition) {
      return reply.code(404).send({ success: false, error: "Plan not found" });
    }

    if (!tenantId || !plan) {
      return reply.code(400).send({ success: false, error: "tenantId and plan are required" });
    }

    const subscription = await prisma.subscription.create({
      data: {
        tenantId,
        venueId: body?.venueId ?? null,
        planId: planDefinition?.id ?? body?.planId ?? null,
        plan,
        status,
        startsAt: body?.startsAt ? new Date(body.startsAt) : null,
        endsAt: body?.endsAt ? new Date(body.endsAt) : null
      }
    });

    return {
      success: true,
      data: {
        id: subscription.id,
        tenantId: subscription.tenantId,
        venueId: subscription.venueId,
        planId: subscription.planId,
        plan: subscription.plan,
        status: subscription.status,
        startsAt: subscription.startsAt?.toISOString() ?? null,
        endsAt: subscription.endsAt?.toISOString() ?? null,
        createdAt: subscription.createdAt.toISOString(),
        updatedAt: subscription.updatedAt.toISOString()
      }
    };
  });

  app.patch("/v1/admin/platform/tenants/:tenantId", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { tenantId } = request.params as { tenantId: string };
    const body = request.body as {
      name?: string;
      slug?: string;
    };

    const existing = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Tenant not found" });
    }

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        name: toStringValue(body?.name, existing.name),
        slug: toStringValue(body?.slug, existing.slug)
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        venuesCount: 0,
        subscriptionsCount: 0
      }
    };
  });

  app.patch("/v1/admin/platform/venues/:venueId", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { venueId } = request.params as { venueId: string };
    const body = request.body as {
      tenantId?: string;
      parentId?: string | null;
      kind?: string;
      name?: string;
      city?: string | null;
      baseColor?: string | null;
    };

    const existing = await prisma.venue.findUnique({ where: { id: venueId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Venue not found" });
    }

    const baseColor = normalizeHexColorValue(body?.baseColor);
    if (baseColor === "__invalid__") {
      return reply.code(400).send({ success: false, error: "baseColor must be a valid hex color" });
    }

    const updated = await prisma.venue.update({
      where: { id: venueId },
      data: {
        tenantId: toStringValue(body?.tenantId, existing.tenantId),
        parentId: body?.parentId === undefined ? existing.parentId : body.parentId,
        kind: body?.kind === "foodpark" ? "foodpark" : body?.kind === "restaurant" ? "restaurant" : existing.kind,
        name: toStringValue(body?.name, existing.name),
        city:
          body?.city === undefined
            ? existing.city
            : typeof body.city === "string" && body.city.trim().length > 0
              ? body.city.trim()
              : null,
        baseColor: baseColor === undefined ? existing.baseColor : baseColor
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        tenantId: updated.tenantId,
        parentId: updated.parentId,
        kind: updated.kind,
        name: updated.name,
        city: updated.city,
        baseColor: updated.baseColor,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        areasCount: 0,
        tablesCount: 0,
        menuItemsCount: 0,
        teamMembersCount: 0
      }
    };
  });

  app.patch("/v1/admin/platform/subscriptions/:subscriptionId", async (request, reply) => {
    const session = await requireSuperAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { subscriptionId } = request.params as { subscriptionId: string };
    const body = request.body as {
      tenantId?: string;
      venueId?: string | null;
      planId?: string | null;
      plan?: string;
      status?: string;
      startsAt?: string | null;
      endsAt?: string | null;
    };

    const existing = await prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Subscription not found" });
    }

    const planDefinition = body?.planId ? await prisma.subscriptionPlan.findUnique({ where: { id: body.planId } }) : null;
    if (body?.planId && !planDefinition) {
      return reply.code(404).send({ success: false, error: "Plan not found" });
    }

    const updated = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        tenantId: toStringValue(body?.tenantId, existing.tenantId),
        venueId: body?.venueId === undefined ? existing.venueId : body.venueId,
        planId: body?.planId === undefined ? existing.planId : planDefinition?.id ?? body.planId,
        plan: planDefinition?.code ?? toStringValue(body?.plan, existing.plan),
        status: toStringValue(body?.status, existing.status),
        startsAt: body?.startsAt === undefined ? existing.startsAt : body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body?.endsAt === undefined ? existing.endsAt : body.endsAt ? new Date(body.endsAt) : null
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        tenantId: updated.tenantId,
        venueId: updated.venueId,
        planId: updated.planId,
        plan: updated.plan,
        status: updated.status,
        startsAt: updated.startsAt?.toISOString() ?? null,
        endsAt: updated.endsAt?.toISOString() ?? null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString()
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
          unitPrice: toMoney(item.unitPrice),
          notes: item.notes ?? null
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

    if (updated.type === "request_bill" && body.status === "closed") {
      const activeSession = await SessionService.getActiveSessionByTable(waiterRequest.tableId);
      if (activeSession) {
        setTimeout(async () => {
          try {
            const currentSession = await prisma.guestSession.findUnique({
              where: { id: activeSession.id }
            });
            if (currentSession && currentSession.status === "ACTIVE") {
              await SessionService.closeSession(activeSession.id);
              console.log(`[Auto-Close] Session ${activeSession.id} closed automatically 5 minutes after bill was attended.`);
            }
          } catch (error) {
            console.error("[Auto-Close Error] Failed to auto-close session:", error);
          }
        }, 5 * 60 * 1000);
      }
    }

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
            status: "ACTIVE"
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
        areaId: table.areaId,
        createdAt: table.createdAt.toISOString(),
        updatedAt: table.updatedAt.toISOString(),
        sessionActive: table.sessions.length > 0
      }))
    };
  });

  app.patch("/v1/admin/tables/:tableId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { tableId } = request.params as { tableId: string };
    const body = request.body as {
      areaId?: string | null;
      label?: string;
      code?: string;
      active?: boolean;
    };

    const existing = await prisma.table.findUnique({ where: { id: tableId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Table not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    if (body?.label && toStringValue(body.label).length > 100) {
      return reply.code(400).send({ success: false, error: "label must be 100 characters or less" });
    }

    if (body?.areaId) {
      const area = await prisma.area.findUnique({ where: { id: body.areaId } });
      if (!area || area.venueId !== existing.venueId) {
        return reply.code(400).send({
          success: false,
          error: "Area not found or does not belong to this venue"
        });
      }
    }

    const updated = await prisma.table.update({
      where: { id: tableId },
      data: {
        areaId: body?.areaId === undefined ? existing.areaId : body.areaId,
        label: toStringValue(body?.label, existing.label),
        code: toStringValue(body?.code, existing.code),
        active: typeof body?.active === "boolean" ? body.active : existing.active
      }
    });

    await prisma.qRCode.upsert({
      where: { tableId: updated.id },
      update: {
        value: updated.code
      },
      create: {
        tableId: updated.id,
        value: updated.code
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        venueId: updated.venueId,
        areaId: updated.areaId,
        label: updated.label,
        code: updated.code,
        active: updated.active
      }
    };
  });

  app.delete("/v1/admin/tables/:tableId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { tableId } = request.params as { tableId: string };
    const existing = await prisma.table.findUnique({
      where: { id: tableId },
      include: {
        sessions: {
          where: { status: "ACTIVE" },
          take: 1
        },
        orders: {
          take: 1
        }
      }
    });

    if (!existing) {
      return reply.code(404).send({ success: false, error: "Table not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    if (existing.sessions.length > 0 || existing.orders.length > 0) {
      return reply.code(400).send({
        success: false,
        error: "La mesa tiene historial activo y no se puede eliminar"
      });
    }

    await prisma.table.delete({ where: { id: tableId } });

    return {
      success: true,
      data: {
        id: tableId
      }
    };
  });

  app.post("/v1/admin/tables/:tableId/close", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { tableId } = request.params as { tableId: string };
    const existing = await prisma.table.findUnique({ where: { id: tableId } });

    if (!existing) {
      return reply.code(404).send({ success: false, error: "Table not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    const activeSession = await SessionService.getActiveSessionByTable(tableId);
    if (activeSession) {
      await SessionService.closeSession(activeSession.id);
    }

    return {
      success: true,
      data: {
        tableId,
        sessionClosed: !!activeSession
      }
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
        }
      }
    });

    return {
      success: true,
      data: categories.map((category) => ({
        id: category.id,
        name: category.name,
        emoji: category.emoji,
        active: category.active,
        order: category.order,
        createdAt: category.createdAt.toISOString(),
        updatedAt: category.updatedAt.toISOString(),
        items: category.items.map((item) => ({
          id: item.id,
          categoryId: item.categoryId,
          name: item.name,
          price: toMoney(item.price),
          offerPrice: item.offerPrice ? toMoney(item.offerPrice) : null,
          offerLabel: item.offerLabel,
          featured: item.featured,
          sortOrder: item.sortOrder,
          likes: item._count.likes,
          ordersCount: item._count.orderItems,
          active: item.active,
          description: item.description,
          descriptionLong: item.descriptionLong,
          ingredients: (item.ingredients ?? []) as string[],
          allergens: (item.allergens ?? []) as string[],
          calories: item.calories,
          etaMinutes: item.etaMinutes,
          media: item.media.map((media) => ({
            type: media.type,
            src: resolveMediaUrl(media.src),
            alt: media.alt ?? "",
            order: media.order
          })),
          createdAt: item.createdAt.toISOString(),
          updatedAt: item.updatedAt.toISOString()
        }))
      }))
    };
  });

  app.patch("/v1/admin/menu/categories/:categoryId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { categoryId } = request.params as { categoryId: string };
    const body = request.body as {
      name?: string;
      emoji?: string;
      order?: number | string;
      active?: boolean;
    };

    const existing = await prisma.menuCategory.findUnique({ where: { id: categoryId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Category not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    if (body?.name && toStringValue(body.name).length > 100) {
      return reply.code(400).send({ success: false, error: "name must be 100 characters or less" });
    }

    const updated = await prisma.menuCategory.update({
      where: { id: categoryId },
      data: {
        name: toStringValue(body?.name, existing.name),
        emoji: toStringValue(body?.emoji, existing.emoji ?? "•") || "•",
        order: body?.order === undefined ? existing.order : toNumberValue(body.order, existing.order),
        active: typeof body?.active === "boolean" ? body.active : existing.active
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        emoji: updated.emoji,
        order: updated.order,
        active: updated.active
      }
    };
  });

  app.get("/v1/admin/areas", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);
    const areas = await prisma.area.findMany({
      where: venueId ? { venueId } : undefined,
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        tables: {
          orderBy: [{ createdAt: "asc" }]
        }
      }
    });

    return {
      success: true,
      data: areas.map((area) => ({
        id: area.id,
        venueId: area.venueId,
        name: area.name,
        order: area.order,
        tablesCount: area.tables.length,
        createdAt: area.createdAt.toISOString(),
        updatedAt: area.updatedAt.toISOString()
      }))
    };
  });

  app.get("/v1/admin/team", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const venueId = resolveVenueScope(session, (request.query as { venueId?: string }).venueId);
    const members = await prisma.adminMember.findMany({
      where: venueId === null ? undefined : { venueId },
      orderBy: [{ active: "desc" }, { createdAt: "asc" }]
    });

    return {
      success: true,
      data: members.map((member) => ({
        id: member.id,
        venueId: member.venueId,
        name: member.name,
        email: member.email,
        role: member.role,
        active: member.active,
        createdAt: member.createdAt.toISOString(),
        updatedAt: member.updatedAt.toISOString()
      }))
    };
  });

  app.post("/v1/admin/team", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      venueId?: string;
      name?: string;
      email?: string;
      role?: string;
      active?: boolean;
    };

    const venueId = resolveVenueScope(session, body?.venueId);
    const name = toStringValue(body?.name);
    const email = toStringValue(body?.email).toLowerCase();
    const role = body?.role;

    if (!name || !email || !isAdminMemberRole(role)) {
      return reply.code(400).send({
        success: false,
        error: "name, email and role are required"
      });
    }

    const member = await prisma.adminMember.create({
      data: {
        venueId,
        name,
        email,
        role,
        active: typeof body?.active === "boolean" ? body.active : true
      }
    });

    return {
      success: true,
      data: {
        id: member.id,
        venueId: member.venueId,
        name: member.name,
        email: member.email,
        role: member.role,
        active: member.active,
        createdAt: member.createdAt.toISOString(),
        updatedAt: member.updatedAt.toISOString()
      }
    };
  });

  app.patch("/v1/admin/team/:memberId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { memberId } = request.params as { memberId: string };
    const body = request.body as {
      name?: string;
      email?: string;
      role?: string;
      active?: boolean;
      venueId?: string | null;
    };

    const existing = await prisma.adminMember.findUnique({ where: { id: memberId } });
    if (!existing) {
      return reply.code(404).send({
        success: false,
        error: "Team member not found"
      });
    }

    const venueId = resolveVenueScope(session, existing.venueId ?? undefined);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({
        success: false,
        error: "Forbidden"
      });
    }

    const nextRole = body?.role;
    const updated = await prisma.adminMember.update({
      where: { id: memberId },
      data: {
        name: toStringValue(body?.name, existing.name),
        email: toStringValue(body?.email, existing.email).toLowerCase(),
        role: isAdminMemberRole(nextRole) ? nextRole : existing.role,
        active: typeof body?.active === "boolean" ? body.active : existing.active,
        venueId:
          body?.venueId === undefined ? existing.venueId : body.venueId === null ? null : body.venueId
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        venueId: updated.venueId,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        active: updated.active
      }
    };
  });

  app.delete("/v1/admin/team/:memberId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { memberId } = request.params as { memberId: string };
    const existing = await prisma.adminMember.findUnique({ where: { id: memberId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Team member not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId ?? undefined);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    await prisma.adminMember.delete({ where: { id: memberId } });

    return {
      success: true,
      data: {
        id: memberId
      }
    };
  });

  app.post("/v1/admin/menu/categories", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      venueId?: string;
      name?: string;
      emoji?: string;
      order?: number;
    };
    const venueId = resolveVenueScope(session, body?.venueId);
    const name = toStringValue(body?.name);

    if (!venueId || !name) {
      return reply.code(400).send({
        success: false,
        error: "venueId and name are required"
      });
    }

    if (name.length > 100) {
      return reply.code(400).send({ success: false, error: "name must be 100 characters or less" });
    }

    const category = await prisma.menuCategory.create({
      data: {
        venueId,
        name,
        emoji: toStringValue(body?.emoji, "•") || "•",
        order: toNumberValue(body?.order, 0)
      }
    });

    return {
      success: true,
      data: {
        id: category.id,
        venueId: category.venueId,
        name: category.name,
        emoji: category.emoji,
        order: category.order,
        active: category.active,
        createdAt: category.createdAt.toISOString(),
        updatedAt: category.updatedAt.toISOString()
      }
    };
  });

  app.post("/v1/admin/menu/items", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const payload = await readAdminMenuItemPayload(request);
    const venueId = resolveVenueScope(session, payload.venueId);
    const categoryId = toStringValue(payload.categoryId);
    const name = toStringValue(payload.name);
    const description = toStringValue(payload.description);
    const price = toNumberValue(payload.price, 0);
    const etaMinutes = toNumberValue(payload.etaMinutes, 0);

    if (!venueId || !categoryId || !name || !description || price < 0) {
      return reply.code(400).send({
        success: false,
        error: "venueId, categoryId, name, description and price are required"
      });
    }

    if (name.length > 150) {
      return reply.code(400).send({
        success: false,
        error: "name must be 150 characters or less"
      });
    }

    // Validación multi-tenant: la categoría debe existir y pertenecer al venue resuelto
    const category = await prisma.menuCategory.findUnique({
      where: { id: categoryId }
    });

    if (!category || category.venueId !== venueId) {
      return reply.code(400).send({
        success: false,
        error: "Category not found or does not belong to this venue"
      });
    }

    const item = await prisma.menuItem.create({
      data: {
        venueId,
        categoryId,
        name,
        description,
        descriptionLong: payload.descriptionLong || null,
        ingredients: payload.ingredients,
        allergens: payload.allergens,
        calories: payload.calories ?? null,
        price: new Prisma.Decimal(price),
        offerPrice: payload.offerPrice ? new Prisma.Decimal(payload.offerPrice) : null,
        offerLabel: payload.offerLabel || null,
        featured: payload.featured,
        sortOrder: Math.max(0, Math.round(payload.sortOrder ?? 0)),
        etaMinutes: Math.max(0, Math.round(etaMinutes)),
        active: payload.active
      }
    });

    if (payload.media?.length) {
      const nextMedia = await Promise.all(
        payload.media.map(async (media, index) => {
          const mediaEntry = media as {
            clientId?: string;
            existingSrc?: string;
            type?: string;
            alt?: string;
            order?: number | string;
          };
          const clientId = toStringValue(mediaEntry.clientId, `media-${index}`);
          const uploaded = clientId ? payload.uploadedFiles.get(`media_file_${clientId}`) : undefined;
          const storedSrc = uploaded ? await storeUploadedMediaFile(uploaded) : toStringValue(mediaEntry.existingSrc);

          return {
            menuItemId: item.id,
            type: toStringValue(mediaEntry.type),
            src: storedSrc,
            alt: toStringValue(mediaEntry.alt, ""),
            order: toNumberValue(mediaEntry.order, index)
          };
        })
      );

      await prisma.menuItemMedia.createMany({
        data: nextMedia.filter((media) => media.src && media.type)
      });
    }

    return {
      success: true,
      data: {
        id: item.id,
        venueId: item.venueId,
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
        active: item.active,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString()
      }
    };
  });

  app.patch("/v1/admin/menu/items/:itemId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { itemId } = request.params as { itemId: string };

    const existing = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Menu item not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    const payload = await readAdminMenuItemPayload(request);

    if (payload.name && toStringValue(payload.name).length > 150) {
      return reply.code(400).send({
        success: false,
        error: "name must be 150 characters or less"
      });
    }

    // Validación multi-tenant: la nueva categoría debe pertenecer al venue del item
    const targetCategoryId = toStringValue(payload.categoryId);
    if (targetCategoryId && targetCategoryId !== existing.categoryId) {
      const category = await prisma.menuCategory.findUnique({
        where: { id: targetCategoryId }
      });
      if (!category || category.venueId !== existing.venueId) {
        return reply.code(400).send({
          success: false,
          error: "Category not found or does not belong to this venue"
        });
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id: itemId },
      data: {
        name: toStringValue(payload.name, existing.name),
        description: toStringValue(payload.description, existing.description),
        descriptionLong: payload.descriptionLong === undefined ? existing.descriptionLong : payload.descriptionLong || null,
        ingredients: payload.ingredients.length ? payload.ingredients : ((existing.ingredients ?? []) as string[]),
        allergens: payload.allergens.length ? payload.allergens : ((existing.allergens ?? []) as string[]),
        calories: payload.calories === undefined ? existing.calories : payload.calories,
        price: payload.price !== undefined ? new Prisma.Decimal(toNumberValue(payload.price, toNumber(existing.price))) : existing.price,
        offerPrice:
          payload.offerPrice === undefined
            ? existing.offerPrice
            : payload.offerPrice === null
              ? null
              : new Prisma.Decimal(payload.offerPrice),
        offerLabel: payload.offerLabel === undefined ? existing.offerLabel : payload.offerLabel || null,
        featured: typeof payload.featured === "boolean" ? payload.featured : existing.featured,
        sortOrder:
          payload.sortOrder === undefined ? existing.sortOrder : Math.max(0, Math.round(toNumberValue(payload.sortOrder, existing.sortOrder))),
        etaMinutes: payload.etaMinutes !== undefined ? Math.max(0, Math.round(toNumberValue(payload.etaMinutes, existing.etaMinutes))) : existing.etaMinutes,
        active: typeof payload.active === "boolean" ? payload.active : existing.active,
        categoryId: toStringValue(payload.categoryId, existing.categoryId)
      }
    });

    if (payload.media) {
      const nextMedia = await Promise.all(
        payload.media.map(async (media, index) => {
          const mediaEntry = media as {
            clientId?: string;
            existingSrc?: string;
            type?: string;
            alt?: string;
            order?: number | string;
          };
          const clientId = toStringValue(mediaEntry.clientId, `media-${index}`);
          const uploaded = clientId ? payload.uploadedFiles.get(`media_file_${clientId}`) : undefined;
          const storedSrc = uploaded ? await storeUploadedMediaFile(uploaded) : toStringValue(mediaEntry.existingSrc);

          return {
            menuItemId: itemId,
            type: toStringValue(mediaEntry.type),
            src: storedSrc,
            alt: toStringValue(mediaEntry.alt, ""),
            order: toNumberValue(mediaEntry.order, index)
          };
        })
      );

      await prisma.menuItemMedia.deleteMany({ where: { menuItemId: itemId } });
      await prisma.menuItemMedia.createMany({
        data: nextMedia.filter((media) => media.src && media.type)
      });
    }

    return {
      success: true,
      data: {
        id: updated.id,
        name: updated.name,
        price: toMoney(updated.price),
        offerPrice: updated.offerPrice ? toMoney(updated.offerPrice) : null,
        offerLabel: updated.offerLabel,
        featured: updated.featured,
        sortOrder: updated.sortOrder,
        etaMinutes: updated.etaMinutes,
        active: updated.active
      }
    };
  });

  app.post("/v1/admin/areas", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      venueId?: string;
      name?: string;
      order?: number | string;
    };

    const venueId = resolveVenueScope(session, body?.venueId);
    const name = toStringValue(body?.name);

    if (!venueId || !name) {
      return reply.code(400).send({ success: false, error: "venueId and name are required" });
    }

    if (name.length > 100) {
      return reply.code(400).send({ success: false, error: "name must be 100 characters or less" });
    }

    const area = await prisma.area.create({
      data: {
        venueId,
        name,
        order: toNumberValue(body?.order, 0)
      }
    });

    return {
      success: true,
      data: {
        id: area.id,
        venueId: area.venueId,
        name: area.name,
        order: area.order,
        createdAt: area.createdAt.toISOString(),
        updatedAt: area.updatedAt.toISOString()
      }
    };
  });

  app.patch("/v1/admin/areas/:areaId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { areaId } = request.params as { areaId: string };
    const body = request.body as {
      name?: string;
      order?: number | string;
    };

    const existing = await prisma.area.findUnique({ where: { id: areaId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Area not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    if (body?.name && toStringValue(body.name).length > 100) {
      return reply.code(400).send({ success: false, error: "name must be 100 characters or less" });
    }

    const updated = await prisma.area.update({
      where: { id: areaId },
      data: {
        name: toStringValue(body?.name, existing.name),
        order: body?.order === undefined ? existing.order : toNumberValue(body.order, existing.order)
      }
    });

    return {
      success: true,
      data: {
        id: updated.id,
        venueId: updated.venueId,
        name: updated.name,
        order: updated.order
      }
    };
  });

  app.delete("/v1/admin/areas/:areaId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { areaId } = request.params as { areaId: string };
    const existing = await prisma.area.findUnique({ where: { id: areaId } });

    if (!existing) {
      return reply.code(404).send({ success: false, error: "Area not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    await prisma.area.delete({ where: { id: areaId } });

    return {
      success: true,
      data: {
        id: areaId
      }
    };
  });

  app.post("/v1/admin/tables", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const body = request.body as {
      venueId?: string;
      areaId?: string | null;
      label?: string;
      code?: string;
      active?: boolean;
    };

    const venueId = resolveVenueScope(session, body?.venueId);
    const label = toStringValue(body?.label);
    const code = toStringValue(body?.code, generateTableCode(label || "mesa"));

    if (!venueId || !label) {
      return reply.code(400).send({ success: false, error: "venueId and label are required" });
    }

    if (label.length > 100) {
      return reply.code(400).send({ success: false, error: "label must be 100 characters or less" });
    }

    if (body?.areaId) {
      const area = await prisma.area.findUnique({ where: { id: body.areaId } });
      if (!area || area.venueId !== venueId) {
        return reply.code(400).send({
          success: false,
          error: "Area not found or does not belong to this venue"
        });
      }
    }

    const table = await prisma.table.create({
      data: {
        venueId,
        areaId: body?.areaId ?? null,
        label,
        code,
        active: typeof body?.active === "boolean" ? body.active : true
      }
    });

    await prisma.qRCode.create({
      data: {
        tableId: table.id,
        value: table.code
      }
    });

    return {
      success: true,
      data: {
        id: table.id,
        venueId: table.venueId,
        areaId: table.areaId,
        label: table.label,
        code: table.code,
        active: table.active,
        createdAt: table.createdAt.toISOString(),
        updatedAt: table.updatedAt.toISOString()
      }
    };
  });

  // ─── Media de platos ────────────────────────────────────────────────────────

  app.post("/v1/admin/menu/items/:itemId/media", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { itemId } = request.params as { itemId: string };

    const existing = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!existing) {
      return reply.code(404).send({ success: false, error: "Menu item not found" });
    }

    const venueId = resolveVenueScope(session, existing.venueId);
    if (venueId !== existing.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    const data = await request.file();
    if (!data) {
      return reply.code(400).send({ success: false, error: "No file received" });
    }

    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (!allowedMimeTypes.includes(data.mimetype)) {
      return reply.code(400).send({
        success: false,
        error: "Solo se aceptan imágenes (jpeg, png, webp, gif, avif)"
      });
    }

    const ext = data.mimetype.split("/")[1] ?? "jpg";
    const filename = `${crypto.randomUUID()}.${ext}`;
    const uploadDir = path.join(uploadRoot, "items");
    await fs.mkdir(uploadDir, { recursive: true });
    const uploadPath = path.join(uploadDir, filename);

    const { createWriteStream } = await import("node:fs");
    await new Promise<void>((resolve, reject) => {
      const stream = createWriteStream(uploadPath);
      data.file.pipe(stream);
      stream.on("finish", resolve);
      stream.on("error", reject);
    });

    const currentCount = await prisma.menuItemMedia.count({ where: { menuItemId: itemId } });

    const media = await prisma.menuItemMedia.create({
      data: {
        menuItemId: itemId,
        type: "image",
        src: `/uploads/items/${filename}`,
        alt: data.filename ?? "",
        order: currentCount
      }
    });

    return {
      success: true,
      data: {
        id: media.id,
        menuItemId: media.menuItemId,
        type: media.type,
        src: media.src,
        alt: media.alt,
        order: media.order
      }
    };
  });

  app.delete("/v1/admin/menu/items/:itemId/media/:mediaId", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { itemId, mediaId } = request.params as { itemId: string; mediaId: string };

    const media = await prisma.menuItemMedia.findUnique({ where: { id: mediaId } });
    if (!media || media.menuItemId !== itemId) {
      return reply.code(404).send({ success: false, error: "Media not found" });
    }

    const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) {
      return reply.code(404).send({ success: false, error: "Menu item not found" });
    }

    const venueId = resolveVenueScope(session, item.venueId);
    if (venueId !== item.venueId) {
      return reply.code(403).send({ success: false, error: "Forbidden" });
    }

    await prisma.menuItemMedia.delete({ where: { id: mediaId } });

    // Borrar el archivo del disco si es local
    if (media.src.startsWith("/uploads/")) {
      const { unlink } = await import("node:fs/promises");
      const filePath = `${process.cwd()}${media.src}`;
      await unlink(filePath).catch(() => {
        // Si ya no existe el archivo, no es un error crítico
      });
    }

    return {
      success: true,
      data: { id: mediaId }
    };
  });

  // ─── Generación de QR por código de mesa ────────────────────────────────────

  app.get("/v1/admin/qr/:code", async (request, reply) => {
    const session = await requireAdminSession(request, reply);
    if (!session) {
      return;
    }

    const { code } = request.params as { code: string };

    // Construir la URL pública que el QR va a contener
    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL ??
      process.env.VERCEL_URL ??
      "http://localhost:3000";

    const menuUrl = `${baseUrl}/menu/${encodeURIComponent(code)}`;

    const svg = await QRCode.toString(menuUrl, {
      type: "svg",
      margin: 2,
      color: {
        dark: "#1a1a2e",
        light: "#ffffff"
      }
    });

    return reply
      .header("Content-Type", "image/svg+xml")
      .header("Cache-Control", "public, max-age=3600")
      .send(svg);
  });
}

