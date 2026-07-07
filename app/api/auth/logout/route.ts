import { NextRequest, NextResponse } from "next/server";
import { adminAuthCookieName } from "@menus/shared/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));

  // Eliminar la cookie de sesión
  response.cookies.delete(adminAuthCookieName);

  return response;
}
