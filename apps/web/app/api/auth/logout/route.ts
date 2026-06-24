import { NextRequest, NextResponse } from "next/server";
import { adminAuthCookieName } from "@menus/shared/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectResponse(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.set({
    name: adminAuthCookieName,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
  return response;
}

export async function GET(request: NextRequest) {
  return redirectResponse(request);
}

export async function POST(request: NextRequest) {
  return redirectResponse(request);
}
