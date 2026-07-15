import { NextRequest } from "next/server";

const backendBaseUrl =
  process.env.BACKEND_API_URL ??
  (process.env.NODE_ENV === "production"
    ? "http://5.161.245.224:4000"
    : "http://127.0.0.1:4000");

type RouteContext = {
  params: Promise<{ path?: string[] }> | { path?: string[] };
};

const hopByHopHeaders = new Set([
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade"
]);

async function proxyRequest(request: NextRequest, context: RouteContext) {
  const params = await Promise.resolve(context.params);
  const targetPath = params.path?.join("/") ?? "";
  const normalizedBaseUrl = backendBaseUrl.replace(/\/+$/, "");
  const targetUrl = new URL(
    targetPath.length > 0 ? `${normalizedBaseUrl}/${targetPath}` : `${normalizedBaseUrl}/`
  );
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  for (const header of hopByHopHeaders) {
    headers.delete(header);
  }

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: "no-store"
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    (init as RequestInit & { duplex?: "half" }).duplex = "half";
  }

  const response = await fetch(targetUrl, init);
  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("transfer-encoding");

  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders
  });
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function OPTIONS(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}
