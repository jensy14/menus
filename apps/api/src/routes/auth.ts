import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";
import {
  buildAdminCookieValue,
  createAdminSession,
  verifyAdminPassword
} from "@menus/shared/admin-auth";

const loginRoles: Array<
  | "super_admin"
  | "owner"
  | "manager"
  | "kitchen"
  | "waiter"
  | "cashier"
  | "analyst"
> = [
  "super_admin",
  "owner",
  "manager",
  "kitchen",
  "waiter",
  "cashier",
  "analyst"
];

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function registerAuthRoutes(app: FastifyInstance) {
  app.post("/v1/auth/login", async (request, reply) => {
    const body = request.body as {
      email?: string;
      password?: string;
    } | null;

    if (!body?.email || !body?.password) {
      return reply.code(400).send({
        success: false,
        error: "email and password are required"
      });
    }

    const account = await prisma.adminMember.findFirst({
      where: {
        email: normalizeEmail(body.email),
        active: true,
        role: {
          in: loginRoles
        }
      }
    });

    if (!account?.passwordHash || !verifyAdminPassword(body.password, account.passwordHash)) {
      return reply.code(401).send({
        success: false,
        error: "Credenciales inválidas"
      });
    }

    const sessionRole = loginRoles.includes(account.role as any) ? account.role : null;
    if (!sessionRole) {
      return reply.code(401).send({
        success: false,
        error: "Credenciales inválidas"
      });
    }

    const sessionAccount = {
      email: account.email,
      name: account.name,
      role: sessionRole,
      venueId: account.venueId
    };

    const token = createAdminSession(sessionAccount);
    reply.header("Set-Cookie", buildAdminCookieValue(token));

    return {
      success: true,
      data: {
        email: account.email,
        name: account.name,
        role: account.role,
        venueId: account.venueId
      }
    };
  });
}
