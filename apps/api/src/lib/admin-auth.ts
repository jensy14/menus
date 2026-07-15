import crypto from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";

export type AdminRole =
  | "super_admin"
  | "owner"
  | "manager"
  | "kitchen"
  | "waiter"
  | "cashier"
  | "analyst";

export const adminAuthCookieName = "menus_admin_session";
const adminAuthSecret = process.env.MENUS_ADMIN_AUTH_SECRET ?? "menus-admin-dev-secret";
const sessionTtlSeconds = 60 * 60 * 12;

export type AdminSession = {
  email: string;
  name: string;
  role: AdminRole;
  venueId: string | null;
  issuedAt: number;
  expiresAt: number;
};

function parseCookieHeader(header: string | undefined, name: string) {
  if (!header) {
    return null;
  }

  for (const part of header.split(";")) {
    const [rawKey, ...rawValue] = part.trim().split("=");
    if (rawKey === name) {
      return rawValue.join("=") || null;
    }
  }

  return null;
}

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payload: string) {
  return crypto.createHmac("sha256", adminAuthSecret).update(payload).digest("base64url");
}

function safeJsonParse(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function verifyAdminSession(token: string | null | undefined): AdminSession | null {
  if (!token) {
    return null;
  }

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encoded);
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== actualBuffer.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
    return null;
  }

  const payload = safeJsonParse(base64UrlDecode(encoded));
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const session = payload as Partial<AdminSession>;
  if (
    typeof session.email !== "string" ||
    typeof session.name !== "string" ||
    !["super_admin", "owner", "manager", "kitchen", "waiter", "cashier", "analyst"].includes(session.role as any) ||
    typeof session.issuedAt !== "number" ||
    typeof session.expiresAt !== "number"
  ) {
    return null;
  }

  if (session.expiresAt < Date.now()) {
    return null;
  }

  return {
    email: session.email,
    name: session.name,
    role: session.role as AdminRole,
    venueId: typeof session.venueId === "string" ? session.venueId : null,
    issuedAt: session.issuedAt,
    expiresAt: session.expiresAt
  };
}

export function getAdminSessionFromRequest(request: FastifyRequest) {
  const token = parseCookieHeader(request.headers.cookie, adminAuthCookieName);
  return verifyAdminSession(token);
}

export async function requireAdminSession(request: FastifyRequest, reply: FastifyReply) {
  const session = getAdminSessionFromRequest(request);
  if (!session) {
    await reply.code(401).send({
      success: false,
      error: "Unauthorized"
    });
    return null;
  }

  return session;
}

export function resolveVenueScope(session: AdminSession, requestedVenueId?: string) {
  if (session.role === "super_admin") {
    return requestedVenueId ?? null;
  }

  return session.venueId ?? null;
}
