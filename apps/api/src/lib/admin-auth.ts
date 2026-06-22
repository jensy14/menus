import type { FastifyReply, FastifyRequest } from "fastify";
import { adminAuthCookieName, type AdminSession, verifyAdminSession } from "@menus/shared/admin-auth";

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
  if (session.role === "owner") {
    return session.venueId ?? requestedVenueId ?? null;
  }

  return requestedVenueId ?? null;
}
