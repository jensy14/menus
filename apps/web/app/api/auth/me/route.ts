import { NextRequest, NextResponse } from "next/server";
import { adminAuthCookieName, verifyAdminSession } from "@menus/shared/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(adminAuthCookieName)?.value;
  const session = verifyAdminSession(token);

  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    data: session
  });
}
