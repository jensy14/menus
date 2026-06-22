import { NextRequest, NextResponse } from "next/server";
import {
  adminAuthCookieName,
  createAdminSession,
  demoAdminAccounts,
  findDemoAdminAccount
} from "@menus/shared/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;

  if (!body?.email || !body?.password) {
    return NextResponse.json(
      { success: false, error: "email and password are required" },
      { status: 400 }
    );
  }

  const account = findDemoAdminAccount(body.email, body.password);
  if (!account) {
    return NextResponse.json({ success: false, error: "Credenciales inválidas" }, { status: 401 });
  }

  const token = createAdminSession(account);
  const response = NextResponse.json({
    success: true,
    data: {
      email: account.email,
      name: account.name,
      role: account.role,
      venueId: account.venueId,
      demoAccounts: demoAdminAccounts.map((demo) => ({
        email: demo.email,
        role: demo.role,
        name: demo.name,
        venueId: demo.venueId
      }))
    }
  });

  response.cookies.set({
    name: adminAuthCookieName,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12
  });
  return response;
}
