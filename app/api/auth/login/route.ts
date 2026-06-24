import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function getBackendBaseUrl() {
  return (
    process.env.BACKEND_API_URL ??
    (process.env.NODE_ENV === "production" ? "http://5.161.245.224:4000" : "http://localhost:4000")
  ).replace(/\/+$/, "");
}

export async function POST(request: NextRequest) {
  const response = await fetch(`${getBackendBaseUrl()}/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: await request.text(),
    cache: "no-store"
  });

  const payload = await response.json().catch(() => null);
  const nextResponse = NextResponse.json(payload ?? { success: false, error: "No se pudo iniciar sesión" }, {
    status: response.status
  });

  const setCookie = response.headers.get("set-cookie");
  if (setCookie) {
    nextResponse.headers.set("set-cookie", setCookie);
  }

  return nextResponse;
}
