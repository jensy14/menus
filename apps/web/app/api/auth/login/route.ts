import { NextRequest, NextResponse } from "next/server";
import {
  findDemoAdminAccount,
  createAdminSession,
  adminAuthCookieName
} from "@menus/shared/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string } | null = null;

  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json(
      { success: false, error: "Cuerpo de solicitud inválido" },
      { status: 400 }
    );
  }

  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { success: false, error: "Email y contraseña son requeridos" },
      { status: 400 }
    );
  }

  const account = findDemoAdminAccount(email, password);

  if (!account) {
    return NextResponse.json(
      { success: false, error: "Credenciales incorrectas" },
      { status: 401 }
    );
  }

  const token = createAdminSession(account);
  const response = NextResponse.json(
    { success: true, role: account.role },
    { status: 200 }
  );

  const isHttps = request.nextUrl.protocol === "https:";
  const isProduction = process.env.NODE_ENV === "production";

  response.cookies.set({
    name: adminAuthCookieName,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction && isHttps,
    path: "/",
    maxAge: 60 * 60 * 12
  });

  return response;
}
